/**
 * 3DArcade 0.8.0 - extension source only
 *
 * 0.8.0 (optimised):
 * - Rasterizer steps edge functions incrementally (no per-pixel calls
 *   or divisions)
 * - Greedy meshes are cached per chunk; only chunks whose blocks
 *   changed (and touching neighbours) are re-meshed
 * - Faster block reads while meshing, no per-slice allocations
 * - Shade ramps: give a material its own light-to-dark palette
 *   colours instead of "base colour minus 1, 2, 3"
 * - Ordered dithering between ramp colours for smooth shading
 * - drawnBounds(): screen rectangle that the last render drew into
 * Reusable XYZ voxel engine for MakeCode Arcade
 *
 * Features:
 * - XYZ voxel storage
 * - Greedy meshing
 * - Triangle rasterization
 * - Perspective projection
 * - Depth buffer
 * - Camera controls
 * - Material colors
 * - Procedural textures
 * - Ambient and directional lighting
 * - Voxel shadow checks
 * - 2D / 3D rendering mode
 */

//% color="#3978B9" weight=100 icon="\uf1b2" block="3DArcade"
namespace Arcade3D {

    // ==================================================
    // ENUMS
    // ==================================================

    //% block="render mode"
    export enum RenderMode {
        //% block="2D"
        TwoD,
        //% block="3D"
        ThreeD
    }

    //% block="texture style"
    export enum TextureStyle {
        //% block="solid"
        Solid,
        //% block="checker"
        Checker,
        //% block="stripes"
        Stripes,
        //% block="dots"
        Dots,
        //% block="grain"
        Grain,
        Grass,
        Planks,
        Brick,
        Bark,
        Shingles,
        Gravel,
        Leaves,
        Ripples,
        Stone
    }

    // ==================================================
    // MATERIAL IDS
    // ==================================================

    export const AIR = 0
    export const GRASS = 1
    export const DIRT = 2
    export const STONE = 3
    export const SAND = 4
    export const WOOD = 5
    export const LEAVES = 6
    export const WATER = 7
    export const BRICK = 8
    export const GLASS = 9
    export const SNOW = 10
    export const METAL = 11

    // ==================================================
    // ENGINE SETTINGS
    // ==================================================

    const SCREEN_W = 160
    const SCREEN_H = 120
    const FOCAL_LENGTH = 80
    const NEAR_PLANE = 0.2

    let mode = RenderMode.TwoD
    let running = false
    let updateInstalled = false

    class Chunk {
        x: number
        y: number
        z: number
        cells: number[]
        count: number
        mesh: number[]      // cached greedy rectangles, 8 numbers each
        dirty: boolean      // blocks changed since the mesh was built
        constructor(x: number, y: number, z: number) {
            this.x = x
            this.y = y
            this.z = z
            this.cells = []
            this.count = 0
            this.mesh = []
            this.dirty = true
            for (let i = 0; i < 512; i++) this.cells.push(0)
        }
    }

    // Mark a chunk (if it exists) as needing a new mesh.
    function touchChunk(x: number, y: number, z: number) {
        let p = lookup(x, y, z, false)
        if (p) p.dirty = true
    }
    let faceAxis = 0
    let tiles: Image[] = []
    let activeTile: Image = null
    interface Point {
        u: number
        v: number
        x: number
        y: number
        z: number
    }
    let chunks: Chunk[] = []
    let lastChunk: Chunk = null
    let voxelCount = 0
    let mesh: number[] = []
    let dirty = true
    let changed = true
    let previous: Image = null
    let ids: number[] = []
    let materialColors: number[] = []
    let materialRamps: number[][] = []
    let ditherOn = false
    // 4x4 ordered-dither thresholds (0..1)
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
    for (let i = 0; i < 16; i++) BAYER[i] = (BAYER[i] + 0.5) / 16
    // set by shadeMaterial for the face being drawn: pixels use
    // shadeAlt instead of the main colour where dither < shadeMix
    let shadeAlt = 0
    let shadeMix = 0
    // screen rectangle drawn into by the last render
    let boundMinX = 0, boundMinY = 0, boundMaxX = -1, boundMaxY = -1
    let materialTextures: TextureStyle[] = []
    let materialScales: number[] = []

