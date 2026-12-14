/**
 * 3DArcade 0.9.1 - extension source only
 *
 * 0.9.1:
 * - Render box: draw only the blocks inside a box, so one world can hold
 *   separate scenes (e.g. a hidden workbench next to the player's area)
 *
 * 0.9.0:
 * - Tilemap building: turn the current tilemap into a 3D world. Tiles
 *   become columns of blocks (a material, or textured with the tile's
 *   own art), walls and an optional floor are filled in, and the 3D
 *   world can follow tile changes and level switches automatically
 * - Shaded tile art: textured faces turned away from the sun get a
 *   dithered shadow so tile-art blocks still look 3D
 * - Camera helpers to follow a sprite through the 3D tilemap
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
    // textured faces (tile art) turned away from the sun: pixels where
    // dither < artMix use artShadow
    let materialArtShade: boolean[] = []
    let artMix = 0
    let artShadow = 15
    // screen rectangle drawn into by the last render
    let boundMinX = 0, boundMinY = 0, boundMaxX = -1, boundMaxY = -1
    // only chunks touching this box are drawn (when boxOn)
    let boxOn = false
    let boxX1 = 0, boxY1 = 0, boxZ1 = 0, boxX2 = 0, boxY2 = 0, boxZ2 = 0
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
        materialArtShade.push(false)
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

    /**
     * Draw only blocks inside this box (whole 8x8x8 chunks that touch it
     * are drawn). Keep separate scenes in chunks that don't share space.
     */
    //% block="only render blocks from x $x1 y $y1 z $z1 to x $x2 y $y2 z $z2"
    //% blockId=arcade3d_render_box group="Rendering"
    export function setRenderBox(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) {
        changed = true
        boxOn = true
        boxX1 = Math.min(x1, x2); boxX2 = Math.max(x1, x2)
        boxY1 = Math.min(y1, y2); boxY2 = Math.max(y1, y2)
        boxZ1 = Math.min(z1, z2); boxZ2 = Math.max(z1, z2)
    }

    /** Render every block again. */
    //% block="render all blocks"
    //% blockId=arcade3d_render_all group="Rendering"
    export function clearRenderBox() {
        changed = true
        boxOn = false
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
            let dark = Math.max(1, baseColor - 1)
            let light = Math.min(15, baseColor + 1)
            let row = j & 7
            let col = (i + ((j & 8) == 0 ? 0 : 4)) & 7
            if (activeTexture == TextureStyle.Grass) return h < 27 ? dark : baseColor
            if (activeTexture == TextureStyle.Leaves) return h < 59 ? dark : (h > 227 ? light : baseColor)
            if (activeTexture == TextureStyle.Gravel) return h < 42 ? dark : (h > 240 ? light : baseColor)
            if (activeTexture == TextureStyle.Bark) return (i & 3) == 0 || h < 28 ? dark : baseColor
            if (activeTexture == TextureStyle.Ripples) {
                let wave = (i + j * 11) & 15
                if ((j & 1) == 0 && wave < 4) return light
                return baseColor
            }
            if (activeTexture == TextureStyle.Planks) {
                if (row == 0 || ((i + ((j & 8) == 0 ? 0 : 8)) & 15) == 0) return dark
                if (row == 1 && h > 92) return light
                return row == 5 && (i & 7) < 4 ? dark : baseColor
            }
            if (activeTexture == TextureStyle.Brick) {
                return (j & 3) == 0 || ((i + (j & 4)) & 7) == 0 ? dark : baseColor
            }
            if (activeTexture == TextureStyle.Shingles) {
                if (row == 7 || col == 0) return dark
                return row == 6 && col > 1 ? light : baseColor
            }
            if (activeTexture == TextureStyle.Stone) return row == 0 || col == 0 || h < 17 ? dark : baseColor
        }
        x = Math.floor(x * 8)
        y = Math.floor(y * 8)

        if (scale < 1) {
            scale = 1
        }

        if (activeTexture == TextureStyle.Solid) {
            return baseColor
        }

        if (activeTexture == TextureStyle.Checker) {
            if (
                (Math.floor(x / scale) +
                Math.floor(y / scale)) % 2 == 0
            ) {
                return baseColor
            }

            return Math.max(1, baseColor - 1)
        }

        if (activeTexture == TextureStyle.Stripes) {
            if (Math.floor(x / scale) % 2 == 0) {
                return baseColor
            }

            return Math.max(1, baseColor - 2)
        }

        if (activeTexture == TextureStyle.Dots) {
            if (
                (x % (scale * 2) + scale * 2) % (scale * 2) < 2 &&
                (y % (scale * 2) + scale * 2) % (scale * 2) < 2
            ) {
                return Math.min(15, baseColor + 1)
            }

            return baseColor
        }

        if (activeTexture == TextureStyle.Grain) {
            let noise = (x * 13 + y * 7 + x * y) % 5

            if (noise == 0) {
                return Math.max(1, baseColor - 2)
            }

            if (noise == 1) {
                return Math.min(15, baseColor + 1)
            }

            return baseColor
        }

        return baseColor
    }

    // ==================================================
    // CAMERA
    // ==================================================

    function transformPoint(x: number, y: number, z: number): Point {
        let dx = x - cameraX
        let dy = y - cameraY
        let dz = z - cameraZ

        let cy = Math.cos(cameraYaw)
        let sy = Math.sin(cameraYaw)
        let cp = Math.cos(cameraPitch)
        let sp = Math.sin(cameraPitch)

        let rotatedX = dx * cy - dz * sy
        let rotatedZ = dx * sy + dz * cy

        let rotatedY = dy * cp - rotatedZ * sp
        let finalZ = dy * sp + rotatedZ * cp

        return {
            u: faceAxis == 0 ? z-texZ : x-texX,
            v: faceAxis == 1 ? z-texZ : texY-y,
            x: rotatedX,
            y: rotatedY,
            z: finalZ
        }
    }

    function projectPoint(point: Point): Point {
        let scale = FOCAL_LENGTH * fieldOfView / point.z

        return {
            u: point.u / point.z,
            v: point.v / point.z,
            x: SCREEN_W / 2 + point.x * scale,
            y: SCREEN_H / 2 - point.y * scale,
            z: point.z
        }
    }

    //% block="set camera position x $x y $y z $z"
    //% blockId=arcade3d_camera_position
    //% group="Camera"
    export function setCameraPosition(x: number, y: number, z: number) {
        changed = true
        cameraX = x
        cameraY = y
        cameraZ = z
    }

    //% block="set camera rotation yaw $yaw pitch $pitch"
    //% blockId=arcade3d_camera_rotation
    //% group="Camera"
    export function setCameraRotation(yaw: number, pitch: number) {
        changed = true
        cameraYaw = yaw
        cameraPitch = clamp(pitch, -1.4, 1.4)
    }

    //% block="move camera forward $forward sideways $sideways vertical $vertical"
    //% blockId=arcade3d_camera_move
    //% group="Camera"
    export function moveCamera(
        forward: number,
        sideways: number,
        vertical: number
    ) {
        changed = true
        cameraX += Math.sin(cameraYaw) * forward +
            Math.cos(cameraYaw) * sideways

        cameraZ += Math.cos(cameraYaw) * forward -
            Math.sin(cameraYaw) * sideways

        cameraY += vertical
    }

    //% block="set field of view to $value"
    //% blockId=arcade3d_field_of_view
    //% group="Camera"
    export function setFieldOfView(value: number) {
        changed = true
        fieldOfView = clamp(value, 0.3, 2)
    }

    // ==================================================
    // DEPTH BUFFER
    // ==================================================

    function clearDepthBuffer() {
        if (depthBuffer.length == 0) {
            for (let i = 0; i < SCREEN_W * SCREEN_H; i++) depthBuffer.push(0)
        } else {
            for (let i = 0; i < depthBuffer.length; i++) depthBuffer[i] = 0
        }
    }

    // ==================================================
    // TRIANGLE RASTERIZER
    // ==================================================

    function edgeFunction(
        ax: number, ay: number,
        bx: number, by: number,
        px: number, py: number
    ): number {
        return (px - ax) * (by - ay) -
            (py - ay) * (bx - ax)
    }

    function intersect(a: Point, b: Point): Point {
        let t = (NEAR_PLANE - a.z) / (b.z - a.z)
        return { u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t, x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: NEAR_PLANE }
    }

    // Clip only triangles straddling the near plane.
    function drawTriangle(a: Point, b: Point, c: Point, color: number) {
        if (a.z >= NEAR_PLANE && b.z >= NEAR_PLANE && c.z >= NEAR_PLANE) {
            raster(a, b, c, color)
            return
        }
        if (a.z < NEAR_PLANE && b.z < NEAR_PLANE && c.z < NEAR_PLANE) return
        let poly: Point[] = []
        let prev = c
        for (let next of [a, b, c]) {
            if ((prev.z >= NEAR_PLANE) != (next.z >= NEAR_PLANE)) poly.push(intersect(prev, next))
            if (next.z >= NEAR_PLANE) poly.push(next)
            prev = next
        }
        for (let i = 2; i < poly.length; i++) raster(poly[0], poly[i - 1], poly[i], color)
    }

    function raster(a: Point, b: Point, c: Point, color: number) {
        let p1 = projectPoint(a)
        let p2 = projectPoint(b)
        let p3 = projectPoint(c)

        let minX = Math.max(0, Math.floor(Math.min(p1.x, Math.min(p2.x, p3.x))))
        let maxX = Math.min(SCREEN_W - 1, Math.ceil(Math.max(p1.x, Math.max(p2.x, p3.x))))
        let minY = Math.max(0, Math.floor(Math.min(p1.y, Math.min(p2.y, p3.y))))
        let maxY = Math.min(SCREEN_H - 1, Math.ceil(Math.max(p1.y, Math.max(p2.y, p3.y))))
        if (minX > maxX || minY > maxY) return

        let area = edgeFunction(p1.x, p1.y, p2.x, p2.y, p3.x, p3.y)
        if (Math.abs(area) < 0.001) return
        let inv = 1 / area

        // Barycentric weights change by a constant per pixel step, so
        // compute them once per row and add these steps along the row.
        let w1dx = (p3.y - p2.y) * inv, w1dy = (p2.x - p3.x) * inv
        let w2dx = (p1.y - p3.y) * inv, w2dy = (p3.x - p1.x) * inv
        let w1row = edgeFunction(p2.x, p2.y, p3.x, p3.y, minX + 0.5, minY + 0.5) * inv
        let w2row = edgeFunction(p3.x, p3.y, p1.x, p1.y, minX + 0.5, minY + 0.5) * inv
        let iz1 = 1 / p1.z, iz2 = 1 / p2.z, iz3 = 1 / p3.z

        let solid = activeTexture == TextureStyle.Solid && !activeTile
        let mix = solid ? shadeMix : 0
        let alt = shadeAlt
        let dark = solid ? 0 : artMix
        let wrote = false

        for (let y = minY; y <= maxY; y++) {
            let w1 = w1row
            let w2 = w2row
            let index = y * SCREEN_W + minX
            let row = (y & 3) << 2
            for (let x = minX; x <= maxX; x++) {
                let w3 = 1 - w1 - w2
                if (w1 >= 0 && w2 >= 0 && w3 >= 0) {
                    let z = w1 * iz1 + w2 * iz2 + w3 * iz3
                    if (z > 0 && z > depthBuffer[index]) {
                        depthBuffer[index] = z
                        let col = color
                        if (!solid) {
                            col = texturePixel(color,
                                (w1 * p1.u + w2 * p2.u + w3 * p3.u) / z,
                                (w1 * p1.v + w2 * p2.v + w3 * p3.v) / z)
                            if (dark > 0 && BAYER[row + (x & 3)] < dark) col = artShadow
                        } else if (mix > 0 && BAYER[row + (x & 3)] < mix) {
                            col = alt
                        }
                        framebuffer.setPixel(x, y, col)
                        wrote = true
                    }
                }
                w1 += w1dx
                w2 += w2dx
                index++
            }
            w1row += w1dy
            w2row += w2dy
        }

        if (wrote) {
            if (minX < boundMinX) boundMinX = minX
            if (minY < boundMinY) boundMinY = minY
            if (maxX > boundMaxX) boundMaxX = maxX
            if (maxY > boundMaxY) boundMaxY = maxY
        }
    }

    // ==================================================
    // QUAD DRAWING
    // ==================================================

    function drawWorldQuad(
        x1: number, y1: number, z1: number,
        x2: number, y2: number, z2: number,
        x3: number, y3: number, z3: number,
        x4: number, y4: number, z4: number,
        color: number
    ) {
        let a = transformPoint(x1, y1, z1)
        let b = transformPoint(x2, y2, z2)
        let c = transformPoint(x3, y3, z3)
        let d = transformPoint(x4, y4, z4)

        drawTriangle(a, b, c, color)
        drawTriangle(a, c, d, color)
    }

    // ==================================================
    // LIGHTING AND SHADOWS
    // ==================================================

    function isVoxelShadowed(
        x: number,
        y: number,
        z: number
    ): boolean {
        if (!shadowsEnabled) {
            return false
        }

        // Step away from the surface in the direction of the sun.
        for (let step = 1; step <= 8; step++) {
            let distance = step * 0.5

            let sx = Math.floor(x + sunX * distance)
            let sy = Math.floor(y + sunY * distance)
            let sz = Math.floor(z + sunZ * distance)

            if (readBlock(sx, sy, sz) != AIR) {
                return true
            }
        }

        return false
    }

    function shadeMaterial(
        material: number,
        face: number,
        x: number,
        y: number,
        z: number
    ): number {
        let nx = 0
        let ny = 0
        let nz = 0

        // Face IDs:
        // 0 = +X, 1 = -X, 2 = +Y,
        // 3 = -Y, 4 = +Z, 5 = -Z

        if (face == 0) nx = 1
        else if (face == 1) nx = -1
        else if (face == 2) ny = 1
        else if (face == 3) ny = -1
        else if (face == 4) nz = 1
        else nz = -1

        let dot = nx * sunX + ny * sunY + nz * sunZ
        let direct = Math.max(0, dot)

        let brightness = ambientLight +
            direct * directionalStrength

        if (direct > 0 && isVoxelShadowed(x, y, z)) {
            brightness = ambientLight
        }

        brightness = clamp(brightness, 0.1, 1)
        shadeMix = 0
        artMix = materialArtShade[slot(material)] ? clamp((0.85 - brightness) / 0.5, 0, 1) * 0.35 : 0

        let ramp = materialRamps[slot(material)]
        if (ramp && ramp.length > 0) {
            let last = ramp.length - 1
            if (!ditherOn || last == 0) {
                // same brightness steps as the classic shading
                let level = brightness >= 0.8 ? 0 : (brightness >= 0.55 ? 1 : (brightness >= 0.3 ? 2 : 3))
                return ramp[Math.min(level, last)]
            }
            // smooth: faces at 85% brightness or more use the first colour,
            // 35% or less the last one, and in between they are dithered
            // between two neighbouring colours of the ramp
            let pos = clamp((0.85 - brightness) / 0.5, 0, 1) * last
            let low = Math.min(Math.floor(pos), last - 1)
            shadeMix = pos - low
            shadeAlt = ramp[low + 1]
            if (shadeMix >= 0.94) { shadeMix = 0; return shadeAlt }
            if (shadeMix <= 0.06) shadeMix = 0
            return ramp[low]
        }

        let base = getMaterialColor(material)

        if (brightness >= 0.8) {
            return base
        }

        if (brightness >= 0.55) {
            return Math.max(1, base - 1)
        }

        if (brightness >= 0.3) {
            return Math.max(1, base - 2)
        }

        return Math.max(1, base - 3)
    }

    //% block="set ambient light to $value"
    //% blockId=arcade3d_set_ambient
    //% group="Lighting"
    export function setAmbientLight(value: number) {
        changed = true
        ambientLight = clamp(value, 0, 1)
    }

    //% block="set directional light strength to $value"
    //% blockId=arcade3d_set_directional_strength
    //% group="Lighting"
    export function setDirectionalLightStrength(value: number) {
        changed = true
        directionalStrength = clamp(value, 0, 1)
    }

    //% block="set sun direction x $x y $y z $z"
    //% blockId=arcade3d_set_sun_direction
    //% group="Lighting"
    export function setSunDirection(
        x: number,
        y: number,
        z: number
    ) {
        changed = true
        let length = Math.sqrt(x * x + y * y + z * z)

        if (length > 0) {
            sunX = x / length
            sunY = y / length
            sunZ = z / length
        }
    }

    //% block="enable voxel shadows $enabled"
    //% blockId=arcade3d_set_shadows
    //% group="Lighting"
    export function setShadows(enabled: boolean) {
        changed = true
        shadowsEnabled = enabled
    }

    // ==================================================
    // GREEDY MESHING HELPERS
    // ==================================================

    // For each axis:
    // X faces use U=Y and V=Z.
    // Y faces use U=Z and V=X.
    // Z faces use U=X and V=Y.

    function readAxisBlock(
        axis: number,
        axisPosition: number,
        u: number,
        v: number
    ): number {
        if (axis == 0) {
            return readBlock(axisPosition, u, v)
        }

        if (axis == 1) {
            return readBlock(v, axisPosition, u)
        }

        return readBlock(u, v, axisPosition)
    }

    // Read a block, straight from the chunk's array when it is inside it.
    function readNear(p: Chunk, x: number, y: number, z: number): number {
        let lx = x - p.x, ly = y - p.y, lz = z - p.z
        if (lx >= 0 && lx < 8 && ly >= 0 && ly < 8 && lz >= 0 && lz < 8)
            return p.cells[lx + 8 * ly + 64 * lz]
        return readBlock(x, y, z)
    }

    function readAxisNear(p: Chunk, axis: number, axisPosition: number, u: number, v: number): number {
        if (axis == 0) return readNear(p, axisPosition, u, v)
        if (axis == 1) return readNear(p, v, axisPosition, u)
        return readNear(p, u, v, axisPosition)
    }

    function getFaceMaterial(
        p: Chunk,
        axis: number,
        sign: number,
        slice: number,
        u: number,
        v: number
    ): number {
        let voxelPosition = sign > 0 ? slice - 1 : slice
        let neighborPosition = sign > 0 ? slice : slice - 1
        let material = readAxisNear(p, axis, voxelPosition, u, v)
        if (material == AIR) return AIR
        if (readAxisNear(p, axis, neighborPosition, u, v) != AIR) return AIR
        return material
    }

    let maskBuffer: number[] = []
    for (let i = 0; i < 64; i++) maskBuffer.push(0)

    function drawGreedyRectangle(
        axis: number,
        sign: number,
        plane: number,
        u: number,
        v: number,
        width: number,
        height: number,
        material: number
    ) {
        let x1 = 0
        let y1 = 0
        let z1 = 0

        let x2 = 0
        let y2 = 0
        let z2 = 0

        let x3 = 0
        let y3 = 0
        let z3 = 0

        let x4 = 0
        let y4 = 0
        let z4 = 0

        if (axis == 0) {
            x1 = plane
            y1 = u
            z1 = v

            x2 = plane
            y2 = u + width
            z2 = v

            x3 = plane
            y3 = u + width
            z3 = v + height

            x4 = plane
            y4 = u
            z4 = v + height
        } else if (axis == 1) {
            x1 = v
            y1 = plane
            z1 = u

            x2 = v
            y2 = plane
            z2 = u + width

            x3 = v + height
            y3 = plane
            z3 = u + width

            x4 = v + height
            y4 = plane
            z4 = u
        } else {
            x1 = u
            y1 = v
            z1 = plane

            x2 = u + width
            y2 = v
            z2 = plane

            x3 = u + width
            y3 = v + height
            z3 = plane

            x4 = u
            y4 = v + height
            z4 = plane
        }

        let face = 0

        if (axis == 0 && sign > 0) face = 0
        else if (axis == 0) face = 1
        else if (axis == 1 && sign > 0) face = 2
        else if (axis == 1) face = 3
        else if (axis == 2 && sign > 0) face = 4
        else face = 5

        let centerX = (x1 + x2 + x3 + x4) / 4
        let centerY = (y1 + y2 + y3 + y4) / 4
        let centerZ = (z1 + z2 + z3 + z4) / 4

        let color = shadeMaterial(
            material,
            face,
            centerX,
            centerY,
            centerZ
        )

        faceAxis = axis
        activeTile = tiles[slot(material)]
        activeTexture = materialTextures[slot(material)]

        if (activeTexture == undefined) {
            activeTexture = TextureStyle.Solid
        }

        activeTextureScale = materialScales[slot(material)]

        if (activeTextureScale == undefined) {
            activeTextureScale = 4
        }

        drawWorldQuad(
            x1, y1, z1,
            x2, y2, z2,
            x3, y3, z3,
            x4, y4, z4,
            color
        )
    }

    // ==================================================
    // GREEDY MESHING
    // ==================================================

    function renderGreedyDirection(
        p: Chunk,
        out: number[],
        axis: number,
        sign: number,
        minX: number, maxX: number,
        minY: number, maxY: number,
        minZ: number, maxZ: number
    ) {
        let sliceMin = minX
        let sliceMax = maxX
        let uMin = minY
        let uMax = maxY
        let vMin = minZ
        let vMax = maxZ

        if (axis == 1) {
            sliceMin = minY
            sliceMax = maxY
            uMin = minZ
            uMax = maxZ
            vMin = minX
            vMax = maxX
        } else if (axis == 2) {
            sliceMin = minZ
            sliceMax = maxZ
            uMin = minX
            uMax = maxX
            vMin = minY
            vMax = maxY
        }

        let uCount = uMax - uMin + 1
        let vCount = vMax - vMin + 1

        // The final slice exposes the positive outer boundary.
        for (
            let slice = sliceMin + (sign > 0 ? 1 : 0);
            slice <= sliceMax + (sign > 0 ? 1 : 0);
            slice++
        ) {
            let mask = maskBuffer
            let any = false

            // Build the face mask for this slice.
            for (let v = 0; v < vCount; v++) {
                for (let u = 0; u < uCount; u++) {
                    let material = getFaceMaterial(p, axis, sign, slice, u + uMin, v + vMin)
                    mask[v * uCount + u] = material
                    if (material != AIR) any = true
                }
            }
            if (!any) continue

            // Merge equal neighboring material faces.
            for (let v = 0; v < vCount; v++) {
                for (let u = 0; u < uCount; u++) {
                    let index = v * uCount + u
                    let material = mask[index]

                    if (material == AIR) {
                        continue
                    }

                    let rectangleWidth = 1

                    while (
                        u + rectangleWidth < uCount &&
                        mask[index + rectangleWidth] == material
                    ) {
                        rectangleWidth++
                    }

                    let rectangleHeight = 1
                    let canGrow = true

                    while (
                        v + rectangleHeight < vCount &&
                        canGrow
                    ) {
                        for (
                            let checkU = 0;
                            checkU < rectangleWidth;
                            checkU++
                        ) {
                            let checkIndex =
                                (v + rectangleHeight) * uCount +
                                u + checkU

                            if (mask[checkIndex] != material) {
                                canGrow = false
                            }
                        }

                        if (canGrow) {
                            rectangleHeight++
                        }
                    }

                    // Mark merged mask cells as empty.
                    for (
                        let clearV = 0;
                        clearV < rectangleHeight;
                        clearV++
                    ) {
                        for (
                            let clearU = 0;
                            clearU < rectangleWidth;
                            clearU++
                        ) {
                            let clearIndex =
                                (v + clearV) * uCount +
                                u + clearU

                            mask[clearIndex] = AIR
                        }
                    }

                    out.push(axis)
                    out.push(sign)
                    out.push(slice)
                    out.push(u + uMin)
                    out.push(v + vMin)
                    out.push(rectangleWidth)
                    out.push(rectangleHeight)
                    out.push(material)
                }
            }
        }
    }

    function renderGreedyWorld() {
        // only chunks whose blocks changed get a new mesh
        for (let p of chunks) {
            if (!p.dirty) continue
            p.mesh = []
            for (let axis = 0; axis < 3; axis++)
                for (let sign = -1; sign <= 1; sign += 2)
                    renderGreedyDirection(p, p.mesh, axis, sign, p.x, p.x + 7, p.y, p.y + 7, p.z, p.z + 7)
            p.dirty = false
        }
        dirty = false
        for (let p of chunks) {
            if (boxOn && (p.x > boxX2 || p.x + 7 < boxX1 || p.y > boxY2 || p.y + 7 < boxY1 || p.z > boxZ2 || p.z + 7 < boxZ1)) continue
            let m = p.mesh
            for (let i = 0; i < m.length; i += 8) {
                let axis = m[i]
                let eye = axis == 0 ? cameraX : (axis == 1 ? cameraY : cameraZ)
                if ((eye - m[i + 2]) * m[i + 1] <= 0) continue
                drawGreedyRectangle(axis, m[i + 1], m[i + 2], m[i + 3], m[i + 4], m[i + 5], m[i + 6], m[i + 7])
            }
        }
    }

    //% block="change rendering to $newMode"
    //% blockId=arcade3d_change_rendering
    //% group="Rendering"
    //% weight=120
    export function changeRendering(newMode: RenderMode) {
        if (newMode == RenderMode.ThreeD) start()
        else stop()
    }

    //% block="get rendering mode"
    //% blockId=arcade3d_get_rendering_mode
    //% group="Rendering"
    export function getRenderingMode(): RenderMode {
        return mode
    }

    //% block="render 3D world"
    //% blockId=arcade3d_render
    //% group="Rendering"
    export function render() {
        if (!running || mode != RenderMode.ThreeD) {
            return
        }

        changed = false
        framebuffer.fill(0)
        clearDepthBuffer()
        boundMinX = SCREEN_W
        boundMinY = SCREEN_H
        boundMaxX = -1
        boundMaxY = -1
        renderGreedyWorld()
        renderBodies()

        scene.setBackgroundImage(framebuffer)
    }

    // ==================================================
    // ENGINE CONTROLS
    // ==================================================

    //% block="start 3D engine"
    //% blockId=arcade3d_start
    //% group="Engine"
    export function start() {
        if (!running) previous = scene.backgroundImage()
        mode = RenderMode.ThreeD
        lastTick = game.runtime()
        running = true

        if (!updateInstalled) {
            updateInstalled = true

            game.onUpdateInterval(50, function () {
                if (running && tmSync) syncStep()
                if (running) tickPhysics()
                if (changed && running && mode == RenderMode.ThreeD) {
                    render()
                }
            })
        }

        render()
    }

    //% block="stop 3D engine"
    //% blockId=arcade3d_stop
    //% group="Engine"
    export function stop() {
        if (running && previous) scene.setBackgroundImage(previous)
        previous = null
        mode = RenderMode.TwoD
        running = false
    }

    //% block="is 3D engine running"
    //% blockId=arcade3d_is_running
    //% group="Engine"
    export function isRunning(): boolean {
        return running
    }

    // ==================================================
    // TILEMAP BUILDING
    // ==================================================
    // Tilemap column -> world x, row -> world z (flipped so the 3D world
    // is not a mirror image of the 2D map: row 0, the top of the map, is
    // the far end), tile height -> world y.

    let tmImages: Image[] = []       // tile images that have a block
    let tmMaterials: number[] = []
    let tmHeights: number[] = []
    let tmNextArt = 200              // material ids handed out for tile art
    let tmWallMaterial = STONE
    let tmWallHeight = 2
    let tmFloor = AIR
    let tmBaseY = 0
    let tmSync = false
    // what is built right now, per tilemap cell
    let tmData: any = null           // the tilemap data it was built from
    let tmCols = 0
    let tmRows = 0
    let tmBuiltIndex: number[] = []
    let tmBuiltWall: boolean[] = []
    let tmBuiltHeight: number[] = []
    let tmBuiltFloor: boolean[] = []
    let tmIndexCache: number[] = []  // tileset index -> mapping (-1 none, -2 unknown)

    function sameImage(a: Image, b: Image): boolean {
        if (a == b) return true
        if (!a || !b || a.width != b.width || a.height != b.height) return false
        return a.equals(b)
    }

    function mapTile(tile: Image, material: number, height: number) {
        for (let i = 0; i < tmImages.length; i++) {
            if (sameImage(tmImages[i], tile)) {
                tmMaterials[i] = material
                tmHeights[i] = height
                tmIndexCache = []
                return
            }
        }
        tmImages.push(tile)
        tmMaterials.push(material)
        tmHeights.push(height)
        tmIndexCache = []
    }

    /**
     * Tiles like this one become a column of blocks: material and height
     * in blocks. Height 0 makes a flat floor block of that material.
     */
    //% block="tile $tile builds material $material height $height"
    //% blockId=arcade3d_tile_material group="Tilemap" weight=100
    //% tile.shadow=tileset_tile_picker tile.decompileIndirectFixedInstances=true
    //% height.defl=1
    export function setTileBlock(tile: Image, material: number, height: number) {
        mapTile(tile, Math.max(0, Math.floor(material)), clamp(Math.floor(height), 0, 64))
    }

    /**
     * Tiles like this one become a column of blocks textured with the
     * tile's own pixel art, shaded so they still look 3D. Height 0 makes
     * a flat floor block showing the art.
     */
    //% block="tile $tile builds block with its own art height $height"
    //% blockId=arcade3d_tile_art group="Tilemap" weight=99
    //% tile.shadow=tileset_tile_picker tile.decompileIndirectFixedInstances=true
    //% height.defl=1
    export function setTileArtBlock(tile: Image, height: number) {
        let material = 0
        for (let i = 0; i < tmImages.length; i++)
            if (sameImage(tmImages[i], tile) && tmMaterials[i] >= 200) material = tmMaterials[i]
        if (!material) material = tmNextArt++
        setTextureImage(material, tile)
        // pixels that are transparent in the tile art show this colour
        setMaterialColor(material, 15)
        materialArtShade[slot(material)] = true
        mapTile(tile, material, clamp(Math.floor(height), 0, 64))
    }

    /** Wall tiles that have no block of their own use this material and height. */
    //% block="walls without a block: material $material height $height"
    //% blockId=arcade3d_tile_walls group="Tilemap" weight=90
    //% material.defl=3 height.defl=2
    export function setTilemapWalls(material: number, height: number) {
        tmWallMaterial = Math.max(0, Math.floor(material))
        tmWallHeight = clamp(Math.floor(height), 0, 64)
    }

    /** Floor block under tiles that have no flat block of their own (material 0 = no floor). */
    //% block="tilemap floor material $material"
    //% blockId=arcade3d_tile_floor group="Tilemap" weight=89
    export function setTilemapFloor(material: number) {
        tmFloor = Math.max(0, Math.floor(material))
    }

    /** Colour used to shade tile-art blocks on faces turned away from the sun. */
    //% block="tile art shadow colour $color"
    //% blockId=arcade3d_tile_shadow group="Tilemap" weight=88
    //% color.defl=15
    export function setTileArtShadow(color: number) {
        changed = true
        artShadow = clamp(Math.floor(color), 1, 15)
    }

    function currentTilemap(): tiles.TileMap {
        let tm = game.currentScene().tileMap
        if (!tm || !tm.data) return null
        return tm
    }

    function tileSize(tm: tiles.TileMap): number {
        return 1 << tm.data.scale
    }

    // which mapping (index into tmImages) a tileset index uses, or -1
    function mappingFor(tm: tiles.TileMap, index: number): number {
        let cached = tmIndexCache[index]
        if (cached != undefined && cached != -2) return cached
        let found = -1
        let img = tm.data.getTileImage(index)
        if (img) for (let i = 0; i < tmImages.length; i++) {
            if (sameImage(tmImages[i], img)) { found = i; break }
        }
        tmIndexCache[index] = found
        return found
    }

    function clearCell(i: number) {
        let col = i % tmCols, row = Math.idiv(i, tmCols)
        let x = col, z = tmRows - 1 - row
        for (let y = 0; y < tmBuiltHeight[i]; y++) writeBlock(x, tmBaseY + y, z, AIR)
        if (tmBuiltFloor[i]) writeBlock(x, tmBaseY - 1, z, AIR)
        tmBuiltHeight[i] = 0
        tmBuiltFloor[i] = false
    }

    function buildCell(tm: tiles.TileMap, col: number, row: number) {
        let i = row * tmCols + col
        clearCell(i)
        let index = tm.data.getTile(col, row)
        let wall = tm.isObstacle(col, row)
        tmBuiltIndex[i] = index
        tmBuiltWall[i] = wall
        let material = AIR
        let height = 0
        let m = mappingFor(tm, index)
        if (m >= 0) {
            material = tmMaterials[m]
            height = tmHeights[m]
        } else if (wall) {
            material = tmWallMaterial
            height = tmWallHeight
        }
        let x = col, z = tmRows - 1 - row
        // a flat tile (height 0) is a floor block of its own material or
        // art; other tiles stand on the shared floor, if there is one
        let floor = m >= 0 && height == 0 ? material : tmFloor
        if (floor > 0) {
            writeBlock(x, tmBaseY - 1, z, floor)
            tmBuiltFloor[i] = true
        }
        if (material > 0) {
            for (let y = 0; y < height; y++) writeBlock(x, tmBaseY + y, z, material)
            tmBuiltHeight[i] = height
        }
    }

    /**
     * Build the 3D world from the current tilemap. Columns start at the
     * given height; the floor (if set) goes one block below.
     */
    //% block="build 3D world from tilemap || at height $baseY"
    //% blockId=arcade3d_build_tilemap group="Tilemap" weight=80
    //% expandableArgumentMode="toggle"
    export function buildFromTilemap(baseY?: number) {
        // take down what the last build made
        for (let i = 0; i < tmCols * tmRows; i++) clearCell(i)
        tmCols = 0
        tmRows = 0
        tmData = null
        let tm = currentTilemap()
        if (!tm) return
        tmBaseY = Math.floor(baseY || 0)
        tmData = tm.data
        tmCols = tm.data.width
        tmRows = tm.data.height
        tmIndexCache = []
        tmBuiltIndex = []
        tmBuiltWall = []
        tmBuiltHeight = []
        tmBuiltFloor = []
        for (let i = 0; i < tmCols * tmRows; i++) {
            tmBuiltIndex.push(-1)
            tmBuiltWall.push(false)
            tmBuiltHeight.push(0)
            tmBuiltFloor.push(false)
        }
        for (let row = 0; row < tmRows; row++)
            for (let col = 0; col < tmCols; col++) buildCell(tm, col, row)
        changed = true
    }

    /**
     * Keep the 3D world in step with the tilemap: changed tiles (set tile,
     * set wall) are rebuilt, and a new tilemap is built from scratch.
     */
    //% block="auto-update 3D world from tilemap $enabled"
    //% blockId=arcade3d_sync_tilemap group="Tilemap" weight=79
    export function syncTilemap(enabled: boolean) {
        tmSync = enabled
        if (enabled && !tmData) buildFromTilemap(tmBaseY)
    }

    /** Rebuild one tile's column, e.g. after changing it. */
    //% block="update 3D tile at column $col row $row"
    //% blockId=arcade3d_update_tile group="Tilemap" weight=78
    export function updateTile(col: number, row: number) {
        let tm = currentTilemap()
        if (!tm || tm.data != tmData) return
        col = Math.floor(col)
        row = Math.floor(row)
        if (col < 0 || row < 0 || col >= tmCols || row >= tmRows) return
        buildCell(tm, col, row)
    }

    function syncStep() {
        let tm = currentTilemap()
        if (!tm) return
        if (tm.data != tmData) {               // a new level was loaded
            buildFromTilemap(tmBaseY)
            return
        }
        for (let row = 0; row < tmRows; row++)
            for (let col = 0; col < tmCols; col++) {
                let i = row * tmCols + col
                if (tm.data.getTile(col, row) != tmBuiltIndex[i] || tm.isObstacle(col, row) != tmBuiltWall[i])
                    buildCell(tm, col, row)
            }
    }

    /** World x of a tilemap pixel x position (e.g. a sprite's x). */
    //% block="3D x of tilemap pixel x $px"
    //% blockId=arcade3d_tile_world_x group="Tilemap" weight=70
    export function worldX(px: number): number {
        let tm = currentTilemap()
        return tm ? px / tileSize(tm) : px / 16
    }

    /** World z of a tilemap pixel y position (e.g. a sprite's y). */
    //% block="3D z of tilemap pixel y $py"
    //% blockId=arcade3d_tile_world_z group="Tilemap" weight=69
    export function worldZ(py: number): number {
        let tm = currentTilemap()
        let rows = tm ? tm.data.height : tmRows
        return rows - py / (tm ? tileSize(tm) : 16)
    }

    /**
     * Put the camera where a sprite stands in the 3D tilemap world, at
     * eye height (in blocks above the column base). Set the direction
     * it looks with "set camera rotation".
     */
    //% block="camera follows sprite $sprite eye height $eye"
    //% blockId=arcade3d_camera_sprite group="Tilemap" weight=68
    //% sprite.shadow=variables_get sprite.defl=mySprite eye.defl=0.6
    export function cameraFollowSprite(sprite: Sprite, eye: number) {
        if (!sprite) return
        setCameraPosition(worldX(sprite.x), tmBaseY + eye, worldZ(sprite.y))
    }

    // ==================================================
    // INFORMATION
    // ==================================================

    //% block="get voxel count"
    //% blockId=arcade3d_voxel_count
    //% group="Information"
    export function getVoxelCount(): number {
        return voxelCount
    }

    //% block="get camera X"
    //% blockId=arcade3d_camera_x
    //% group="Information"
    export function getCameraX(): number {
        return cameraX
    }

    //% block="get camera Y"
    //% blockId=arcade3d_camera_y
    //% group="Information"
    export function getCameraY(): number {
        return cameraY
    }

    //% block="get camera Z"
    //% blockId=arcade3d_camera_z
    //% group="Information"
    export function getCameraZ(): number {
        return cameraZ
    }

    // Initialize built-in material defaults.
    initializeMaterials()
}