    // One world unit is one block. Positions are centers, velocities are units/s.
    class MovingCube {
        id: number
        material: number
        p: number[]
        v: number[]
        mass: number
        enabled: boolean
        constructor(id: number, m: number, x: number, y: number, z: number) {
            this.id = id
            this.material = m
            this.p = [x,y,z]
            this.v = [0,0,0]
            this.mass = 1
            this.enabled = true
        }
    }
    let bodies: MovingCube[] = []
    let nextId = 1
    let gravityY = -9.81
    let sourceX = 0
    let sourceY = 0
    let sourceZ = 0
    let mu = 0
    let capture = 0
    let absorbed = 0
    let restitution = 0.45
    let friction = 0.4
    let contacts = true
    let lastTick = 0
    let remainder = 0
    let texX = 0
    let texY = 0
    let texZ = 0

    function findCube(id: number): MovingCube {
        for (let b of bodies) if (b.id == id) return b
        return null
    }

    let physicsEnabled = true
    let timeScale = 1

    /** Pause simulation without stopping rendering or losing velocity. */
    //% blockId=arcade3d_enable_physics block="enable physics $enabled" group="Physics"
    export function enablePhysics(enabled: boolean) {
        if (enabled == physicsEnabled) return
        physicsEnabled = enabled
        lastTick = game.runtime()
    }

    /** Freeze a cube as a solid obstacle. Resume with its saved velocity. */
    //% blockId=arcade3d_block_physics block="moving block $id physics $enabled" group="Physics"
    export function setBlockPhysics(id: number, enabled: boolean) {
        let b = findCube(id)
        if (b) b.enabled = enabled
    }

    /** Simulation rate from 0 to 2. One is normal speed. */
    //% blockId=arcade3d_time_scale block="physics time scale $factor" group="Physics"
    //% factor.defl=1
    export function setTimeScale(factor: number) {
        let rate = clamp(factor, 0, 2)
        if (rate == timeScale) return
        timeScale = rate
        lastTick = game.runtime()
    }

    //% block="clear moving blocks" group="Physics"
    export function clearMovingBlocks() {
        bodies = []
        absorbed = 0
        remainder = 0
        lastTick = game.runtime()
        changed = true
    }

    //% block="vertical gravity $g" group="Physics"
    export function setGravity(g: number) {
        gravityY = g
    }

    //% block="gravity source x $x y $y z $z strength $strength capture radius $radius" group="Physics"
    export function setGravitySource(x: number,y: number,z: number,strength: number,radius: number) {
        sourceX = x
        sourceY = y
        sourceZ = z
        mu = Math.max(0,strength)
        capture = Math.max(0,radius)
    }

    //% block="block collisions $enabled bounce $bounce friction $grip" group="Physics"
    export function setContacts(enabled: boolean,bounce: number,grip: number) {
        contacts = enabled
        restitution = clamp(bounce,0,1)
        friction = clamp(grip,0,1)
    }

    function hitsTerrain(b: MovingCube): boolean {
        if (voxelCount == 0) return false
        for (let x = Math.floor(b.p[0]-0.49999); x <= Math.floor(b.p[0]+0.49999); x++) {
            for (let y = Math.floor(b.p[1]-0.49999); y <= Math.floor(b.p[1]+0.49999); y++) {
                for (let z = Math.floor(b.p[2]-0.49999); z <= Math.floor(b.p[2]+0.49999); z++) {
                    if (readBlock(x,y,z) != AIR) return true
                }
            }
        }
        return false
    }

    //% block="moving block material $material center x $x y $y z $z" group="Physics"
    export function addMovingBlock(material: number,x: number,y: number,z: number): number {
        if (material < 1) return 0
        let b = new MovingCube(nextId,Math.floor(material),x,y,z)
        if (contacts && hitsTerrain(b)) return 0
        bodies.push(b)
        nextId++
        changed = true
        return b.id
    }

    //% block="block $id velocity x $x y $y z $z" group="Physics"
    export function setBlockVelocity(id: number,x: number,y: number,z: number) {
        let b = findCube(id)
        if (b) b.v = [x,y,z]
    }

    //% block="moving block $id mass $mass" group="Physics"
    export function setBlockMass(id: number,mass: number) {
        let b = findCube(id)
        if (b) b.mass = Math.max(0.001,mass)
    }

    //% block="block $id impulse x $x y $y z $z" group="Physics"
    export function applyImpulse(id: number,x: number,y: number,z: number) {
        let b = findCube(id)
        if (b) {
            b.v[0] += x/b.mass
            b.v[1] += y/b.mass
            b.v[2] += z/b.mass
        }
    }

    //% block="multiply all moving block speeds by $factor" group="Physics"
    export function scaleVelocities(factor: number) {
        for (let b of bodies) if (b.enabled) for (let k = 0; k < 3; k++) b.v[k] *= factor
    }

    //% block="moving block count" group="Physics"
    export function movingCount(): number { return bodies.length }
    //% block="captured block count" group="Physics"
    export function capturedCount(): number { return absorbed }

    export function blockCoordinate(id: number,axis: number): number {
        let b = findCube(id)
        return b ? b.p[clamp(Math.floor(axis),0,2)] : 0
    }

    export function depthAt(x: number,y: number): number {
        if (x < 0 || y < 0 || x >= SCREEN_W || y >= SCREEN_H || !depthBuffer.length) return 1000000
        let d = depthBuffer[Math.floor(y)*SCREEN_W+Math.floor(x)]
        return d > 0 ? 1/d : 1000000
    }

    // Kick-drift-kick integration with a small softened core.
    function kick(b: MovingCube,dt: number) {
        let dx = sourceX-b.p[0]
        let dy = sourceY-b.p[1]
        let dz = sourceZ-b.p[2]
        let r2 = dx*dx+dy*dy+dz*dz+0.01
        let f = dt*mu/(r2*Math.sqrt(r2))
        b.v[0] += dx*f
        b.v[1] += dy*f+gravityY*dt
        b.v[2] += dz*f
    }

    function resolvePair(a: MovingCube,b: MovingCube) {
        let axis = 0
        let overlap = 2
        for (let k = 0; k < 3; k++) {
            let distance = 1-Math.abs(a.p[k]-b.p[k])
            if (distance <= 0) return
            if (distance < overlap) {
                overlap = distance
                axis = k
            }
        }
        let sign = b.p[axis] >= a.p[axis] ? 1 : -1
        if (!a.enabled && !b.enabled) return
        let wa = a.enabled ? 1/a.mass : 0
        let wb = b.enabled ? 1/b.mass : 0
        let gap = overlap*sign/(wa+wb)
        let ax = a.p[axis]
        let bx = b.p[axis]
        a.p[axis] = ax-gap*wa
        b.p[axis] = bx+gap*wb
        if (hitsTerrain(a)) {
            a.p[axis] = ax
            if (b.enabled) b.p[axis] = bx+overlap*sign
        } else if (hitsTerrain(b)) {
            b.p[axis] = bx
            if (a.enabled) a.p[axis] = ax-overlap*sign
        }
        if (hitsTerrain(a)) a.p[axis] = ax
        if (hitsTerrain(b)) b.p[axis] = bx
        let va = a.enabled ? a.v[axis] : 0
        let vb = b.enabled ? b.v[axis] : 0
        let speed = (va-vb)*sign
        if (speed <= 0) return
        let force = (1+(speed < 0.4 ? 0 : restitution))*speed*sign/(wa+wb)
        a.v[axis] -= force*wa
        b.v[axis] += force*wb
    }

    function swallowed(b: MovingCube): boolean {
        if (capture <= 0) return false
        let x = b.p[0]-sourceX
        let y = b.p[1]-sourceY
        let z = b.p[2]-sourceZ
        return x*x+y*y+z*z <= capture*capture
    }

    function simulate(dt: number) {
        for (let i = bodies.length-1; i >= 0; i--) {
            let b = bodies[i]
            if (!b.enabled) continue
            if (!swallowed(b)) {
                kick(b,dt/2)
                for (let k = 0; k < 3; k++) {
                    let old = b.p[k]
                    let step = b.v[k]*dt
                    b.p[k] += step
                    if (contacts && hitsTerrain(b)) {
                        b.p[k] = step > 0 ? Math.floor(old+0.50001)+0.5 : Math.ceil(old-0.50001)-0.5
                        if (hitsTerrain(b)) b.p[k] = old
                        let loss = friction*Math.abs(b.v[k])*(1+restitution)
                        for (let t = 0; t < 3; t++) {
                            if (k != t) b.v[t] -= clamp(b.v[t],-loss,loss)
                        }
                        b.v[k] = Math.abs(b.v[k]) < 0.35 ? 0 : -b.v[k]*restitution
                    }
                }
                kick(b,dt/2)
            }
            if (swallowed(b)) {
                bodies.removeAt(i)
                absorbed++
            }
        }
        if (contacts) {
            for (let i = 0; i < bodies.length; i++) {
                for (let j = i+1; j < bodies.length; j++) resolvePair(bodies[i],bodies[j])
            }
        }
        changed = true
    }

    function tickPhysics() {
        let now = game.runtime()
        if (!physicsEnabled || timeScale == 0) {
            lastTick = now
            return
        }
        remainder += clamp((now-lastTick)/1000,0,0.2)*timeScale
        lastTick = now
        if (bodies.length == 0) {
            remainder = 0
            return
        }
        while (remainder >= 1/60) {
            let maxSpeed = 0
            for (let b of bodies) if (b.enabled) for (let k = 0; k < 3; k++) maxSpeed = Math.max(maxSpeed,Math.abs(b.v[k]))
            let n = clamp(Math.ceil(maxSpeed/24),1,8)
            for (let s = 0; s < n; s++) simulate(1/(60*n))
            remainder -= 1/60
        }
    }

    function renderBodies() {
        for (let b of bodies) {
            texX = b.p[0]-0.5
            texY = b.p[1]-0.5
            texZ = b.p[2]-0.5
            for (let k = 0; k < 3; k++) {
                let eye = k == 0 ? cameraX : (k == 1 ? cameraY : cameraZ)
                let d = eye-b.p[k]
                if (Math.abs(d) <= 0.5) continue
                let sign = d > 0 ? 1 : -1
                drawGreedyRectangle(k,sign,b.p[k]+sign*0.5,b.p[(k+1)%3]-0.5,b.p[(k+2)%3]-0.5,1,1,b.material)
            }
        }
        texX = 0
        texY = 0
        texZ = 0
    }

    function slot(id: number): number {
        let index = ids.indexOf(id)
        if (index >= 0) return index
        ids.push(id)
        tiles.push(null)
        materialRamps.push(null)
        materialColors.push(13)
        materialTextures.push(TextureStyle.Solid)
        materialScales.push(4)
        return ids.length - 1
    }

    let framebuffer = image.create(SCREEN_W, SCREEN_H)
    let depthBuffer: number[] = []

    // Camera
    let cameraX = 8
    let cameraY = 5
    let cameraZ = -12
    let cameraYaw = 0
    let cameraPitch = 0
    let fieldOfView = 1

    // Lighting
    let ambientLight = 0.35
    let directionalStrength = 0.7
    let sunX = -0.5
    let sunY = 0.8
    let sunZ = -0.4
    let shadowsEnabled = true

    // Current texture used by the rasterizer
    let activeTexture = TextureStyle.Solid
    let activeTextureScale = 4

    // ==================================================
    // GENERAL UTILITIES
    // ==================================================

    function clamp(value: number, low: number, high: number): number {
        return Math.max(low, Math.min(high, value))
    }

    function lookup(x: number, y: number, z: number, create: boolean): Chunk {
        let a = Math.floor(x / 8) * 8
        let b = Math.floor(y / 8) * 8
        let c = Math.floor(z / 8) * 8
        if (lastChunk && lastChunk.x == a && lastChunk.y == b && lastChunk.z == c) return lastChunk
        for (let part of chunks) {
            if (part.x == a && part.y == b && part.z == c) {
                lastChunk = part
                return part
            }
        }
        if (!create) return null
        lastChunk = new Chunk(a, b, c)
        chunks.push(lastChunk)
        return lastChunk
    }

    function offset(p: Chunk, x: number, y: number, z: number): number {
        return Math.floor(x) - p.x + 8 * (Math.floor(y) - p.y) + 64 * (Math.floor(z) - p.z)
    }

    function readBlock(x: number, y: number, z: number): number {
        let p = lookup(x, y, z, false)
        if (!p) return AIR
        return p.cells[offset(p, x, y, z)]
    }

    function writeBlock(x: number, y: number, z: number, material: number) {
        let id = Math.max(0, Math.floor(material))
        let p = lookup(x, y, z, id > 0)
        if (!p) return
        let i = offset(p, x, y, z)
        if (p.cells[i] == id) return
        let delta = id == 0 ? -1 : (p.cells[i] == 0 ? 1 : 0)
        p.cells[i] = id
        voxelCount += delta
        p.count += delta
        p.dirty = true
        // a block on a chunk's edge also changes its neighbour's faces
        let fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z)
        let lx = fx - p.x, ly = fy - p.y, lz = fz - p.z
        if (p.count == 0) {
            chunks.removeAt(chunks.indexOf(p))
            lastChunk = null
        }
        if (lx == 0) touchChunk(fx - 1, fy, fz)
        if (lx == 7) touchChunk(fx + 1, fy, fz)
        if (ly == 0) touchChunk(fx, fy - 1, fz)
        if (ly == 7) touchChunk(fx, fy + 1, fz)
        if (lz == 0) touchChunk(fx, fy, fz - 1)
        if (lz == 7) touchChunk(fx, fy, fz + 1)
        dirty = true
        changed = true
    }

    //% block="create 3D world"
    //% blockId=arcade3d_create_world
    //% group="World"
    export function createWorld() {
        clearMovingBlocks()
        chunks = []
        lastChunk = null
        voxelCount = 0
        dirty = true
        changed = true
    }

    //% block="clear 3D world"
    //% blockId=arcade3d_clear_world
    //% group="World"
    export function clearWorld() {
        clearMovingBlocks()
        chunks = []
        lastChunk = null
        voxelCount = 0
        dirty = true
        changed = true

        if (running) {
            render()
        }
    }

    //% block="set block at x $x y $y z $z to material $material"
    //% blockId=arcade3d_set_block
    //% group="World"
    export function setBlock(
        x: number,
        y: number,
        z: number,
        material: number
    ) {
        changed = true
        writeBlock(x, y, z, material)
    }

    //% block="remove block at x $x y $y z $z"
    //% blockId=arcade3d_remove_block
    //% group="World"
    export function removeBlock(x: number, y: number, z: number) {
        writeBlock(x, y, z, AIR)
    }

    //% block="get block at x $x y $y z $z"
    //% blockId=arcade3d_get_block
    //% group="World"
    export function getBlock(x: number, y: number, z: number): number {
        return readBlock(x, y, z)
    }

    //% block="fill box from x $x1 y $y1 z $z1 to x $x2 y $y2 z $z2 with material $material"
    //% blockId=arcade3d_fill_box
    //% group="World"
    export function fillBox(
        x1: number, y1: number, z1: number,
        x2: number, y2: number, z2: number,
        material: number
    ) {
        let minX = Math.min(Math.floor(x1), Math.floor(x2))
        let maxX = Math.max(Math.floor(x1), Math.floor(x2))
        let minY = Math.min(Math.floor(y1), Math.floor(y2))
        let maxY = Math.max(Math.floor(y1), Math.floor(y2))
        let minZ = Math.min(Math.floor(z1), Math.floor(z2))
        let maxZ = Math.max(Math.floor(z1), Math.floor(z2))

        for (let x = minX; x <= maxX; x++) {
            for (let y = minY; y <= maxY; y++) {
                for (let z = minZ; z <= maxZ; z++) {
                    writeBlock(x, y, z, material)
                }
            }
        }
    }

    // ==================================================
    // MATERIALS
    // ==================================================

    function initializeMaterials() {
        for (let i = 0; i <= 11; i++) slot(i)
        materialColors[GRASS] = 7
        materialColors[DIRT] = 4
        materialColors[STONE] = 13
        materialColors[SAND] = 5
        materialColors[WOOD] = 9
        materialColors[LEAVES] = 10
        materialColors[WATER] = 12
        materialColors[BRICK] = 2
        materialColors[GLASS] = 1
        materialColors[SNOW] = 1
        materialColors[METAL] = 6

        for (let i = 0; i <= 11; i++) {
            materialTextures[i] = TextureStyle.Solid
            materialScales[i] = 4
        }
    }

    function getMaterialColor(material: number): number {
        let value = materialColors[slot(material)]

        if (value == undefined) {
            return 13
        }

        return clamp(value, 1, 15)
    }

    //% block="set material $material palette color to $color"
    //% blockId=arcade3d_material_color
    //% group="Materials"
    export function setMaterialColor(material: number, color: number) {
        changed = true
        materialColors[slot(material)] = clamp(Math.floor(color), 1, 15)
    }

    // ==================================================
    // TEXTURE BLOCKS
    // ==================================================

    /**
     * Give a material its own shading colours, brightest first, e.g.
     * [4, 3] or [13, 12, 11, 10]. Faces turned away from the sun use the
     * later colours. An empty list goes back to classic shading.
     */
    //% block="set material $material shades $colors"
    //% blockId=arcade3d_material_shades
    //% group="Materials"
    export function setMaterialShades(material: number, colors: number[]) {
        changed = true
        let ramp: number[] = []
        if (colors) for (let c of colors) ramp.push(clamp(Math.floor(c), 1, 15))
        materialRamps[slot(material)] = ramp.length > 0 ? ramp : null
    }

    /**
     * Smooth shading: blend between a material's shade colours with an
     * ordered dither pattern. Only affects materials with shades.
     */
    //% block="smooth shading (dither) $enabled"
    //% blockId=arcade3d_dither
    //% group="Materials"
    export function setDithering(enabled: boolean) {
        changed = true
        ditherOn = enabled
    }

    /** Screen rectangle [minX, minY, maxX, maxY] the last render drew into (maxX < minX if nothing). */
    //% block="last render bounds"
    //% blockId=arcade3d_drawn_bounds
    //% group="Rendering"
    export function drawnBounds(): number[] {
        return [boundMinX, boundMinY, boundMaxX, boundMaxY]
    }

    //% block="set material $material texture to $style"
    //% blockId=arcade3d_material_texture
    //% group="Textures"
    export function setMaterialTexture(
        material: number,
        style: TextureStyle
    ) {
        changed = true
        materialTextures[slot(material)] = style
        tiles[slot(material)] = null
    }

    // A nonzero image pixel uses its exact palette color. Zero reveals the shaded base.
    //% block="set material $material texture image $tile"
    //% blockId=arcade3d_tile_image group="Textures"
    //% tile.shadow=screen_image_picker
    export function setTextureImage(material: number, tile: Image) {
        tiles[slot(material)] = tile
        changed = true
    }

    //% block="set material $material texture scale to $scale"
    //% blockId=arcade3d_texture_scale
    //% group="Textures"
    export function setTextureScale(material: number, scale: number) {
        changed = true
        materialScales[slot(material)] = clamp(Math.floor(scale), 1, 16)
    }

    function texturePixel(
        baseColor: number,
        x: number,
        y: number
    ): number {
        if (activeTile) {
            let ink = activeTile.getPixel(Math.floor((x - Math.floor(x)) * activeTile.width), Math.floor((y - Math.floor(y)) * activeTile.height))
            return ink == 0 ? baseColor : ink
        }
        // Four is the default scale, giving eight texels per voxel.
        let scale = activeTextureScale
        if (activeTexture >= TextureStyle.Grass) {
            let i = Math.floor(x * 32 / scale)
            let j = Math.floor(y * 32 / scale)
            let h = (i * 137 + j * 241 + i * j * 37) & 65535
            h = ((h ^ (h >> 5)) * 211) & 255
            let dark = Math.
