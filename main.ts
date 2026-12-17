/**
 * 3DArcade 0.10.0 - extension source only
 *
 * 0.10.0:
 * - easy.ts: start a 3D game, a player that walks, levels from a picture,
 *   and 3D enemies, all with simple blocks
 * - Pick materials from a menu instead of by number
 * - Textures use a material's own shades, if it has them
 * - builder.ts: build levels from big parts with the mouse
 * - Renders more than 2 times faster, without holes between blocks
 * - Hooks so that easy.ts can draw things into the 3D world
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
    let frameTime = 50
    let lastFrame = -1000

    class Chunk {
        x: number
        y: number
        z: number
        cells: number[]
        count: number
        mesh: number[]      // cached greedy rectangles, 9 numbers each
        looks: number[]     // the colours of the rectangles, 8 numbers each
        lookVersion: number
        dirty: boolean      // blocks changed since the mesh was built
        constructor(x: number, y: number, z: number) {
            this.x = x
            this.y = y
            this.z = z
            this.cells = []
            this.count = 0
            this.mesh = []
            this.looks = []
            this.lookVersion = -1
            this.dirty = true
            for (let i = 0; i < 512; i++) this.cells.push(0)
        }
    }

    // Mark a chunk (if it exists) as needing a new mesh.
    function touchChunk(x: number, y: number, z: number) {
        let p = lookup(x, y, z, false)
        if (p) p.dirty = true
    }
    let tiles: Image[] = []
    let activeTile: Image = null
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
    let materialDark: Image[] = []     // the picture for faces without sun
    let materialArtShade: boolean[] = []
    let artMix = 0
    // darker and lighter colour for texture details
    let texDark = 1
    let texDark2 = 1
    let texLight = 1
    // pictures with holes: pixels with colour 0 are not drawn
    let cutout = false
    // grows when light, colours or blocks change: then faces are shaded again
    let lightVersion = 0
    let exactShadows = false
    // -1: find out, 0: light, 1: shadow
    let knownShadow = -1
    let lastBrightness = 1
    // no block is higher than this
    let worldTop = -100000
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
    //% material.shadow=arcade3d_material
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
        return d > depthBase ? 1/(d-depthBase) : 1000000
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
        materialDark.push(null)
        materialRamps.push(null)
        materialArtShade.push(false)
        materialColors.push(13)
        materialTextures.push(TextureStyle.Solid)
        materialScales.push(4)
        return ids.length - 1
    }

    let framebuffer = image.create(SCREEN_W, SCREEN_H)
    let depthBuffer: number[] = []
    let depthBase = 0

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
        lightVersion++
        if (id > 0 && fy > worldTop) worldTop = fy
        if (exactShadows) {
            // the shadow can fall on chunks that are 4 blocks away
            for (let k = 0; k < 8; k++) touchChunk(fx + ((k & 1) ? 4 : -4), fy + ((k & 2) ? 4 : -4), fz + ((k & 4) ? 4 : -4))
        }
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
    //% material.shadow=arcade3d_material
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
    //% material.shadow=arcade3d_material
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
    //% material.shadow=arcade3d_material
    //% blockId=arcade3d_material_color
    //% group="Materials"
    export function setMaterialColor(material: number, color: number) {
        lightVersion++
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
        lightVersion++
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
        lightVersion++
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
    //% material.shadow=arcade3d_material
    //% blockId=arcade3d_material_texture
    //% group="Textures"
    export function setMaterialTexture(
        material: number,
        style: TextureStyle
    ) {
        lightVersion++
        changed = true
        materialTextures[slot(material)] = style
        tiles[slot(material)] = null
    }

    // A nonzero image pixel uses its exact palette color. Zero reveals the shaded base.
    //% block="set material $material texture image $tile"
    //% material.shadow=arcade3d_material
    //% blockId=arcade3d_tile_image group="Textures"
    //% tile.shadow=screen_image_picker
    export function setTextureImage(material: number, tile: Image) {
        tiles[slot(material)] = tile
        changed = true
    }

    //% block="set material $material texture scale to $scale"
    //% material.shadow=arcade3d_material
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
            let dark = texDark
            let light = texLight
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

            return texDark
        }

        if (activeTexture == TextureStyle.Stripes) {
            if (Math.floor(x / scale) % 2 == 0) {
                return baseColor
            }

            return texDark2
        }

        if (activeTexture == TextureStyle.Dots) {
            if (
                (x % (scale * 2) + scale * 2) % (scale * 2) < 2 &&
                (y % (scale * 2) + scale * 2) % (scale * 2) < 2
            ) {
                return texLight
            }

            return baseColor
        }

        if (activeTexture == TextureStyle.Grain) {
            let noise = (x * 13 + y * 7 + x * y) % 5

            if (noise == 0) {
                return texDark2
            }

            if (noise == 1) {
                return texLight
            }

            return baseColor
        }

        return baseColor
    }

    // ==================================================
    // CAMERA
    // ==================================================

    // The camera's directions, worked out once per render.
    let yawC = 1, yawS = 0, pitC = 1, pitS = 0, zoom = 100

    function prepareCamera() {
        yawC = Math.cos(cameraYaw)
        yawS = Math.sin(cameraYaw)
        pitC = Math.cos(cameraPitch)
        pitS = Math.sin(cameraPitch)
        zoom = FOCAL_LENGTH * fieldOfView
    }

    /** Where a place is on the screen: [x, y, how far], or null if it is behind you. */
    export function toScreen(x: number, y: number, z: number): number[] {
        prepareCamera()
        let dx = x - cameraX, dy = y - cameraY, dz = z - cameraZ
        let flat = dx * yawS + dz * yawC
        let deep = dy * pitS + flat * pitC
        if (deep < NEAR_PLANE) return null
        return [SCREEN_W / 2 + (dx * yawC - dz * yawS) * zoom / deep, SCREEN_H / 2 - (dy * pitC - flat * pitS) * zoom / deep, deep]
    }

    /** The direction [x, y, z] from the camera through a pixel (length 1). */
    export function screenRay(px: number, py: number): number[] {
        prepareCamera()
        let a = (px - SCREEN_W / 2) / zoom
        let b = (SCREEN_H / 2 - py) / zoom
        let flat = pitC - b * pitS
        let x = a * yawC + flat * yawS
        let y = b * pitC + pitS
        let z = flat * yawC - a * yawS
        let l = Math.sqrt(x * x + y * y + z * z)
        return [x / l, y / l, z / l]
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
        }
        // Everything in this render gets a number higher than all the old ones,
        // so the buffer never has to be emptied.
        depthBase += 2 / NEAR_PLANE
    }

    // ==================================================
    // TRIANGLE RASTERIZER
    // ==================================================

    // One function does it all, because calls are slow: turn the 4 corners
    // into camera space, cut off what is behind the camera, and fill row by
    // row. 1/z, u/z and v/z are flat planes on the screen, so one step to the
    // right always adds the same amount.

    // corners in the world: x, y, z, u, v
    let cX = [0, 0, 0, 0], cY = [0, 0, 0, 0], cZ = [0, 0, 0, 0], cU = [0, 0, 0, 0], cV = [0, 0, 0, 0]
    // corners as the camera sees them, and after cutting
    let eX = [0, 0, 0, 0], eY = [0, 0, 0, 0], eZ = [0, 0, 0, 0]
    let sX = [0, 0, 0, 0, 0, 0], sY = [0, 0, 0, 0, 0, 0], sI = [0, 0, 0, 0, 0, 0], sU = [0, 0, 0, 0, 0, 0], sV = [0, 0, 0, 0, 0, 0]
    let spanL: number[] = []
    let spanR: number[] = []
    for (let i = 0; i < SCREEN_H; i++) {
        spanL.push(0)
        spanR.push(0)
    }
    // a little too wide, so that there are no holes between neighbours
    const SEAM = 0.06

    function fillQuad(color: number) {
        let near = 0
        for (let i = 0; i < 4; i++) {
            let dx = cX[i] - cameraX, dy = cY[i] - cameraY, dz = cZ[i] - cameraZ
            let flat = dx * yawS + dz * yawC
            let z = dy * pitS + flat * pitC
            eX[i] = dx * yawC - dz * yawS
            eY[i] = dy * pitC - flat * pitS
            eZ[i] = z
            if (z < NEAR_PLANE) near++
        }
        if (near == 4) return
        let n = 0
        let x0 = 100000, x1 = -100000, y0 = 100000, y1 = -100000
        for (let i = 0; i < 4; i++) {
            let k = (i + 3) & 3
            let za = eZ[k], zb = eZ[i]
            if (near > 0 && (za >= NEAR_PLANE) != (zb >= NEAR_PLANE)) {
                let t = (NEAR_PLANE - za) / (zb - za)
                let iz = 1 / NEAR_PLANE
                sX[n] = SCREEN_W / 2 + (eX[k] + (eX[i] - eX[k]) * t) * zoom * iz
                sY[n] = SCREEN_H / 2 - (eY[k] + (eY[i] - eY[k]) * t) * zoom * iz
                sI[n] = iz
                sU[n] = (cU[k] + (cU[i] - cU[k]) * t) * iz
                sV[n] = (cV[k] + (cV[i] - cV[k]) * t) * iz
                n++
            }
            if (zb >= NEAR_PLANE) {
                let iz = 1 / zb
                sX[n] = SCREEN_W / 2 + eX[i] * zoom * iz
                sY[n] = SCREEN_H / 2 - eY[i] * zoom * iz
                sI[n] = iz
                sU[n] = cU[i] * iz
                sV[n] = cV[i] * iz
                n++
            }
        }
        for (let i = 0; i < n; i++) {
            let x = sX[i], y = sY[i]
            if (x < x0) x0 = x
            if (x > x1) x1 = x
            if (y < y0) y0 = y
            if (y > y1) y1 = y
        }
        if (n < 3 || x1 < 0 || x0 > SCREEN_W || y1 < 0 || y0 > SCREEN_H) return

        // the biggest triangle gives the best planes
        let best = 0, det = 0
        let ox = sX[0], oy = sY[0]
        for (let i = 1; i < n - 1; i++) {
            let a = (sX[i] - ox) * (sY[i + 1] - oy) - (sX[i + 1] - ox) * (sY[i] - oy)
            if (a * a > det * det) {
                det = a
                best = i
            }
        }
        if (det < 0.001 && det > -0.001) return
        let ax = sX[best] - ox, ay = sY[best] - oy, bx = sX[best + 1] - ox, by = sY[best + 1] - oy
        let qa = sI[best] - sI[0], qb = sI[best + 1] - sI[0]
        let ix = (qa * by - qb * ay) / det, iy = (ax * qb - bx * qa) / det
        let ic = sI[0] - ix * ox - iy * oy + depthBase

        let top = Math.max(0, Math.ceil(y0 - 0.5 - SEAM)), low = Math.min(SCREEN_H - 1, Math.floor(y1 - 0.5 + SEAM))
        if (top > low) return
        for (let y = top; y <= low; y++) {
            spanL[y] = 100000
            spanR[y] = -100000
        }
        for (let i = 0; i < n; i++) {
            let k = i == 0 ? n - 1 : i - 1
            let xa = sX[k], ya = sY[k], xb = sX[i], yb = sY[i]
            if (ya > yb) {
                let t = xa; xa = xb; xb = t
                t = ya; ya = yb; yb = t
            }
            let from = Math.ceil(ya - 0.5 - SEAM), to = Math.floor(yb - 0.5 + SEAM)
            if (from < top) from = top
            if (to > low) to = low
            let step = yb - ya > 0.0001 ? (xb - xa) / (yb - ya) : 0
            let flat = step == 0
            for (let y = from; y <= to; y++) {
                let x = xa + (y + 0.5 - ya) * step
                if (flat) {
                    if (xa < spanL[y]) spanL[y] = xa
                    if (xa > spanR[y]) spanR[y] = xa
                    x = xb
                } else if (y + 0.5 < ya) x = xa
                else if (y + 0.5 > yb) x = xb
                if (x < spanL[y]) spanL[y] = x
                if (x > spanR[y]) spanR[y] = x
            }
        }

        if (top < boundMinY) boundMinY = top
        if (low > boundMaxY) boundMaxY = low
        let wide0 = Math.max(0, Math.floor(x0)), wide1 = Math.min(SCREEN_W - 1, Math.ceil(x1))
        if (wide0 < boundMinX) boundMinX = wide0
        if (wide1 > boundMaxX) boundMaxX = wide1

        let plain = activeTexture == TextureStyle.Solid && !activeTile
        if (plain && shadeMix <= 0) {
            for (let y = top; y <= low; y++) {
                let l = Math.ceil(spanL[y] - 0.5 - SEAM), r = Math.floor(spanR[y] - 0.5 + SEAM)
                if (l < 0) l = 0
                if (r >= SCREEN_W) r = SCREEN_W - 1
                if (l > r) continue
                let index = y * SCREEN_W + l
                let iz = ix * (l + 0.5) + iy * (y + 0.5) + ic
                let run = -1
                for (let x = l; x <= r; x++) {
                    if (iz > depthBuffer[index]) {
                        depthBuffer[index] = iz
                        if (run < 0) run = x
                    } else if (run >= 0) {
                        framebuffer.fillRect(run, y, x - run, 1, color)
                        run = -1
                    }
                    index++
                    iz += ix
                }
                if (run >= 0) framebuffer.fillRect(run, y, r - run + 1, 1, color)
            }
            return
        }

        qa = sU[best] - sU[0]
        qb = sU[best + 1] - sU[0]
        let ux = (qa * by - qb * ay) / det, uy = (ax * qb - bx * qa) / det
        let uc = sU[0] - ux * ox - uy * oy
        qa = sV[best] - sV[0]
        qb = sV[best + 1] - sV[0]
        let vx = (qa * by - qb * ay) / det, vy = (ax * qb - bx * qa) / det
        let vc = sV[0] - vx * ox - vy * oy
        let mix = plain ? shadeMix : 0
        let dark = plain ? 0 : artMix
        let tile = activeTile
        let tw = tile ? tile.width : 1, th = tile ? tile.height : 1
        for (let y = top; y <= low; y++) {
            let l = Math.ceil(spanL[y] - 0.5 - SEAM), r = Math.floor(spanR[y] - 0.5 + SEAM)
            if (l < 0) l = 0
            if (r >= SCREEN_W) r = SCREEN_W - 1
            if (l > r) continue
            let index = y * SCREEN_W + l
            let iz = ix * (l + 0.5) + iy * (y + 0.5) + ic
            let uz = ux * (l + 0.5) + uy * (y + 0.5) + uc
            let vz = vx * (l + 0.5) + vy * (y + 0.5) + vc
            let row = (y & 3) << 2
            for (let x = l; x <= r; x++) {
                if (iz > depthBuffer[index]) {
                    let col = color
                    if (tile) {
                        let u = uz / (iz - depthBase), v = vz / (iz - depthBase)
                        if (cutout) {
                            col = tile.getPixel(u * tw, v * th)
                        } else {
                            u = tile.getPixel((u - Math.floor(u)) * tw, (v - Math.floor(v)) * th)
                            if (u > 0) col = u
                            if (dark > 0) if (BAYER[row + (x & 3)] < dark) col = artShadow
                        }
                    } else if (plain) {
                        if (BAYER[row + (x & 3)] < mix) col = shadeAlt
                    } else {
                        col = texturePixel(color, uz / (iz - depthBase), vz / (iz - depthBase))
                        if (dark > 0) if (BAYER[row + (x & 3)] < dark) col = artShadow
                    }
                    if (col > 0) {
                        depthBuffer[index] = iz
                        framebuffer.setPixel(x, y, col)
                    }
                }
                index++
                iz += ix
                uz += ux
                vz += vx
            }
        }
    }

    // ==================================================
    // HOOKS FOR easy.ts (no blocks)
    // ==================================================

    let painters: (() => void)[] = []

    /** Runs in every render, after the blocks: draw faces from here. */
    export function onPaint(handler: () => void) {
        painters.push(handler)
    }

    /** The picture has to be drawn again. */
    export function redraw() {
        changed = true
    }

    /** Milliseconds between two renders (50 is the classic speed). */
    export function setFrameTime(time: number) {
        frameTime = Math.max(0, time)
    }

    /** One flat face with 4 corners [x, y, z, x, y, z, ...] in one colour. */
    export function paintFace(p: number[], color: number) {
        activeTexture = TextureStyle.Solid
        activeTile = null
        shadeMix = 0
        for (let i = 0; i < 4; i++) {
            cX[i] = p[i * 3]
            cY[i] = p[i * 3 + 1]
            cZ[i] = p[i * 3 + 2]
        }
        fillQuad(color)
    }

    /** A picture on a face. The corners start at the top left and go clockwise. */
    export function paintPicture(p: number[], picture: Image) {
        activeTexture = TextureStyle.Solid
        activeTile = picture
        shadeMix = 0
        artMix = 0
        cutout = true
        for (let i = 0; i < 4; i++) {
            cX[i] = p[i * 3]
            cY[i] = p[i * 3 + 1]
            cZ[i] = p[i * 3 + 2]
            cU[i] = i == 1 || i == 2 ? 0.999 : 0.001
            cV[i] = i >= 2 ? 0.999 : 0.001
        }
        fillQuad(1)
        cutout = false
        activeTile = null
    }

    /** Where the camera looks (radians). */
    export function getCameraYaw(): number {
        return cameraYaw
    }

    /** The picture of this material in the sun and in the shadow. */
    export function setPictures(material: number, sunny: Image, dark: Image) {
        let s = slot(material)
        tiles[s] = sunny
        materialDark[s] = dark
        lightVersion++
        changed = true
    }

    /** Switches on shadows that follow every block (the classic ones are per face). */
    export function setExactShadows(on: boolean) {
        exactShadows = on
        lightVersion++
        for (let p of chunks) p.dirty = true
        changed = true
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
            if (sunY > 0 && sy > worldTop) return false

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

        if (direct > 0 && (knownShadow < 0 ? isVoxelShadowed(x, y, z) : knownShadow == 1)) {
            brightness = ambientLight
        }

        brightness = clamp(brightness, 0.1, 1)
        lastBrightness = brightness
        shadeMix = 0
        artMix = materialArtShade[slot(material)] ? clamp((0.85 - brightness) / 0.5, 0, 1) * 0.35 : 0

        let ramp = materialRamps[slot(material)]
        if (ramp && ramp.length > 0) {
            let last = ramp.length - 1
            let step = brightness >= 0.8 ? 0 : (brightness >= 0.55 ? 1 : (brightness >= 0.3 ? 2 : 3))
            texDark = ramp[Math.min(step + 1, last)]
            texDark2 = texDark
            texLight = ramp[Math.min(Math.max(step - 1, 0), last)]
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
        if (brightness < 0.3) base -= 3
        else if (brightness < 0.55) base -= 2
        else if (brightness < 0.8) base -= 1
        base = Math.max(1, base)
        texDark = Math.max(1, base - 1)
        texDark2 = Math.max(1, base - 2)
        texLight = Math.min(15, base + 1)
        return base
    }

    //% block="set ambient light to $value"
    //% blockId=arcade3d_set_ambient
    //% group="Lighting"
    export function setAmbientLight(value: number) {
        lightVersion++
        changed = true
        ambientLight = clamp(value, 0, 1)
    }

    //% block="set directional light strength to $value"
    //% blockId=arcade3d_set_directional_strength
    //% group="Lighting"
    export function setDirectionalLightStrength(value: number) {
        lightVersion++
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
        lightVersion++
        if (exactShadows) for (let p of chunks) p.dirty = true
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
        lightVersion++
        if (exactShadows) for (let p of chunks) p.dirty = true
        changed = true
        shadowsEnabled = enabled
    }

    // ==================================================
    // GREEDY MESHING HELPERS
    // ==================================================

    let maskBuffer: number[] = []
    for (let i = 0; i < 64; i++) maskBuffer.push(0)
    // the blocks of a chunk and one more on every side
    let pad: number[] = []
    for (let i = 0; i < 1000; i++) pad.push(0)

    function fillPad(p: Chunk) {
        let i = 0
        let cells = p.cells
        for (let z = -1; z < 9; z++) {
            for (let y = -1; y < 9; y++) {
                let inside = z >= 0 && z < 8 && y >= 0 && y < 8
                let edge = (z < 0 || z > 7) && (y < 0 || y > 7)
                for (let x = -1; x < 9; x++) {
                    if (edge) pad[i] = 0
                    else if (inside && x >= 0 && x < 8) pad[i] = cells[x + 8 * y + 64 * z]
                    else pad[i] = readBlock(p.x + x, p.y + y, p.z + z)
                    i++
                }
            }
        }
    }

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
        cX[0] = x1; cY[0] = y1; cZ[0] = z1
        cX[1] = x2; cY[1] = y2; cZ[1] = z2
        cX[2] = x3; cY[2] = y3; cZ[2] = z3
        cX[3] = x4; cY[3] = y4; cZ[3] = z4
        for (let i = 0; i < 4; i++) {
            cU[i] = axis == 0 ? cZ[i] - texZ : cX[i] - texX
            cV[i] = axis == 1 ? cZ[i] - texZ : texY - cY[i]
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

        activeTile = tiles[slot(material)]
        activeTexture = materialTextures[slot(material)]

        if (activeTexture == undefined) {
            activeTexture = TextureStyle.Solid
        }

        activeTextureScale = materialScales[slot(material)]

        if (activeTextureScale == undefined) {
            activeTextureScale = 4
        }

        fillQuad(color)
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
        let strideN = axis == 0 ? 1 : (axis == 1 ? 10 : 100)
        let strideU = axis == 0 ? 10 : (axis == 1 ? 100 : 1)
        let strideV = axis == 0 ? 100 : (axis == 1 ? 1 : 10)
        let sunny = exactShadows && shadowsEnabled && (axis == 0 ? sunX : (axis == 1 ? sunY : sunZ)) * sign > 0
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
            let base = 111 + (slice - sliceMin - (sign > 0 ? 1 : 0)) * strideN
            for (let v = 0; v < 8; v++) {
                let at = base + v * strideV
                for (let u = 0; u < 8; u++) {
                    let face = pad[at]
                    if (face != AIR) {
                        if (pad[at + sign * strideN] != AIR) face = AIR
                        else {
                            any = true
                            // blocks in the shadow do not merge with sunny ones
                            face *= 2
                            if (sunny) {
                                let a = slice + sign * 0.01, b = u + uMin + 0.5, c = v + vMin + 0.5
                                if (axis == 0 ? isVoxelShadowed(a, b, c) : (axis == 1 ? isVoxelShadowed(c, a, b) : isVoxelShadowed(b, c, a))) face++
                            }
                        }
                    }
                    mask[v * 8 + u] = face
                    at += strideU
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
                    out.push(material >> 1)
                    out.push(exactShadows ? material & 1 : -1)
                }
            }
        }
    }

    function renderGreedyWorld() {
        // only chunks whose blocks changed get a new mesh
        for (let p of chunks) {
            if (!p.dirty) continue
            fillPad(p)
            p.lookVersion = -1
            p.mesh = []
            for (let axis = 0; axis < 3; axis++)
                for (let sign = -1; sign <= 1; sign += 2)
                    renderGreedyDirection(p, p.mesh, axis, sign, p.x, p.x + 7, p.y, p.y + 7, p.z, p.z + 7)
            p.dirty = false
        }
        dirty = false
        for (let p of chunks) {
            if (boxOn && (p.x > boxX2 || p.x + 7 < boxX1 || p.y > boxY2 || p.y + 7 < boxY1 || p.z > boxZ2 || p.z + 7 < boxZ1)) continue
            // is the ball around this chunk outside of the picture?
            let dx = p.x + 4 - cameraX, dy = p.y + 4 - cameraY, dz = p.z + 4 - cameraZ
            let flat = dx * yawS + dz * yawC
            let deep = dy * pitS + flat * pitC
            if (deep < -7) continue
            let side = dx * yawC - dz * yawS
            let wideX = (deep > 0 ? deep : 0) * SCREEN_W / 2 / zoom + 7 * (1 + SCREEN_W / 2 / zoom)
            if (side > wideX || side < -wideX) continue
            let m = p.mesh
            if (p.lookVersion != lightVersion) {
                p.lookVersion = lightVersion
                p.looks = []
                for (let i = 0; i < m.length; i += 9) lookAt(m, i, p.looks)
            }
            let look = p.looks
            let k = -8
            for (let i = 0; i < m.length; i += 9) {
                k += 8
                let axis = m[i]
                let plane = m[i + 2]
                if (((axis == 0 ? cameraX : (axis == 1 ? cameraY : cameraZ)) - plane) * m[i + 1] <= 0) continue
                let u = m[i + 3], v = m[i + 4]
                let u2 = u + m[i + 5], v2 = v + m[i + 6]
                let s = look[k + 1]
                activeTile = look[k + 4] < 0 ? materialDark[s] : tiles[s]
                activeTexture = materialTextures[s]
                activeTextureScale = materialScales[s]
                shadeMix = look[k + 2]
                shadeAlt = look[k + 3]
                artMix = look[k + 4]
                texDark = look[k + 5]
                texDark2 = look[k + 6]
                texLight = look[k + 7]
                if (axis == 0) {
                    cX[0] = plane; cX[1] = plane; cX[2] = plane; cX[3] = plane
                    cY[0] = u; cY[1] = u2; cY[2] = u2; cY[3] = u
                    cZ[0] = v; cZ[1] = v; cZ[2] = v2; cZ[3] = v2
                    cU[0] = v; cU[1] = v; cU[2] = v2; cU[3] = v2
                    cV[0] = -u; cV[1] = -u2; cV[2] = -u2; cV[3] = -u
                } else if (axis == 1) {
                    cY[0] = plane; cY[1] = plane; cY[2] = plane; cY[3] = plane
                    cZ[0] = u; cZ[1] = u2; cZ[2] = u2; cZ[3] = u
                    cX[0] = v; cX[1] = v; cX[2] = v2; cX[3] = v2
                    cU[0] = v; cU[1] = v; cU[2] = v2; cU[3] = v2
                    cV[0] = u; cV[1] = u2; cV[2] = u2; cV[3] = u
                } else {
                    cZ[0] = plane; cZ[1] = plane; cZ[2] = plane; cZ[3] = plane
                    cX[0] = u; cX[1] = u2; cX[2] = u2; cX[3] = u
                    cY[0] = v; cY[1] = v; cY[2] = v2; cY[3] = v2
                    cU[0] = u; cU[1] = u2; cU[2] = u2; cU[3] = u
                    cV[0] = -v; cV[1] = -v; cV[2] = -v2; cV[3] = -v2
                }
                fillQuad(look[k])
            }
        }
    }

    // Colour, material slot, and shading of one rectangle of a mesh
    function lookAt(m: number[], i: number, out: number[]) {
        let axis = m[i], sign = m[i + 1], plane = m[i + 2]
        let u = m[i + 3] + m[i + 5] / 2, v = m[i + 4] + m[i + 6] / 2
        knownShadow = m[i + 8]
        let face = axis * 2 + (sign > 0 ? 0 : 1)
        out.push(axis == 0 ? shadeMaterial(m[i + 7], face, plane, u, v)
            : (axis == 1 ? shadeMaterial(m[i + 7], face, v, plane, u) : shadeMaterial(m[i + 7], face, u, v, plane)))
        knownShadow = -1
        out.push(slot(m[i + 7]))
        out.push(shadeMix)
        out.push(shadeAlt)
        // less than 0: take the dark picture
        out.push(materialDark[slot(m[i + 7])] && lastBrightness < 0.55 ? -1 : artMix)
        out.push(texDark)
        out.push(texDark2)
        out.push(texLight)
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
        prepareCamera()
        boundMinX = SCREEN_W
        boundMinY = SCREEN_H
        boundMaxX = -1
        boundMaxY = -1
        renderGreedyWorld()
        renderBodies()
        for (let paint of painters) paint()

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

            game.onUpdate(function () {
                if (game.runtime() - lastFrame < frameTime - 8) return
                lastFrame = game.runtime()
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
    //% material.shadow=arcade3d_material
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
        lightVersion++
        mapTile(tile, material, clamp(Math.floor(height), 0, 64))
    }

    /** Wall tiles that have no block of their own use this material and height. */
    //% block="walls without a block: material $material height $height"
    //% material.shadow=arcade3d_material
    //% blockId=arcade3d_tile_walls group="Tilemap" weight=90
    //% material.defl=3 height.defl=2
    export function setTilemapWalls(material: number, height: number) {
        tmWallMaterial = Math.max(0, Math.floor(material))
        tmWallHeight = clamp(Math.floor(height), 0, 64)
    }

    /** Floor block under tiles that have no flat block of their own (material 0 = no floor). */
    //% block="tilemap floor material $material"
    //% material.shadow=arcade3d_material
    //% blockId=arcade3d_tile_floor group="Tilemap" weight=89
    export function setTilemapFloor(material: number) {
        tmFloor = Math.max(0, Math.floor(material))
    }

    /** Colour used to shade tile-art blocks on faces turned away from the sun. */
    //% block="tile art shadow colour $color"
    //% blockId=arcade3d_tile_shadow group="Tilemap" weight=88
    //% color.defl=15
    export function setTileArtShadow(color: number) {
        lightVersion++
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

/**
 * 3DArcade easy - the simple part of the extension
 *
 *   Arcade3D.startGame(9)                                  a blue sky
 *   Arcade3D.buildLevel(img`...`, 2)                       walls from a picture
 *   Arcade3D.controlPlayer(4)                              the buttons walk
 *   or Arcade3D.buildTilemapLevel(tilemap`level1`, 2)      walls from a tilemap
 *   let z = Arcade3D.createEnemy(Enemy3D.Zombie, SpriteKind.Enemy, 5, 0, 5)
 *   z.chasePlayer(2)
 *
 * Places: x goes right, y goes up, z goes forward. One block is 1 big.
 * Directions are in degrees: 0 = forward (z), 90 = right (x).
 */

enum Block3D {
    //% block="grass"
    Grass = 1,
    //% block="dirt"
    Dirt = 2,
    //% block="stone"
    Stone = 3,
    //% block="sand"
    Sand = 4,
    //% block="wood"
    Wood = 5,
    //% block="leaves"
    Leaves = 6,
    //% block="water"
    Water = 7,
    //% block="brick"
    Brick = 8,
    //% block="glass"
    Glass = 9,
    //% block="snow"
    Snow = 10,
    //% block="metal"
    Metal = 11,
    //% block="air (nothing)"
    Air = 0
}

enum Enemy3D {
    //% block="zombie"
    Zombie,
    //% block="slime"
    Slime,
    //% block="spider"
    Spider,
    //% block="ghost"
    Ghost,
    //% block="robot"
    Robot,
    //% block="giant"
    Giant
}

enum Axis3D {
    //% block="x"
    X,
    //% block="y (height)"
    Y,
    //% block="z"
    Z
}

enum Move3D {
    //% block="nothing"
    None,
    //% block="swings like a left leg"
    Left,
    //% block="swings like a right leg"
    Right
}

namespace Arcade3D {
    // ==================================================
    // COLORS
    // ==================================================

    // What each of the 15 colors looks like in the shadow
    const SHADOW = [0, 13, 14, 10, 14, 4, 8, 6, 12, 8, 12, 12, 15, 11, 12, 15]
    // Colors from a picture become materials 101 to 115
    const COLOR_MATERIAL = 100

    function niceColors() {
        setMaterialShades(GRASS, [7, 7, 6, 6])
        setMaterialShades(DIRT, [14, 14, 12, 15])
        setMaterialShades(STONE, [13, 13, 11, 12])
        setMaterialShades(SAND, [5, 13, 4, 14])
        setMaterialShades(WOOD, [4, 4, 14, 15])
        setMaterialShades(LEAVES, [7, 6, 6, 12])
        setMaterialShades(WATER, [8, 8, 12, 12])
        setMaterialShades(BRICK, [2, 2, 14, 15])
        setMaterialShades(GLASS, [1, 9, 9, 6])
        setMaterialShades(SNOW, [1, 1, 13, 9])
        setMaterialShades(METAL, [11, 11, 12, 15])
        setPicture(GRASS, pattern(7, 6, 5))
        setPicture(DIRT, pattern(14, 12, 14))
        setPicture(SAND, pattern(5, 4, 13))
        setPicture(LEAVES, pattern(6, 7, 12))
        setPicture(WATER, pattern(8, 9, 6))
        setPicture(GLASS, frame(9, 1))
        setPicture(METAL, frame(11, 13))
        setPicture(SNOW, pattern(1, 13, 1))
        setPicture(STONE, rows(13, 11, 8))
        setPicture(BRICK, rows(2, 14, 4))
        setPicture(WOOD, rows(4, 14, 16))
        for (let c = 1; c < 16; c++) setMaterialShades(COLOR_MATERIAL + c, [c, c, SHADOW[c], SHADOW[SHADOW[c]]])
    }

    const blockPictures: Image[] = [null, null, null, null, null, null, null, null, null, null, null, null]

    // Gives a material a picture, and makes the dark one for the shadow
    function setPicture(material: number, picture: Image) {
        const dark = picture.clone()
        for (let x = 0; x < dark.width; x++) {
            for (let y = 0; y < dark.height; y++) dark.setPixel(x, y, SHADOW[picture.getPixel(x, y)])
        }
        setPictures(material, picture, dark)
        if (material < 12) blockPictures[material] = picture
    }

    // Every block has an edge
    function frame(color: number, edge: number): Image {
        const p = image.create(16, 16)
        p.fill(color)
        p.drawRect(0, 0, 16, 16, edge)
        p.drawLine(3, 6, 6, 3, edge)
        return p
    }

    // Little dots, always at the same places
    function pattern(color: number, dots: number, few: number): Image {
        const p = image.create(16, 16)
        p.fill(color)
        for (let i = 0; i < 14; i++) p.setPixel((i * 7 + i * i * 3) & 15, (i * 5 + i * i * 2 + 3) & 15, i < 10 ? dots : few)
        return p
    }

    // Rows of bricks or planks
    function rows(color: number, line: number, long: number): Image {
        const p = image.create(16, 16)
        p.fill(color)
        const high = long == 8 ? 8 : 4
        for (let y = 0; y < 16; y += high) {
            p.fillRect(0, y, 16, 1, line)
            const shift = (y / high) % 2 == 0 ? 0 : long >> 1
            for (let x = shift; x < 16; x += long) p.fillRect(x, y, 1, high, line)
        }
        return p
    }

    /** Pick a kind of block from a menu. */
    //% block="$kind" blockId=arcade3d_material
    //% group="World" weight=10
    export function material(kind: Block3D): number {
        return kind
    }

    /** A block in one of the 15 colors. */
    //% block="block in color $color" blockId=arcade3d_color_material
    //% color.shadow=colorindexpicker
    //% group="World" weight=9
    export function colorBlock(color: number): number {
        return COLOR_MATERIAL + Math.max(1, Math.min(15, Math.floor(color)))
    }

    // ==================================================
    // START
    // ==================================================

    let started = false

    /** Starts 3D with a sky, nice colors and light. Use this first! */
    //% block="start 3D game with sky $sky" blockId=arcade3d_easy_start
    //% sky.shadow=colorindexpicker sky.defl=9
    //% group="Easy start" weight=100
    export function startGame(sky: number) {
        createWorld()
        niceColors()
        scene.setBackgroundColor(sky)
        setAmbientLight(0.4)
        setDirectionalLightStrength(0.65)
        setSunDirection(-0.4, 0.85, -0.5)
        setFrameTime(0)
        setExactShadows(true)
        clearThings()
        if (!started) {
            started = true
            onPaint(paintThings)
            game.onUpdate(updateEasy)
        }
        start()
    }

    /** Takes all enemies, things and shots away. */
    //% block="remove all 3D things" blockId=arcade3d_clear_things
    //% group="Enemies and things" weight=50
    export function clearThings() {
        things = []
        shots = []
        bits = []
        redraw()
    }

    let stopped = false

    /** Nothing moves any more, until you switch it off again. */
    //% block="freeze 3D game $on" blockId=arcade3d_easy_freeze
    //% on.shadow=toggleOnOff on.defl=true
    //% group="Easy start" weight=50
    export function freezeGame(on: boolean) {
        stopped = on
    }

    let spotColors: number[] = []
    let spotX: number[] = []
    let spotZ: number[] = []

    /**
     * Every pixel is one block. Empty pixels are floor, and colors are walls in
     * that color. Red (2), pink (3) and yellow (5) are no walls: they mark spots,
     * for example for enemies, the player and coins. The top of the picture is
     * far away.
     */
    //% block="build level from picture $picture walls $height high on $floor"
    //% blockId=arcade3d_easy_level
    //% picture.shadow=screen_image_picker height.defl=2
    //% floor.shadow=arcade3d_material
    //% group="Easy start" weight=95
    export function buildLevel(picture: Image, height: number, floor?: number) {
        if (floor == undefined) floor = GRASS
        spotColors = []
        spotX = []
        spotZ = []
        for (let x = 0; x < picture.width; x++) {
            for (let y = 0; y < picture.height; y++) {
                const color = picture.getPixel(x, y)
                const z = picture.height - 1 - y
                if (floor > 0) setBlock(x, -1, z, floor)
                if (color == 2 || color == 3 || color == 5) {
                    spotColors.push(color)
                    spotX.push(x + 0.5)
                    spotZ.push(z + 0.5)
                } else if (color > 0) {
                    for (let h = 0; h < height; h++) setBlock(x, h, z, COLOR_MATERIAL + color)
                }
            }
        }
    }

    // Picture of a tile -> its material
    let tilePictures: Image[] = []
    let tileMaterials: number[] = []

    function tileMaterial(picture: Image): number {
        for (let i = 0; i < tilePictures.length; i++) if (tilePictures[i] == picture || tilePictures[i].equals(picture)) return tileMaterials[i]
        const id = 1000 + tilePictures.length
        // see-through pixels show the main color of the picture
        const count: number[] = []
        for (let c = 0; c < 16; c++) count.push(0)
        for (let x = 0; x < picture.width; x++) for (let y = 0; y < picture.height; y++) count[picture.getPixel(x, y)]++
        let main = 1
        for (let c = 2; c < 16; c++) if (count[c] > count[main]) main = c
        setMaterialShades(id, [main, main, SHADOW[main], SHADOW[SHADOW[main]]])
        setPicture(id, picture)
        tilePictures.push(picture)
        tileMaterials.push(id)
        return id
    }

    /** The picture of a tile material. */
    export function materialPicture(material: number): Image {
        if (material < 12) return blockPictures[material]
        const i = tileMaterials.indexOf(material)
        return i < 0 ? null : tilePictures[i]
    }

    /** The color of a color in the shadow. */
    export function darker(color: number): number {
        return SHADOW[color]
    }

    /** How big the tilemap level is: [x, z] (or null). */
    export function levelSize(): number[] {
        return map ? [map.width, map.height] : null
    }

    /** Materials of all tiles that are in the level (for the builder). */
    export function levelMaterials(): number[] {
        return tileMaterials
    }

    let map: tiles.TileMapData = null
    let mapFloor = 0

    /**
     * Turns a whole tilemap into 3D. Draw it in the tilemap editor: tiles with
     * a wall become high blocks, the others are the floor. They all keep their
     * own picture. Use it again with another floor height to stack levels.
     */
    //% block="build 3D level from $tilemap walls $height high || floor at y $y"
    //% blockId=arcade3d_easy_tilemap
    //% tilemap.shadow=tiles_tilemap_editor
    //% height.defl=2 y.defl=0
    //% group="Easy start" weight=96
    export function buildTilemapLevel(tilemap: tiles.TileMapData, height: number, y?: number) {
        map = tilemap
        mapFloor = y || 0
        if (playerX == 0 && playerZ == 0) placePlayer(tilemap.width / 2, mapFloor + height + 1, tilemap.height / 2)
        const known: number[] = []
        for (let col = 0; col < tilemap.width; col++) {
            for (let row = 0; row < tilemap.height; row++) {
                const index = tilemap.getTile(col, row)
                if (index == 0 && !tilemap.isWall(col, row)) continue       // empty tile: a hole
                while (known.length <= index) known.push(-1)
                if (known[index] < 0) known[index] = index == 0 ? STONE : tileMaterial(tilemap.getTileImage(index))
                const z = tilemap.height - 1 - row
                setBlock(col, mapFloor - 1, z, known[index])
                if (tilemap.isWall(col, row)) for (let h = 0; h < height; h++) setBlock(col, mapFloor + h, z, known[index])
            }
        }
    }

    /** Runs once for every tile like this one: put enemies or coins there. */
    //% block="for every $tile tile in the 3D level at $x $y $z"
    //% blockId=arcade3d_easy_tiles
    //% tile.shadow=tileset_tile_picker tile.decompileIndirectFixedInstances=true
    //% draggableParameters="reporter" handlerStatement=1
    //% group="Easy start" weight=91
    export function forEachTile(tile: Image, handler: (x: number, y: number, z: number) => void) {
        if (!map) return
        for (let col = 0; col < map.width; col++) {
            for (let row = 0; row < map.height; row++) {
                const picture = map.getTileImage(map.getTile(col, row))
                if (picture == tile || (picture && picture.equals(tile))) handler(col + 0.5, mapFloor, map.height - 0.5 - row)
            }
        }
    }

    /** Runs once for every red, pink or yellow pixel of the level picture. */
    //% block="for every $color spot in the level at $x $z"
    //% blockId=arcade3d_easy_spots
    //% color.shadow=colorindexpicker color.defl=2
    //% draggableParameters="reporter" handlerStatement=1
    //% group="Easy start" weight=90
    export function forEachSpot(color: number, handler: (x: number, z: number) => void) {
        for (let i = 0; i < spotColors.length; i++) if (spotColors[i] == color) handler(spotX[i], spotZ[i])
    }

    // Is there a block inside this box? (x and z are the middle, y is the bottom)
    function touchesBlocks(x: number, y: number, z: number, wide: number, high: number): boolean {
        for (let a = Math.floor(x - wide); a <= Math.floor(x + wide); a++) {
            for (let b = Math.floor(y + 0.001); b <= Math.floor(y + high); b++) {
                for (let c = Math.floor(z - wide); c <= Math.floor(z + wide); c++) {
                    if (getBlock(a, b, c) != AIR) return true
                }
            }
        }
        return false
    }

    // ==================================================
    // PLAYER
    // ==================================================

    const EYE = 1.4
    let playerX = 0
    let playerY = 0
    let playerZ = 0
    let playerFall = 0
    let homeX = 0, homeY = 0, homeZ = 0     // back here after a fall
    let playerAngle = 0         // degrees
    let playerTilt = 0
    let playerSpeed = 0
    let playerOnGround = false
    let stepUp = 0              // the eyes are still this much lower after a step
    let pushX = 0
    let pushZ = 0
    let stepTime = 0
    let crosshair: Sprite = null

    /** Puts the player somewhere. y is the height of the feet: 0 is on the floor. */
    //% block="put player at x $x y $y z $z" blockId=arcade3d_easy_place
    //% group="Player" weight=100
    export function placePlayer(x: number, y: number, z: number) {
        playerX = x
        playerY = y
        playerZ = z
        homeX = x
        homeY = y
        homeZ = z
        playerFall = 0
        moveEye()
    }

    /** Up and down walk, left and right turn. 0 switches it off. */
    //% block="buttons move player with speed $speed" blockId=arcade3d_easy_control
    //% speed.defl=4
    //% group="Player" weight=95
    export function controlPlayer(speed: number) {
        playerSpeed = speed
    }

    /** 0 is forward (z), 90 is right (x). */
    //% block="player looks to $degrees °" blockId=arcade3d_easy_look
    //% group="Player" weight=90
    export function setPlayerAngle(degrees: number) {
        playerAngle = degrees
        moveEye()
    }

    //% block="player direction (°)" blockId=arcade3d_easy_angle
    //% group="Player" weight=70
    export function getPlayerAngle(): number {
        return playerAngle
    }

    /** Looks up (more than 0) or down (less than 0). */
    //% block="player looks up by $degrees °" blockId=arcade3d_easy_tilt
    //% group="Player" weight=89
    export function setPlayerTilt(degrees: number) {
        playerTilt = degrees
        moveEye()
    }

    /** Only works when the player stands on something. */
    //% block="player jumps $height blocks high" blockId=arcade3d_easy_jump
    //% height.defl=1.3
    //% group="Player" weight=85
    export function playerJump(height: number) {
        if (!playerOnGround) return
        playerFall = Math.sqrt(2 * GRAVITY * Math.max(0, height))
        playerOnGround = false
    }

    //% block="player $axis" blockId=arcade3d_easy_position
    //% group="Player" weight=80
    export function playerPosition(axis: Axis3D): number {
        return axis == Axis3D.X ? playerX : axis == Axis3D.Y ? playerY : playerZ
    }

    /** A little cross in the middle of the screen. */
    //% block="show crosshair $on" blockId=arcade3d_easy_cross
    //% on.shadow=toggleOnOff on.defl=true
    //% group="Player" weight=75
    export function showCrosshair(on: boolean) {
        if (crosshair) crosshair.destroy()
        crosshair = null
        if (!on) return
        const picture = image.create(7, 7)
        picture.drawLine(3, 0, 3, 6, 1)
        picture.drawLine(0, 3, 6, 3, 1)
        picture.setPixel(3, 3, 0)
        crosshair = sprites.create(picture)
        crosshair.setFlag(SpriteFlag.Ghost, true)
        crosshair.setFlag(SpriteFlag.RelativeToCamera, true)
        crosshair.setPosition(80, 60)
        crosshair.z = 100
    }

    function moveEye() {
        const bob = Math.sin(stepTime * 9) * 0.05
        setCameraPosition(playerX, playerY + EYE + bob - stepUp, playerZ)
        setCameraRotation(playerAngle * Math.PI / 180, playerTilt * Math.PI / 180)
    }

    function movePlayer(dx: number, dz: number) {
        if (dx == 0 && dz == 0) return
        if (touchesBlocks(playerX + dx, playerY, playerZ + dz, 0.3, 1.6)) {
            // walk up one block, like on stairs
            if (!playerOnGround || touchesBlocks(playerX + dx, playerY + 1, playerZ + dz, 0.3, 1.6)
                || touchesBlocks(playerX, playerY + 1, playerZ, 0.3, 1.6)) return
            playerY += 1
            stepUp += 1
        }
        playerX += dx
        playerZ += dz
    }

    function updatePlayer(dt: number) {
        let walk = 0
        if (playerSpeed > 0) {
            if (controller.left.isPressed()) playerAngle -= 130 * dt
            if (controller.right.isPressed()) playerAngle += 130 * dt
            walk = (controller.up.isPressed() ? 1 : 0) - (controller.down.isPressed() ? 1 : 0)
        }
        if (walk != 0) stepTime += dt
        const a = playerAngle * Math.PI / 180
        const dx = (Math.sin(a) * walk * playerSpeed + pushX) * dt
        const dz = (Math.cos(a) * walk * playerSpeed + pushZ) * dt
        pushX *= Math.max(0, 1 - 6 * dt)
        pushZ *= Math.max(0, 1 - 6 * dt)
        // one direction after the other, so that you slide along walls
        movePlayer(dx, 0)
        movePlayer(0, dz)
        stepUp = Math.max(0, stepUp - 6 * dt)
        playerFall -= GRAVITY * dt
        const down = Math.max(-0.9, playerFall * dt)
        if (!touchesBlocks(playerX, playerY + down, playerZ, 0.3, 1.6)) {
            playerY += down
            playerOnGround = false
        } else {
            if (down < 0) {
                playerOnGround = true
                playerY = Math.floor(playerY + down) + 1
            }
            playerFall = 0
        }
        // fell out of the world
        if (playerY < -30) {
            placePlayer(homeX, homeY, homeZ)
        }
        moveEye()
    }

    // ==================================================
    // THINGS AND ENEMIES
    // ==================================================

    const GRAVITY = 18

    class Part {
        constructor(
            public color: number,
            public x: number, public y: number, public z: number,
            public w: number, public h: number, public d: number,
            public move: Move3D
        ) { }
    }

    enum Mind {
        Nothing,
        Chase,
        Wander,
        Flee
    }

    /** Something in the 3D world: an enemy, a coin, a friend... */
    //% blockNamespace=Arcade3D
    export class Thing3D {
        //% blockCombine block="x" callInDebugger
        //% group="Enemies and things"
        x: number
        //% blockCombine block="y" callInDebugger
        //% group="Enemies and things"
        y: number
        //% blockCombine block="z" callInDebugger
        //% group="Enemies and things"
        z: number
        /** Where it looks, in degrees. */
        //% blockCombine block="direction (°)" callInDebugger
        //% group="Enemies and things"
        angle: number
        //% blockCombine block="health" callInDebugger
        //% group="Enemies and things"
        health: number
        //% blockCombine block="size" callInDebugger
        //% group="Enemies and things"
        size: number
        kind: number
        maxHealth: number
        wide: number            // half of its width
        high: number
        flies: boolean
        hops: boolean
        spins: boolean
        picture: Image
        _parts: any[]
        _mind: number
        _speed: number
        _walk: number           // for the legs
        _fall: number
        _ground: boolean
        _flash: number
        _touchAt: number
        _turnAt: number
        _pushX: number
        _pushZ: number
        _gone: boolean
        _edges: number[]

        constructor(kind: number, x: number, y: number, z: number) {
            this.kind = kind
            this.x = x
            this.y = y
            this.z = z
            this.angle = 180
            this.health = 3
            this.maxHealth = 3
            this.size = 1
            this.wide = 0.35
            this.high = 1.6
            this.flies = false
            this.hops = false
            this.spins = false
            this.picture = null
            this._parts = []
            this._mind = Mind.Nothing
            this._speed = 0
            this._walk = 0
            this._fall = 0
            this._ground = false
            this._flash = 0
            this._touchAt = 0
            this._turnAt = 0
            this._pushX = 0
            this._pushZ = 0
            this._gone = false
            this._edges = null
        }

        /**
         * Adds a box, so you can build your own enemy. x is right, y is up and
         * z is the front of it. y is the bottom of the box: 0 is the floor.
         */
        //% block="$this(enemy) add box $color width $w height $h depth $d at x $x y $y z $z || that $move"
        //% blockId=arcade3d_thing_box
        //% color.shadow=colorindexpicker
        //% w.defl=0.5 h.defl=0.5 d.defl=0.5
        //% inlineInputMode=inline
        //% group="Build your own" weight=80
        addBox(color: number, w: number, h: number, d: number, x: number, y: number, z: number, move?: Move3D) {
            this._parts.push(new Part(color, x, y, z, w, h, d, move || Move3D.None))
        }

        //% block="$this(enemy) chases player with speed $speed" blockId=arcade3d_thing_chase
        //% speed.defl=2
        //% group="Enemies and things" weight=90
        chasePlayer(speed: number) {
            this._mind = Mind.Chase
            this._speed = speed
        }

        //% block="$this(enemy) runs away from player with speed $speed" blockId=arcade3d_thing_flee
        //% speed.defl=2
        //% group="Enemies and things" weight=88
        fleePlayer(speed: number) {
            this._mind = Mind.Flee
            this._speed = speed
        }

        //% block="$this(enemy) walks around with speed $speed" blockId=arcade3d_thing_wander
        //% speed.defl=1
        //% group="Enemies and things" weight=87
        wander(speed: number) {
            this._mind = Mind.Wander
            this._speed = speed
        }

        //% block="$this(enemy) stands still" blockId=arcade3d_thing_stop
        //% group="Enemies and things" weight=86
        stand() {
            this._mind = Mind.Nothing
            this._speed = 0
        }

        /** It flashes, and it is defeated when there is no health left. */
        //% block="$this(enemy) loses $amount health" blockId=arcade3d_thing_hurt
        //% amount.defl=1
        //% group="Enemies and things" weight=85
        hurt(amount: number) {
            if (this._gone) return
            this.health -= amount
            this._flash = game.runtime() + 120
            if (this.health > 0) return
            this.destroy()
            for (let i = 0; i < beatKinds.length; i++) if (beatKinds[i] == this.kind) beatHandlers[i](this)
        }

        /** Away from the player. */
        //% block="$this(enemy) is pushed back $force" blockId=arcade3d_thing_push
        //% force.defl=6
        //% group="Enemies and things" weight=84
        pushBack(force: number) {
            const dx = this.x - playerX
            const dz = this.z - playerZ
            const far = Math.max(0.1, Math.sqrt(dx * dx + dz * dz))
            this._pushX = dx / far * force
            this._pushZ = dz / far * force
        }

        /** Breaks into little pieces and is gone. */
        //% block="destroy $this(enemy)" blockId=arcade3d_thing_destroy
        //% group="Enemies and things" weight=83
        destroy() {
            if (this._gone) return
            this._gone = true
            let colors: number[] = []
            for (const p of this._parts) colors.push(p.color)
            if (this.picture) for (let i = 0; i < 20; i++) {
                const c = this.picture.getPixel(randint(0, this.picture.width - 1), randint(0, this.picture.height - 1))
                if (c) colors.push(c)
            }
            if (colors.length == 0) colors = [1]
            for (let i = 0; i < 12; i++) {
                addBit(this.x, this.y + Math.random() * this.high * this.size, this.z, colors[randint(0, colors.length - 1)], 3)
            }
            things.removeElement(this)
            redraw()
        }

        /** How far away it is from the player, in blocks. */
        //% block="distance of $this(enemy) to player" blockId=arcade3d_thing_far
        //% group="Enemies and things" weight=70
        distance(): number {
            const dx = this.x - playerX
            const dz = this.z - playerZ
            return Math.sqrt(dx * dx + dz * dz)
        }
    }

    let things: Thing3D[] = []

    /** A ready-made enemy. y is the height of its feet: 0 is on the floor. */
    //% block="new 3D enemy $enemy of kind $kind at x $x y $y z $z"
    //% blockId=arcade3d_enemy blockSetVariable=enemy
    //% kind.shadow=spritekind inlineInputMode=inline
    //% group="Enemies and things" weight=100
    export function createEnemy(enemy: Enemy3D, kind: number, x: number, y: number, z: number): Thing3D {
        const t = createThing(kind, x, y, z)
        const L = Move3D.Left
        const R = Move3D.Right
        if (enemy == Enemy3D.Zombie) {
            t.addBox(8, 0.2, 0.6, 0.22, -0.13, 0, 0, L)
            t.addBox(8, 0.2, 0.6, 0.22, 0.13, 0, 0, R)
            t.addBox(6, 0.5, 0.55, 0.28, 0, 0.6, 0)
            t.addBox(7, 0.16, 0.16, 0.6, -0.33, 0.95, 0.3)      // arms to the front
            t.addBox(7, 0.16, 0.16, 0.6, 0.33, 0.95, 0.3)
            t.addBox(7, 0.42, 0.42, 0.42, 0, 1.15, 0.02)
            t.addBox(2, 0.1, 0.08, 0.02, -0.1, 1.36, 0.24)      // eyes
            t.addBox(2, 0.1, 0.08, 0.02, 0.1, 1.36, 0.24)
            t.addBox(15, 0.2, 0.07, 0.02, 0, 1.22, 0.24)
        } else if (enemy == Enemy3D.Slime) {
            t.addBox(7, 0.9, 0.7, 0.9, 0, 0, 0)
            t.addBox(15, 0.14, 0.2, 0.02, -0.2, 0.36, 0.46)
            t.addBox(15, 0.14, 0.2, 0.02, 0.2, 0.36, 0.46)
            t.addBox(6, 0.3, 0.08, 0.02, 0, 0.18, 0.46)
            t.hops = true
            t.high = 0.7
            t.wide = 0.42
            t.health = 2
        } else if (enemy == Enemy3D.Spider) {
            t.addBox(12, 0.6, 0.4, 0.7, 0, 0.3, -0.35)
            t.addBox(15, 0.4, 0.32, 0.4, 0, 0.3, 0.2)
            for (let i = 0; i < 4; i++) {
                const z2 = -0.35 + i * 0.22
                t.addBox(15, 0.55, 0.08, 0.08, -0.5, 0.45, z2, i % 2 == 0 ? L : R)
                t.addBox(15, 0.55, 0.08, 0.08, 0.5, 0.45, z2, i % 2 == 0 ? R : L)
                t.addBox(12, 0.08, 0.5, 0.08, -0.78, 0, z2, i % 2 == 0 ? L : R)
                t.addBox(12, 0.08, 0.5, 0.08, 0.78, 0, z2, i % 2 == 0 ? R : L)
            }
            t.addBox(2, 0.1, 0.1, 0.02, -0.1, 0.45, 0.41)
            t.addBox(2, 0.1, 0.1, 0.02, 0.1, 0.45, 0.41)
            t.high = 0.8
            t.wide = 0.45
            t.health = 2
        } else if (enemy == Enemy3D.Ghost) {
            t.addBox(1, 0.6, 0.8, 0.45, 0, 0.35, 0)
            t.addBox(1, 0.16, 0.25, 0.4, -0.22, 0.12, 0, L)
            t.addBox(1, 0.16, 0.25, 0.4, 0, 0.12, 0, R)
            t.addBox(1, 0.16, 0.25, 0.4, 0.22, 0.12, 0, L)
            t.addBox(15, 0.13, 0.2, 0.02, -0.14, 0.75, 0.23)
            t.addBox(15, 0.13, 0.2, 0.02, 0.14, 0.75, 0.23)
            t.addBox(15, 0.14, 0.14, 0.02, 0, 0.52, 0.23)
            t.flies = true
            t.high = 1.2
            t.health = 2
        } else if (enemy == Enemy3D.Robot) {
            t.addBox(12, 0.2, 0.5, 0.25, -0.18, 0, 0, L)
            t.addBox(12, 0.2, 0.5, 0.25, 0.18, 0, 0, R)
            t.addBox(13, 0.7, 0.65, 0.45, 0, 0.5, 0)
            t.addBox(5, 0.3, 0.25, 0.02, 0, 0.7, 0.23)
            t.addBox(11, 0.18, 0.6, 0.2, -0.46, 0.5, 0, R)
            t.addBox(11, 0.18, 0.6, 0.2, 0.46, 0.5, 0, L)
            t.addBox(13, 0.45, 0.35, 0.4, 0, 1.2, 0)
            t.addBox(2, 0.34, 0.1, 0.02, 0, 1.34, 0.21)
            t.addBox(4, 0.06, 0.2, 0.06, 0, 1.55, 0)
            t.high = 1.7
            t.wide = 0.4
            t.health = 5
        } else {
            t.addBox(12, 0.36, 0.7, 0.4, -0.28, 0, 0, L)
            t.addBox(12, 0.36, 0.7, 0.4, 0.28, 0, 0, R)
            t.addBox(11, 1.1, 0.9, 0.6, 0, 0.7, 0)
            t.addBox(4, 0.4, 0.4, 0.02, 0, 0.95, 0.31)
            t.addBox(11, 0.34, 1.1, 0.4, -0.75, 0.45, 0, R)
            t.addBox(11, 0.34, 1.1, 0.4, 0.75, 0.45, 0, L)
            t.addBox(13, 0.6, 0.5, 0.5, 0, 1.6, 0.05)
            t.addBox(4, 0.14, 0.1, 0.02, -0.14, 1.85, 0.31)
            t.addBox(4, 0.14, 0.1, 0.02, 0.14, 1.85, 0.31)
            t.size = 1.5
            t.high = 2.1
            t.wide = 0.6
            t.health = 12
        }
        t.maxHealth = t.health
        return t
    }

    /**
     * Makes a thick 3D thing out of any picture: every pixel becomes a little
     * block. Good for coins, hearts, keys, swords and your own enemies.
     */
    //% block="new 3D thing from picture $picture of kind $kind at x $x y $y z $z"
    //% blockId=arcade3d_picture_thing blockSetVariable=thing
    //% picture.shadow=screen_image_picker kind.shadow=spritekind inlineInputMode=inline
    //% group="Enemies and things" weight=98
    export function createPictureThing(picture: Image, kind: number, x: number, y: number, z: number): Thing3D {
        const t = createThing(kind, x, y, z)
        t.picture = picture
        t.high = 1
        t.wide = 0.4
        return t
    }

    /** Nothing to see yet: put boxes into it. */
    //% block="new empty 3D thing of kind $kind at x $x y $y z $z"
    //% blockId=arcade3d_empty_thing blockSetVariable=enemy
    //% kind.shadow=spritekind inlineInputMode=inline
    //% group="Build your own" weight=90
    export function createThing(kind: number, x: number, y: number, z: number): Thing3D {
        const t = new Thing3D(kind, x, y, z)
        things.push(t)
        return t
    }

    //% block="number of 3D $kind" blockId=arcade3d_count_kind
    //% kind.shadow=spritekind
    //% group="Enemies and things" weight=60
    export function countKind(kind: number): number {
        let count = 0
        for (const t of things) if (t.kind == kind) count++
        return count
    }

    //% block="list of 3D $kind" blockId=arcade3d_list_kind
    //% kind.shadow=spritekind
    //% group="Enemies and things" weight=59
    export function thingsOfKind(kind: number): Thing3D[] {
        return things.filter(t => t.kind == kind)
    }

    // ==================================================
    // EVENTS
    // ==================================================

    let touchKinds: number[] = []
    let touchHandlers: ((thing: Thing3D) => void)[] = []
    let shotKinds: number[] = []
    let shotHandlers: ((thing: Thing3D) => void)[] = []
    let beatKinds: number[] = []
    let beatHandlers: ((thing: Thing3D) => void)[] = []

    /** At most 2 times in a second for the same thing. */
    //% block="when player touches 3D $kind as $thing" blockId=arcade3d_on_touch
    //% kind.shadow=spritekind draggableParameters="reporter"
    //% group="Events" weight=100
    export function onTouch(kind: number, handler: (thing: Thing3D) => void) {
        touchKinds.push(kind)
        touchHandlers.push(handler)
    }

    //% block="when a shot hits 3D $kind as $thing" blockId=arcade3d_on_shot
    //% kind.shadow=spritekind draggableParameters="reporter"
    //% group="Events" weight=95
    export function onShotHit(kind: number, handler: (thing: Thing3D) => void) {
        shotKinds.push(kind)
        shotHandlers.push(handler)
    }

    //% block="when 3D $kind is defeated as $thing" blockId=arcade3d_on_beat
    //% kind.shadow=spritekind draggableParameters="reporter"
    //% group="Events" weight=90
    export function onDefeated(kind: number, handler: (thing: Thing3D) => void) {
        beatKinds.push(kind)
        beatHandlers.push(handler)
    }

    // ==================================================
    // SHOTS AND LITTLE PIECES
    // ==================================================

    class Bit {
        vx: number
        vy: number
        vz: number
        until: number
        power: number
        constructor(public x: number, public y: number, public z: number, public color: number, public size: number) {
            this.vx = 0
            this.vy = 0
            this.vz = 0
            this.until = 0
            this.power = 0
        }
    }
    let shots: Bit[] = []
    let bits: Bit[] = []

    function addBit(x: number, y: number, z: number, color: number, speed: number) {
        const b = new Bit(x, y, z, color, 0.07)
        b.vx = (Math.random() - 0.5) * speed * 2
        b.vz = (Math.random() - 0.5) * speed * 2
        b.vy = Math.random() * speed * 1.5
        b.until = game.runtime() + randint(350, 800)
        bits.push(b)
    }

    /** Flies to where the player looks. Enemies that it hits lose health. */
    //% block="player shoots $color with speed $speed || that takes $power health" blockId=arcade3d_shoot
    //% color.shadow=colorindexpicker color.defl=5 speed.defl=16 power.defl=1
    //% group="Player" weight=84
    export function shoot(color: number, speed: number, power?: number) {
        const a = playerAngle * Math.PI / 180
        const tilt = playerTilt * Math.PI / 180
        const b = new Bit(playerX + Math.sin(a) * 0.4, playerY + EYE - 0.15, playerZ + Math.cos(a) * 0.4, color, 0.09)
        b.vx = Math.sin(a) * Math.cos(tilt) * speed
        b.vy = Math.sin(tilt) * speed
        b.vz = Math.cos(a) * Math.cos(tilt) * speed
        b.until = game.runtime() + 2500
        b.power = power == undefined ? 1 : power
        shots.push(b)
    }

    function updateShots(dt: number) {
        const now = game.runtime()
        for (const b of shots) {
            // little steps, so that nothing is skipped
            for (let i = 0; i < 4 && b.until > now; i++) {
                b.x += b.vx * dt / 4
                b.y += b.vy * dt / 4
                b.z += b.vz * dt / 4
                if (getBlock(b.x, b.y, b.z) != AIR) {
                    b.until = 0
                    for (let k = 0; k < 3; k++) addBit(b.x - b.vx * dt / 4, b.y, b.z - b.vz * dt / 4, b.color, 1.5)
                    break
                }
                for (const t of things.slice()) {
                    const dx = t.x - b.x
                    const dz = t.z - b.z
                    const wide = t.wide * t.size + 0.12
                    // (a bit higher than it looks, so that you can hit small ones)
                    if (dx * dx + dz * dz > wide * wide || b.y < t.y - 0.1 || b.y > t.y + Math.max(1.4, t.high * t.size) + 0.1) continue
                    let wanted = false
                    for (let k = 0; k < shotKinds.length; k++) if (shotKinds[k] == t.kind) wanted = true
                    if (!wanted && t._parts.length == 0) continue      // coins do not stop shots
                    b.until = 0
                    for (let k = 0; k < 4; k++) addBit(b.x, b.y, b.z, b.color, 2)
                    for (let k = 0; k < shotKinds.length; k++) if (shotKinds[k] == t.kind) shotHandlers[k](t)
                    t.hurt(b.power)
                    break
                }
            }
        }
        shots = shots.filter(b => b.until > now)
        for (const b of bits) {
            b.vy -= 9 * dt
            b.x += b.vx * dt
            b.y += b.vy * dt
            b.z += b.vz * dt
            if (b.vy < 0 && getBlock(b.x, b.y - 0.05, b.z) != AIR) {
                b.vy = -b.vy * 0.4
                b.vx *= 0.6
                b.vz *= 0.6
            }
        }
        bits = bits.filter(b => b.until > now)
    }

    // ==================================================
    // UPDATE
    // ==================================================

    function updateThing(t: Thing3D, dt: number) {
        const now = game.runtime()
        const dx = playerX - t.x
        const dz = playerZ - t.z
        const far = Math.sqrt(dx * dx + dz * dz)
        let speed = 0
        if (t._mind == Mind.Chase || t._mind == Mind.Flee) {
            let goal = Math.atan2(dx, dz) * 180 / Math.PI
            if (t._mind == Mind.Flee) goal += 180
            turnTo(t, now < t._turnAt ? t.angle : goal, 240 * dt)
            if (t._mind == Mind.Flee || far > t.wide * t.size + 0.35) speed = t._speed
        } else if (t._mind == Mind.Wander) {
            if (now > t._turnAt) {
                t._turnAt = now + randint(800, 2500)
                t.angle += randint(-90, 90)
            }
            speed = t._speed
        }
        if (t.spins || (t.picture && t._mind == Mind.Nothing)) t.angle += 120 * dt
        const a = t.angle * Math.PI / 180
        if (speed > 0) t._walk += dt * (2 + speed)
        // slimes only move while they are in the air
        const moving = t.hops ? (t._ground ? 0 : 1.6) : 1
        const mx = (Math.sin(a) * speed * moving + t._pushX) * dt
        const mz = (Math.cos(a) * speed * moving + t._pushZ) * dt
        t._pushX *= Math.max(0, 1 - 6 * dt)
        t._pushZ *= Math.max(0, 1 - 6 * dt)
        const wide = Math.min(0.45, t.wide * t.size)
        const high = Math.min(1.8, t.high * t.size)
        if (t.flies) {
            // ghosts go through walls
            t.x += mx
            t.z += mz
            return
        }
        let stuck = false
        if (!touchesBlocks(t.x + mx, t.y, t.z, wide, high)) t.x += mx
        else stuck = true
        if (!touchesBlocks(t.x, t.y, t.z + mz, wide, high)) t.z += mz
        else stuck = true
        if (stuck && speed > 0) {
            if (t._ground && !touchesBlocks(t.x + Math.sin(a) * 0.5, t.y + 1, t.z + Math.cos(a) * 0.5, wide * 0.5, high)) {
                t._fall = 6.5       // jump over it
            } else if (now > t._turnAt) {
                // walk around the corner for a moment
                t._turnAt = now + randint(300, 800)
                t.angle += Math.random() < 0.5 ? 70 : -70
            }
        }
        if (t.hops && t._ground && speed > 0 && Math.random() < dt * 3) t._fall = 5.5
        t._fall -= GRAVITY * dt
        const down = Math.max(-0.9, t._fall * dt)
        if (!touchesBlocks(t.x, t.y + down, t.z, wide, high)) {
            t.y += down
            t._ground = false
        } else {
            if (down < 0) {
                t._ground = true
                t.y = Math.floor(t.y + down) + 1
            }
            t._fall = 0
        }
        if (t.y < -30) t.destroy()
    }

    function turnTo(t: Thing3D, goal: number, most: number) {
        let turn = (goal - t.angle) % 360
        if (turn > 180) turn -= 360
        if (turn < -180) turn += 360
        t.angle += Math.max(-most, Math.min(most, turn))
    }

    function updateEasy() {
        if (!isRunning() || stopped) return
        const dt = Math.min(0.05, game.eventContext().deltaTime)
        updatePlayer(dt)
        const now = game.runtime()
        for (const t of things.slice()) {
            updateThing(t, dt)
            if (t._gone || now < t._touchAt) continue
            const reach = t.wide * t.size + 0.45
            if (t.distance() > reach || t.y > playerY + 1.7 || t.y + t.high * t.size < playerY) continue
            for (let i = 0; i < touchKinds.length; i++) {
                if (touchKinds[i] != t.kind) continue
                t._touchAt = now + 500
                touchHandlers[i](t)
            }
        }
        // enemies do not stand inside each other
        for (let i = 0; i < things.length; i++) {
            for (let k = i + 1; k < things.length; k++) {
                const a = things[i]
                const b = things[k]
                if (a._mind == Mind.Nothing || b._mind == Mind.Nothing) continue
                const dx = b.x - a.x
                const dz = b.z - a.z
                const room = (a.wide * a.size + b.wide * b.size) * 0.9
                const d = Math.sqrt(dx * dx + dz * dz)
                if (d >= room || d < 0.001) continue
                const push = (room - d) * 3
                a._pushX -= dx / d * push
                a._pushZ -= dz / d * push
                b._pushX += dx / d * push
                b._pushZ += dz / d * push
            }
        }
        updateShots(dt)
        redraw()
    }

    /** Pushes the player away from something, for example when it hurts. */
    //% block="push player away from $thing with force $force" blockId=arcade3d_push_player
    //% thing.defl=enemy thing.shadow=variables_get force.defl=6
    //% group="Player" weight=74
    export function pushPlayer(thing: Thing3D, force: number) {
        const dx = playerX - thing.x
        const dz = playerZ - thing.z
        const far = Math.max(0.1, Math.sqrt(dx * dx + dz * dz))
        pushX = dx / far * force
        pushZ = dz / far * force
    }

    // ==================================================
    // DRAWING
    // ==================================================

    // The corners of a box, for its 6 sides: right, left, top, bottom, front, back
    const SIDES = [
        [1, 3, 7, 5], [0, 4, 6, 2], [2, 6, 7, 3], [0, 1, 5, 4], [4, 5, 7, 6], [0, 2, 3, 1]
    ]

    function paintThings() {
        const now = game.runtime()
        const eye = getCameraYaw()
        const cos = Math.cos(eye)
        const sin = Math.sin(eye)
        for (const t of things) {
            // behind the player?
            const dx = t.x - getCameraX()
            const dz = t.z - getCameraZ()
            const deep = dx * sin + dz * cos
            if (deep < -1.5 * t.size || Math.abs(dx * cos - dz * sin) > deep * 1.1 + 3 * t.size) continue
            if (t.picture) paintThickPicture(t, now < t._flash)
            else paintParts(t, now < t._flash)
            if (t.health < t.maxHealth) paintBar(t, cos, sin)
        }
        for (const b of shots) paintCube(b)
        for (const b of bits) paintCube(b)
    }

    function shade(color: number, light: number): number {
        return light > 0.55 ? color : light > 0.15 ? SHADOW[color] : SHADOW[SHADOW[color]]
    }

    function paintParts(t: Thing3D, flash: boolean) {
        const a = t.angle * Math.PI / 180
        const cos = Math.cos(a)
        const sin = Math.sin(a)
        const swing = Math.sin(t._walk * 4) * (t._speed > 0 ? 0.55 : 0)
        const eyeX = getCameraX()
        const eyeY = getCameraY()
        const eyeZ = getCameraZ()
        let up = 0
        let wide = t.size
        let high = t.size
        if (t.flies) up = 0.25 + Math.sin(game.runtime() / 300) * 0.12
        if (t.hops) {
            // flat on the floor, long in the air
            const stretch = t._ground ? 0.12 * Math.sin(game.runtime() / 150) - 0.05 : 0.2
            high *= 1 + stretch
            wide *= 1 - stretch * 0.5
        }
        const c: number[] = []
        for (const part of t._parts) {
            const p = part as Part
            const turn = p.move == Move3D.Left ? swing : p.move == Move3D.Right ? -swing : 0
            const tc = Math.cos(turn)
            const ts = Math.sin(turn)
            // 8 corners: bit 1 = right, bit 2 = top, bit 4 = front
            for (let i = 0; i < 8; i++) {
                let x = p.x + ((i & 1) ? p.w / 2 : -p.w / 2)
                let y = (i & 2) ? p.h : 0
                let z = (i & 4) ? p.d / 2 : -p.d / 2
                // legs turn around their top
                if (turn != 0) {
                    const below = y - p.h
                    y = p.h + below * tc - z * ts
                    z = below * ts + z * tc
                }
                y = (y + p.y) * high + up
                z += p.z
                c[i * 3] = t.x + (x * cos + z * sin) * wide
                c[i * 3 + 1] = t.y + y
                c[i * 3 + 2] = t.z + (z * cos - x * sin) * wide
            }
            for (let s = 0; s < 6; s++) {
                const q = SIDES[s]
                const i0 = q[0] * 3
                const i1 = q[1] * 3
                const i2 = q[2] * 3
                const i3 = q[3] * 3
                // which way does this side look?
                const ax = c[i1] - c[i0]
                const ay = c[i1 + 1] - c[i0 + 1]
                const az = c[i1 + 2] - c[i0 + 2]
                const bx = c[i3] - c[i0]
                const by = c[i3 + 1] - c[i0 + 1]
                const bz = c[i3 + 2] - c[i0 + 2]
                const nx = ay * bz - az * by
                const ny = az * bx - ax * bz
                const nz = ax * by - ay * bx
                if (nx * (eyeX - c[i0]) + ny * (eyeY - c[i0 + 1]) + nz * (eyeZ - c[i0 + 2]) <= 0) continue
                const long = Math.max(0.00001, Math.sqrt(nx * nx + ny * ny + nz * nz))
                const light = 0.45 + (nx * -0.4 + ny * 0.85 + nz * -0.5) / long * 0.6
                paintFace([c[i0], c[i0 + 1], c[i0 + 2], c[i1], c[i1 + 1], c[i1 + 2], c[i2], c[i2 + 1], c[i2 + 2], c[i3], c[i3 + 1], c[i3 + 2]],
                    flash ? 1 : shade(p.color, light))
            }
        }
    }

    // A picture that is as thick as 2 of its pixels
    function paintThickPicture(t: Thing3D, flash: boolean) {
        const pic = t.picture
        const a = t.angle * Math.PI / 180
        const cos = Math.cos(a)
        const sin = Math.sin(a)
        const big = t.size / Math.max(pic.width, pic.height)
        const w = pic.width * big / 2
        const h = pic.height * big
        const thick = big
        const y = t.y + (t._mind == Mind.Nothing ? 0.2 + Math.sin(game.runtime() / 300) * 0.08 : 0)
        const eyeX = getCameraX() - t.x
        const eyeZ = getCameraZ() - t.z
        const front = eyeX * sin + eyeZ * cos       // more than 0: we see the front
        const right = eyeX * cos - eyeZ * sin
        // the front or the back
        const d = front > 0 ? thick : -thick
        const lx = t.x - cos * w + sin * d
        const lz = t.z + sin * w + cos * d
        const rx = t.x + cos * w + sin * d
        const rz = t.z - sin * w + cos * d
        if (Math.abs(front) > thick) paintPicture([lx, y + h, lz, rx, y + h, rz, rx, y, rz, lx, y, lz], flash ? whitePicture(pic) : pic)
        // the sides of the pixels: runs of the same color in one piece
        if (!t._edges) t._edges = findEdges(pic)
        const e = t._edges
        for (let i = 0; i < e.length; i += 5) {
            const side = e[i]       // 0 left, 1 right, 2 top, 3 bottom
            const color = flash ? 1 : SHADOW[e[i + 4]]
            if (side < 2) {
                const x = e[i + 1] * big - w
                if (side == 0 ? right >= x : right <= x) continue
                const top = y + h - e[i + 2] * big
                const low = y + h - e[i + 3] * big
                const x0 = t.x + cos * x + sin * thick
                const z0 = t.z - sin * x + cos * thick
                const x1 = t.x + cos * x - sin * thick
                const z1 = t.z - sin * x - cos * thick
                paintFace([x0, top, z0, x1, top, z1, x1, low, z1, x0, low, z0], color)
            } else {
                const ey = y + h - e[i + 1] * big
                if (side == 2 ? getCameraY() <= ey : getCameraY() >= ey) continue
                const x2 = e[i + 2] * big - w
                const x3 = e[i + 3] * big - w
                paintFace([
                    t.x + cos * x2 + sin * thick, ey, t.z - sin * x2 + cos * thick,
                    t.x + cos * x3 + sin * thick, ey, t.z - sin * x3 + cos * thick,
                    t.x + cos * x3 - sin * thick, ey, t.z - sin * x3 - cos * thick,
                    t.x + cos * x2 - sin * thick, ey, t.z - sin * x2 - cos * thick], side == 2 ? (flash ? 1 : e[i + 4]) : color)
            }
        }
    }

    // Where the picture ends: [side, place, from, to, color, ...]
    function findEdges(pic: Image): number[] {
        const out: number[] = []
        for (let side = 0; side < 4; side++) {
            const upright = side < 2
            const lines = upright ? pic.width : pic.height
            const long = upright ? pic.height : pic.width
            const step = side % 2 == 0 ? -1 : 1
            for (let n = 0; n < lines; n++) {
                let from = 0
                let color = 0
                for (let k = 0; k <= long; k++) {
                    let now = 0
                    if (k < long) {
                        const here = upright ? pic.getPixel(n, k) : pic.getPixel(k, n)
                        const next = upright ? pic.getPixel(n + step, k) : pic.getPixel(k, n + step)
                        if (here != 0 && next == 0) now = here
                    }
                    if (now == color) continue
                    if (color != 0) {
                        out.push(side)
                        out.push(step > 0 ? n + 1 : n)
                        out.push(from)
                        out.push(k)
                        out.push(color)
                    }
                    from = k
                    color = now
                }
            }
        }
        return out
    }

    let whiteOf: Image = null
    let white: Image = null
    function whitePicture(pic: Image): Image {
        if (whiteOf == pic) return white
        whiteOf = pic
        white = pic.clone()
        for (let c = 2; c < 16; c++) white.replace(c, 1)
        return white
    }

    // Shots and pieces: 3 sides are enough
    function paintCube(b: Bit) {
        const s = b.size
        const x = b.x + (getCameraX() > b.x ? s : -s)
        const y = b.y + (getCameraY() > b.y ? s : -s)
        const z = b.z + (getCameraZ() > b.z ? s : -s)
        paintFace([x, b.y - s, b.z - s, x, b.y + s, b.z - s, x, b.y + s, b.z + s, x, b.y - s, b.z + s], SHADOW[b.color])
        paintFace([b.x - s, y, b.z - s, b.x + s, y, b.z - s, b.x + s, y, b.z + s, b.x - s, y, b.z + s], b.color)
        paintFace([b.x - s, b.y - s, z, b.x + s, b.y - s, z, b.x + s, b.y + s, z, b.x - s, b.y + s, z], b.color)
    }

    // Always turned to the player
    function paintBar(t: Thing3D, cos: number, sin: number) {
        const y = t.y + t.high * t.size + (t.flies ? 0.45 : 0.2)
        const part = Math.max(0, t.health / t.maxHealth)
        const from = -0.45
        const middle = from + 0.9 * part
        const piece = (a: number, b: number, color: number) => {
            paintFace([t.x + cos * a, y + 0.1, t.z - sin * a, t.x + cos * b, y + 0.1, t.z - sin * b,
            t.x + cos * b, y, t.z - sin * b, t.x + cos * a, y, t.z - sin * a], color)
        }
        piece(from, middle, 7)
        piece(middle, 0.45, 2)
    }
}

/**
 * 3DArcade builder - build levels from big parts, with the mouse
 *
 *   Arcade3D.startGame(9)
 *   Arcade3D.openBuilder()
 *
 * Mouse: click a part to select it, drag it to move it. Drag next to the
 * parts (or hold the right button) to look around.
 * Keys: W A S D fly, Q and E down and up, 1-9 tools, P play.
 */

enum Part3D {
    //% block="block"
    Block,
    //% block="stairs"
    Stairs,
    //% block="ball"
    Ball,
    //% block="tower"
    Tower,
    //% block="house"
    House,
    //% block="tree"
    Tree,
    //% block="hole"
    Hole,
    //% block="player start"
    Player,
    //% block="zombie"
    Zombie,
    //% block="slime"
    Slime,
    //% block="spider"
    Spider,
    //% block="ghost"
    Ghost,
    //% block="robot"
    Robot,
    //% block="giant"
    Giant,
    //% block="coin"
    Coin
}

namespace Arcade3D {
    const COIN = img`
        . . 5 5 5 5 . .
        . 5 5 5 5 5 5 .
        5 5 4 5 5 4 5 5
        5 5 4 5 5 4 5 5
        5 5 5 5 5 5 5 5
        5 4 5 5 5 5 4 5
        . 5 4 4 4 4 5 .
        . . 5 5 5 5 . .
    `

    // ==================================================
    // PARTS
    // ==================================================

    class Part {
        constructor(
            public shape: number, public material: number,
            public x: number, public y: number, public z: number,
            public w: number, public h: number, public d: number,
            public turn: number
        ) { }

        // Enemies, coins and the player start are no blocks
        isSpot(): boolean {
            return this.shape >= Part3D.Player
        }

        copy(): Part {
            return new Part(this.shape, this.material, this.x, this.y, this.z, this.w, this.h, this.d, this.turn)
        }

        // What is in this cell? -1: not ours, 0: air, or a material
        at(x: number, y: number, z: number): number {
            let a = x - this.x, b = y - this.y, c = z - this.z
            if (a < 0 || b < 0 || c < 0 || a >= this.w || b >= this.h || c >= this.d) return -1
            if (this.shape == Part3D.Block) return this.material
            if (this.shape == Part3D.Hole) return 0
            if (this.isSpot()) return -1
            if (this.shape == Part3D.Stairs) {
                const long = (this.turn & 1) ? this.w : this.d
                let step = (this.turn & 1) ? a : c
                if (this.turn >= 2) step = long - 1 - step
                return b < Math.ceil((step + 1) * this.h / long) ? this.material : -1
            }
            // -1 to 1 from one side to the other
            const p = (a + 0.5) * 2 / this.w - 1
            const q = (b + 0.5) * 2 / this.h - 1
            const r = (c + 0.5) * 2 / this.d - 1
            if (this.shape == Part3D.Ball) return p * p + q * q + r * r <= 1.02 ? this.material : -1
            if (this.shape == Part3D.Tower) return p * p + r * r <= 1.02 ? this.material : -1
            if (this.shape == Part3D.Tree) {
                const trunk = a == (this.w >> 1) && c == (this.d >> 1) && b < this.h - 1
                if (trunk) return WOOD
                const crown = Math.max(1, Math.ceil(this.h * 0.6))
                const s = (b - (this.h - crown) + 0.5) * 2 / crown - 1
                return s > -1 && p * p + s * s + r * r <= 1.15 ? this.material : -1
            }
            // house: walls, a flat roof and a door
            if (b == this.h - 1) return this.material
            if (a > 0 && c > 0 && a < this.w - 1 && c < this.d - 1) return -1
            const side = (this.turn & 1) ? c - (this.d >> 1) : a - (this.w >> 1)
            const front = this.turn == 0 ? c == 0 : this.turn == 1 ? a == 0 : this.turn == 2 ? c == this.d - 1 : a == this.w - 1
            if (front && side == 0 && b < 2) return -1
            // windows
            const along = (a == 0 || a == this.w - 1) ? c : a
            const long = (a == 0 || a == this.w - 1) ? this.d : this.w
            if (b == 1 && !front && along > 0 && along < long - 1 && (along & 1) == 0 && this.h > 3) return GLASS
            return this.material
        }
    }

    let parts: Part[] = []

    // The world below the parts, so that it comes back when a part goes away
    class Under {
        cells: number[]
        constructor(public x: number, public y: number, public z: number) {
            this.cells = []
            for (let i = 0; i < 512; i++) this.cells.push(-1)
        }
    }
    let under: Under[] = []
    let lastUnder: Under = null

    function underAt(x: number, y: number, z: number): number {
        const a = x >> 3, b = y >> 3, c = z >> 3
        let u = lastUnder
        if (!u || u.x != a || u.y != b || u.z != c) {
            u = null
            for (const o of under) if (o.x == a && o.y == b && o.z == c) u = o
            if (!u) {
                u = new Under(a, b, c)
                under.push(u)
            }
            lastUnder = u
        }
        const i = (x & 7) + 8 * (y & 7) + 64 * (z & 7)
        // never seen before: no part was here, so it is the world itself
        if (u.cells[i] < 0) u.cells[i] = getBlock(x, y, z)
        return u.cells[i]
    }

    // Puts the right blocks where this part is or was
    function refresh(p: Part) {
        if (p.isSpot()) return
        const near: Part[] = []
        for (const o of parts) {
            if (!o.isSpot() && o.x < p.x + p.w && p.x < o.x + o.w && o.y < p.y + p.h && p.y < o.y + o.h
                && o.z < p.z + p.d && p.z < o.z + o.d) near.push(o)
        }
        for (let x = p.x; x < p.x + p.w; x++) {
            for (let y = p.y; y < p.y + p.h; y++) {
                for (let z = p.z; z < p.z + p.d; z++) {
                    let m = -1
                    const below = underAt(x, y, z)
                    for (let i = near.length - 1; i >= 0 && m < 0; i--) m = near[i].at(x, y, z)
                    setBlock(x, y, z, m < 0 ? below : m)
                }
            }
        }
    }

    function spotThing(p: Part, kind: number): Thing3D {
        const x = p.x + 0.5
        const z = p.z + 0.5
        let t: Thing3D = null
        if (p.shape == Part3D.Coin) t = createPictureThing(COIN, kind, x, p.y + 0.3, z)
        else if (p.shape == Part3D.Player) {
            t = createThing(kind, x, p.y, z)
            t.addBox(9, 0.6, 0.7, 0.35, 0, 0.6, 0)
            t.addBox(8, 0.5, 0.6, 0.3, 0, 0, 0)
            t.addBox(13, 0.42, 0.42, 0.42, 0, 1.3, 0)
            t.addBox(15, 0.08, 0.1, 0.02, -0.1, 1.5, 0.22)
            t.addBox(15, 0.08, 0.1, 0.02, 0.1, 1.5, 0.22)
        } else t = createEnemy(p.shape - Part3D.Zombie, kind, x, p.y, z)
        t.angle = p.turn * 90 + 180
        return t
    }

    /**
     * One big part instead of many little blocks. x, y and z are its lowest
     * corner. Turn: 0 to 3 quarter turns, for stairs and doors.
     */
    //% block="put $shape of $material width $w height $h depth $d at x $x y $y z $z || turned $turn"
    //% blockId=arcade3d_part
    //% material.shadow=arcade3d_material
    //% w.defl=4 h.defl=3 d.defl=4 turn.defl=0
    //% inlineInputMode=inline
    //% group="Builder" weight=80
    export function addPart(shape: Part3D, material: number, w: number, h: number, d: number, x: number, y: number, z: number, turn?: number) {
        const p = new Part(shape, material, Math.floor(x), Math.floor(y), Math.floor(z),
            Math.max(1, Math.floor(w)), Math.max(1, Math.floor(h)), Math.max(1, Math.floor(d)), (turn || 0) & 3)
        parts.push(p)
        refresh(p)
    }

    // ==================================================
    // SAVE
    // ==================================================

    /** The whole build as one text. Give it to "load build" later. */
    //% block="build as text" blockId=arcade3d_build_text
    //% group="Builder" weight=60
    export function buildText(): string {
        return parts.map(p => [p.shape, p.material, p.x, p.y, p.z, p.w, p.h, p.d, p.turn].join(",")).join(";")
    }

    /** Puts all parts of a saved text into the world. */
    //% block="load build $text" blockId=arcade3d_load_build
    //% group="Builder" weight=70
    export function loadBuild(text: string) {
        const old = parts
        parts = []
        for (const p of old) refresh(p)
        for (const one of text.split(";")) {
            const n = one.split(",").map(s => parseInt(s))
            if (n.length != 9 || n.some(v => isNaN(v))) continue
            const p = new Part(n[0], n[1], n[2], n[3], n[4], n[5], n[6], n[7], n[8])
            parts.push(p)
            refresh(p)
        }
    }

    // ==================================================
    // PLAY
    // ==================================================

    let playHandlers: (() => void)[] = []

    /** Runs when play is pressed in the builder. */
    //% block="when play starts in the builder" blockId=arcade3d_on_play
    //% group="Builder" weight=90
    export function onPlay(handler: () => void) {
        playHandlers.push(handler)
    }

    /**
     * Puts the player, the enemies and the coins of the build into the game.
     * The builder does it when you press play.
     */
    //% block="start the build: enemies chase with speed $speed" blockId=arcade3d_start_build
    //% speed.defl=1.5
    //% group="Builder" weight=65
    export function startBuild(speed: number) {
        clearThings()
        for (const p of parts) {
            if (!p.isSpot()) continue
            if (p.shape == Part3D.Player) {
                placePlayer(p.x + 0.5, p.y, p.z + 0.5)
                setPlayerAngle(p.turn * 90)
            } else if (p.shape == Part3D.Coin) spotThing(p, SpriteKind.Food)
            else spotThing(p, SpriteKind.Enemy).chasePlayer(speed)
        }
    }

    // ==================================================
    // THE BUILDER
    // ==================================================

    enum Tool {
        Select, Move, Size, Turn, Paint, Copy, Delete, Add, Undo, Play
    }
    const TOOL_NAMES = ["select", "move", "size", "turn", "paint", "copy", "delete", "add", "undo", "play"]
    const SHAPE_NAMES = ["block", "stairs", "ball", "tower", "house", "tree", "hole", "player", "zombie", "slime", "spider", "ghost", "robot", "giant", "coin"]
    const SAVE_NAME = "3d-build"

    let ready = false
    let building = false
    let tool = Tool.Select
    let picked: Part = null
    let floating: Part = null       // hangs on the mouse until it is put down
    let floatingNew = false
    let panel = false
    let material = STONE
    let page = 0
    let history: string[] = []
    let eyeX = 12, eyeY = 12, eyeZ = -7
    let eyeYaw = 0, eyeTilt = -38   // degrees
    let mouseX = 80, mouseY = 60
    let downX = 0, downY = 0
    let pressed = false
    let looking = false
    let grabbed: Part = null        // pressed, but not moved yet
    let handle = -1                 // 0 -x, 1 +x, 2 -y, 3 +y, 4 -z, 5 +z
    let handleFrom = 0
    let handleStart: Part = null
    let hint = ""
    let hintUntil = 0

    function say(text: string) {
        hint = text
        hintUntil = game.runtime() + 2500
    }

    /** Are we building right now? */
    //% block="builder is open" blockId=arcade3d_builder_open
    //% group="Builder" weight=50
    export function builderIsOpen(): boolean {
        return building
    }

    /**
     * Build with the mouse, like in big 3D studios. It saves by itself.
     * Press P to play and P again to go on building.
     */
    //% block="open 3D builder" blockId=arcade3d_open_builder
    //% group="Builder" weight=100
    export function openBuilder() {
        if (!ready) {
            ready = true
            if (getVoxelCount() == 0) {
                // something to stand on
                for (let x = 0; x < 24; x++) for (let z = 0; z < 24; z++) setBlock(x, -1, z, GRASS)
            }
            const size = levelSize()
            if (size) {
                eyeX = size[0] / 2
                eyeY = 3 + size[1] * 0.5
                eyeZ = -1 - size[1] * 0.1
            }
            if (parts.length == 0 && settings.exists(SAVE_NAME)) loadBuild(settings.readString(SAVE_NAME))
            installMouse()
            installKeys()
            scene.createRenderable(1000, drawBuilder)
            game.onUpdate(updateBuilder)
        }
        building = true
        floating = null
        panel = false
        freezeGame(true)
        showCrosshair(false)
        showSpots()
        browserEvents.setCursorVisible(true)
        say("click + to add a part")
    }

    // The enemies and coins that stand in the world while we build
    function showSpots() {
        clearThings()
        for (const p of parts) if (p.isSpot() && p != floating) spotThing(p, SpriteKind.Food)
        if (floating && floating.isSpot()) spotThing(floating, SpriteKind.Food)
        redraw()
    }

    function play() {
        dropFloating()
        building = false
        save()
        // so that you can copy it into your code
        console.log("Arcade3D.loadBuild(\"" + buildText() + "\")")
        if (!parts.some(p => p.shape == Part3D.Player)) {
            // no player start: stand on what we look at
            if (castRay(screenRay(80, 60)) >= 0) {
                while (getBlock(hitX, hitY, hitZ) != AIR) hitY++
                placePlayer(hitX + 0.5, hitY, hitZ + 0.5)
            } else placePlayer(eyeX, Math.max(0, eyeY - 1.4), eyeZ)
            setPlayerAngle(eyeYaw)
        }
        setPlayerTilt(0)
        startBuild(1.5)
        controlPlayer(4)
        showCrosshair(true)
        freezeGame(false)
        for (const h of playHandlers) h()
    }

    function save() {
        settings.writeString(SAVE_NAME, buildText())
    }

    // Call it before something changes
    function remember() {
        const now = buildText()
        if (history.length == 0 || history[history.length - 1] != now) history.push(now)
        if (history.length > 40) history.shift()
    }

    function undo() {
        if (floating) {
            floating = null
        }
        if (history.length == 0) {
            say("nothing to undo")
            return
        }
        picked = null
        loadBuild(history.pop())
        showSpots()
        save()
    }

    // A part is not in the world while it hangs on the mouse
    function lift(p: Part) {
        remember()
        parts.removeElement(p)
        refresh(p)
        floating = p
        floatingNew = false
        picked = p
        showSpots()
    }

    function dropFloating() {
        if (!floating) return
        const p = floating
        floating = null
        parts.push(p)
        refresh(p)
        picked = p
        showSpots()
        save()
    }

    function removePart(p: Part) {
        remember()
        parts.removeElement(p)
        if (floating == p) floating = null
        refresh(p)
        if (picked == p) picked = null
        showSpots()
        save()
    }

    function newPart(shape: number) {
        const spot = shape >= Part3D.Player
        const sizes = [[4, 2, 4], [2, 3, 3], [5, 5, 5], [5, 6, 5], [7, 4, 7], [5, 6, 5], [2, 3, 2]]
        const s = spot ? [1, shape == Part3D.Giant ? 3 : shape == Part3D.Coin ? 1 : 2, 1] : sizes[shape]
        remember()
        floating = new Part(shape, shape == Part3D.Tree ? LEAVES : material, 0, 0, 0, s[0], s[1], s[2], 0)
        floatingNew = true
        picked = floating
        panel = false
        tool = Tool.Select
        say("click to put it down")
        hang()
        showSpots()
    }

    function copyPart(p: Part) {
        remember()
        floating = p.copy()
        floatingNew = true
        picked = floating
        say("click to put it down")
        hang()
        showSpots()
    }

    function turnPart(p: Part) {
        remember()
        const q = p.copy()
        p.turn = (p.turn + 1) & 3
        if (!p.isSpot()) {
            p.w = q.d
            p.d = q.w
            p.x += (q.w - p.w) >> 1
            p.z += (q.d - p.d) >> 1
        }
        if (p != floating) {
            refresh(q)
            refresh(p)
        }
        showSpots()
        save()
    }

    function paintPart(p: Part) {
        if (p.isSpot() || p.material == material) return
        remember()
        p.material = material
        if (p != floating) refresh(p)
        save()
    }

    // ---------------- what is under the mouse ----------------

    let hitX = 0, hitY = 0, hitZ = 0        // the block
    let sideX = 0, sideY = 0, sideZ = 0     // to which side it looks

    // Walks along the ray from block to block. Gives the distance, or -1.
    function castRay(dir: number[]): number {
        const at = [Math.floor(eyeX), Math.floor(eyeY), Math.floor(eyeZ)]
        const from = [eyeX, eyeY, eyeZ]
        const next = [0, 0, 0]
        const step = [0, 0, 0]
        const add = [0, 0, 0]
        for (let k = 0; k < 3; k++) {
            step[k] = dir[k] > 0 ? 1 : -1
            add[k] = Math.abs(dir[k]) < 0.0001 ? 100000 : 1 / Math.abs(dir[k])
            next[k] = (dir[k] > 0 ? at[k] + 1 - from[k] : from[k] - at[k]) * add[k]
        }
        for (let i = 0; i < 150; i++) {
            const k = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : (next[1] < next[2] ? 1 : 2)
            const far = next[k]
            at[k] += step[k]
            next[k] += add[k]
            if (far > 70) return -1
            if (getBlock(at[0], at[1], at[2]) != AIR) {
                hitX = at[0]
                hitY = at[1]
                hitZ = at[2]
                sideX = k == 0 ? -step[0] : 0
                sideY = k == 1 ? -step[1] : 0
                sideZ = k == 2 ? -step[2] : 0
                return far
            }
        }
        return -1
    }

    // How far is the box of a part on this ray? -1: not there
    function rayToBox(p: Part, dir: number[]): number {
        let near = 0
        let far = 1000
        const from = [eyeX, eyeY, eyeZ]
        const low = [p.x, p.y, p.z]
        const size = [p.w, p.h, p.d]
        for (let k = 0; k < 3; k++) {
            const d = Math.abs(dir[k]) < 0.0001 ? 0.0001 : dir[k]
            const a = (low[k] - from[k]) / d
            const b = (low[k] + size[k] - from[k]) / d
            near = Math.max(near, Math.min(a, b))
            far = Math.min(far, Math.max(a, b))
        }
        return near <= far ? near : -1
    }

    function partUnderMouse(): Part {
        const dir = screenRay(mouseX, mouseY)
        let best = castRay(dir)
        let found: Part = null
        if (best >= 0) {
            for (const p of parts) if (p.at(hitX, hitY, hitZ) > 0) found = p
        } else best = 1000
        for (const p of parts) {
            if (!p.isSpot() && p.shape != Part3D.Hole) continue
            const far = rayToBox(p, dir)
            // holes have nothing to click on, except their inside
            if (far < 0 || far > best + (p.shape == Part3D.Hole ? 1 : 0)) continue
            if (p.shape == Part3D.Hole && best < 1000 && found) continue
            found = p
            best = Math.min(best, far)
        }
        return found
    }

    // The floating part stands on what is under the mouse
    function hang() {
        const p = floating
        const dir = screenRay(mouseX, mouseY)
        const far = castRay(dir)
        if (far < 0) {
            // nothing there: the height 0, or just in front of us
            let t = dir[1] < -0.05 ? eyeY / -dir[1] : 12
            if (t < 0 || t > 40) t = 12
            p.x = Math.floor(eyeX + dir[0] * t) - (p.w >> 1)
            p.y = dir[1] < -0.05 ? 0 : Math.floor(eyeY + dir[1] * t)
            p.z = Math.floor(eyeZ + dir[2] * t) - (p.d >> 1)
        } else if (p.shape == Part3D.Hole) {
            // holes go into things
            p.x = sideX > 0 ? hitX - p.w + 1 : sideX < 0 ? hitX : hitX - (p.w >> 1)
            p.y = sideY > 0 ? hitY - p.h + 1 : hitY
            p.z = sideZ > 0 ? hitZ - p.d + 1 : sideZ < 0 ? hitZ : hitZ - (p.d >> 1)
        } else {
            p.x = sideX > 0 ? hitX + 1 : sideX < 0 ? hitX - p.w : hitX - (p.w >> 1)
            p.y = sideY > 0 ? hitY + 1 : sideY < 0 ? hitY - p.h : hitY
            p.z = sideZ > 0 ? hitZ + 1 : sideZ < 0 ? hitZ - p.d : hitZ - (p.d >> 1)
        }
        if (p.isSpot()) showSpots()
        redraw()
    }

    // ---------------- handles ----------------

    // The place of a handle: in front of the middle of its side
    function handlePlace(p: Part, k: number): number[] {
        const out = [p.x + p.w / 2, p.y + p.h / 2, p.z + p.d / 2]
        const axis = k >> 1
        out[axis] += ((k & 1) ? 1 : -1) * ((axis == 0 ? p.w : axis == 1 ? p.h : p.d) / 2 + 0.7)
        return out
    }

    function handleUnderMouse(): number {
        if (!picked || floating || (tool != Tool.Move && (tool != Tool.Size || picked.isSpot()))) return -1
        let best = 49
        let found = -1
        for (let k = 0; k < 6; k++) {
            const at = handlePlace(picked, k)
            const s = toScreen(at[0], at[1], at[2])
            if (!s) continue
            const d = (s[0] - mouseX) * (s[0] - mouseX) + (s[1] - mouseY) * (s[1] - mouseY)
            if (d < best) {
                best = d
                found = k
            }
        }
        return found
    }

    // Where on the line of the handle is the mouse?
    function alongAxis(p: Part, k: number): number {
        const at = handlePlace(p, k)
        const dir = screenRay(mouseX, mouseY)
        const axis = k >> 1
        const wx = at[0] - eyeX, wy = at[1] - eyeY, wz = at[2] - eyeZ
        const b = dir[axis]
        const d = axis == 0 ? wx : axis == 1 ? wy : wz
        const e = dir[0] * wx + dir[1] * wy + dir[2] * wz
        const under = 1 - b * b
        if (under < 0.02) return 0
        return (b * e - d) / under
    }

    function dragHandle() {
        const n = Math.round(alongAxis(handleStart, handle) - handleFrom)
        const p = floating
        const s = handleStart
        const axis = handle >> 1
        const plus = (handle & 1) == 1
        let move = n
        if (tool == Tool.Size) {
            const old = axis == 0 ? s.w : axis == 1 ? s.h : s.d
            const size = Math.max(1, Math.min(48, old + (plus ? n : -n)))
            if (axis == 0) p.w = size
            else if (axis == 1) p.h = size
            else p.d = size
            move = plus ? 0 : old - size
            say(p.w + " x " + p.h + " x " + p.d)
        }
        if (axis == 0) p.x = s.x + move
        else if (axis == 1) p.y = s.y + move
        else p.z = s.z + move
        if (p.isSpot()) showSpots()
        redraw()
    }

    // ---------------- mouse and keys ----------------

    function palette(): number[] {
        const all: number[] = []
        for (let i = 1; i <= 11; i++) all.push(i)
        for (let c = 1; c < 16; c++) all.push(colorBlock(c))
        for (const m of levelMaterials()) all.push(m)
        return all
    }

    function useTool(t: number) {
        if (t == Tool.Add) {
            dropFloating()
            panel = !panel
            return
        }
        panel = false
        if (t == Tool.Undo) undo()
        else if (t == Tool.Play) play()
        else if (picked && !floating && (t == Tool.Copy || t == Tool.Delete || t == Tool.Turn)) {
            // these work right away when something is selected
            if (t == Tool.Copy) copyPart(picked)
            else if (t == Tool.Delete) removePart(picked)
            else turnPart(picked)
        } else if (t == Tool.Turn && floating) turnPart(floating)
        else if (t == Tool.Delete && floating) {
            const old = floating
            floating = null
            picked = null
            if (!floatingNew) removePart(old)
            showSpots()
        } else {
            tool = t
            if (t >= Tool.Turn) say("click a part to " + TOOL_NAMES[t] + " it")
        }
        redraw()
    }

    function mouseDown() {
        if (!building) {
            return
        }
        downX = mouseX
        downY = mouseY
        if (mouseY < 13) {
            useTool(Math.min(9, Math.floor(mouseX / 16)))
            return
        }
        if (panel) {
            const row = Math.floor((mouseY - 17) / 11)
            const col = mouseX < 80 ? 0 : 1
            const shape = col * 8 + row
            panel = false
            if (row >= 0 && row < 8 && shape < SHAPE_NAMES.length) newPart(shape)
            return
        }
        if (mouseY >= 109) {
            const all = palette()
            const pages = Math.ceil(all.length / 13)
            const n = Math.floor((mouseX - 8) / 11)
            if (n < 0) page = (page + pages - 1) % pages
            else if (n > 12) page = (page + 1) % pages
            else if (page * 13 + n < all.length) {
                material = all[page * 13 + n]
                if (picked) paintPart(picked)
            }
            return
        }
        pressed = true
        if (floating) {
            hang()
            dropFloating()
            pressed = false
            return
        }
        handle = handleUnderMouse()
        if (handle >= 0) {
            handleStart = picked.copy()
            handleFrom = alongAxis(handleStart, handle)
            lift(picked)
            return
        }
        const p = partUnderMouse()
        grabbed = null
        if (!p) {
            if (tool != Tool.Paint) picked = null
            looking = true
            return
        }
        if (tool == Tool.Delete) removePart(p)
        else if (tool == Tool.Turn) turnPart(p)
        else if (tool == Tool.Paint) paintPart(p)
        else if (tool == Tool.Copy) {
            pressed = false
            copyPart(p)
        } else {
            picked = p
            grabbed = p
            say(SHAPE_NAMES[p.shape] + (p.isSpot() ? "" : " " + p.w + " x " + p.h + " x " + p.d))
        }
    }

    function mouseMoved(x: number, y: number) {
        const dx = x - mouseX
        const dy = y - mouseY
        mouseX = x
        mouseY = y
        if (!building) return
        if (looking) {
            eyeYaw -= dx * 0.8
            eyeTilt = Math.max(-80, Math.min(80, eyeTilt + dy * 0.8))
            redraw()
        } else if (handle >= 0 && pressed) dragHandle()
        else {
            if (grabbed && pressed && Math.abs(x - downX) + Math.abs(y - downY) > 3) {
                const p = grabbed
                grabbed = null
                lift(p)
            }
            if (floating) hang()
        }
    }

    function mouseUp() {
        if (building && (handle >= 0 || (floating && pressed))) dropFloating()
        pressed = false
        looking = false
        grabbed = null
        handle = -1
    }

    // Clicks and keys wait here and run one after the other. Otherwise a
    // "mouse up" can overtake a slow "mouse down".
    let waiting: (() => void)[] = []

    function installMouse() {
        browserEvents.onMouseMove((x, y) => waiting.push(() => mouseMoved(x, y)))
        browserEvents.MouseLeft.addEventListener(browserEvents.MouseButtonEvent.Pressed, (x, y) => {
            waiting.push(() => {
                mouseMoved(x, y)
                mouseDown()
            })
        })
        browserEvents.MouseLeft.addEventListener(browserEvents.MouseButtonEvent.Released, () => waiting.push(mouseUp))
        browserEvents.MouseRight.addEventListener(browserEvents.MouseButtonEvent.Pressed, () => waiting.push(() => {
            looking = building
        }))
        browserEvents.MouseRight.addEventListener(browserEvents.MouseButtonEvent.Released, () => waiting.push(() => {
            looking = false
        }))
        browserEvents.onWheel((dx, dy, dz) => waiting.push(() => {
            if (!building) return
            const dir = screenRay(80, 60)
            const far = dy > 0 ? -1.5 : 1.5
            eyeX += dir[0] * far
            eyeY += dir[1] * far
            eyeZ += dir[2] * far
            redraw()
        }))
    }

    function onKey(key: browserEvents.KeyButton, handler: () => void) {
        key.addEventListener(browserEvents.KeyEvent.Pressed, () => waiting.push(() => {
            if (building) handler()
        }))
    }

    function installKeys() {
        const numbers = [browserEvents.One, browserEvents.Two, browserEvents.Three, browserEvents.Four, browserEvents.Five,
        browserEvents.Six, browserEvents.Seven, browserEvents.Eight, browserEvents.Nine]
        for (let i = 0; i < 9; i++) {
            const t = i
            onKey(numbers[i], () => useTool(t))
        }
        onKey(browserEvents.R, () => useTool(Tool.Turn))
        onKey(browserEvents.C, () => useTool(Tool.Copy))
        onKey(browserEvents.Z, () => useTool(Tool.Undo))
        onKey(browserEvents.Backspace, () => useTool(Tool.Delete))
        onKey(browserEvents.Delete, () => useTool(Tool.Delete))
        browserEvents.P.addEventListener(browserEvents.KeyEvent.Pressed, () => waiting.push(() => {
            if (building) play()
            else openBuilder()
        }))
    }

    function updateBuilder() {
        while (waiting.length > 0) waiting.shift()()
        if (!building) return
        const dt = Math.min(0.1, game.eventContext().deltaTime)
        const a = eyeYaw * Math.PI / 180
        const go = (browserEvents.W.isPressed() ? 1 : 0) - (browserEvents.S.isPressed() ? 1 : 0)
        const side = (browserEvents.D.isPressed() ? 1 : 0) - (browserEvents.A.isPressed() ? 1 : 0)
        const up = (browserEvents.E.isPressed() ? 1 : 0) - (browserEvents.Q.isPressed() ? 1 : 0)
        const turn = (browserEvents.ArrowRight.isPressed() ? 1 : 0) - (browserEvents.ArrowLeft.isPressed() ? 1 : 0)
        const tilt = (browserEvents.ArrowUp.isPressed() ? 1 : 0) - (browserEvents.ArrowDown.isPressed() ? 1 : 0)
        const v = 10 * dt
        eyeX += (Math.sin(a) * go + Math.cos(a) * side) * v
        eyeZ += (Math.cos(a) * go - Math.sin(a) * side) * v
        eyeY += up * v
        eyeYaw += turn * 100 * dt
        eyeTilt = Math.max(-80, Math.min(80, eyeTilt + tilt * 70 * dt))
        if (floating && handle < 0 && (go || side || up || turn || tilt)) hang()
        setCameraPosition(eyeX, eyeY, eyeZ)
        setCameraRotation(eyeYaw * Math.PI / 180, eyeTilt * Math.PI / 180)
    }

    // ---------------- drawing ----------------

    const ICONS = [img`
        . f . . . . . .
        . f f . . . . .
        . f 1 f . . . .
        . f 1 1 f . . .
        . f 1 1 1 f . .
        . f 1 f f . . .
        . . f 1 f . . .
        . . . f . . . .
    `, img`
        . . . f . . . .
        . . f f f . . .
        . f . f . f . .
        f f f f f f f .
        . f . f . f . .
        . . f f f . . .
        . . . f . . . .
        . . . . . . . .
    `, img`
        f f f . . . . .
        f . . . . . . .
        f . f f f . . .
        . . f . f . . .
        . . f f f . f .
        . . . . . . f .
        . . . . f f f .
        . . . . . . . .
    `, img`
        . . f f f . f .
        . f . . . f f .
        f . . . f f f .
        f . . . . . . .
        f . . . . . f .
        . f . . . f . .
        . . f f f . . .
        . . . . . . . .
    `, img`
        . . . . . f f .
        . . . . f f . .
        . . . f f . . .
        . 2 2 f . . . .
        2 2 2 2 . . . .
        2 2 2 2 . . . .
        . 2 2 . . . . .
        . . . . . . . .
    `, img`
        f f f f f . . .
        f . . . f . . .
        f . f f f f f .
        f . f . . . f .
        f f f . . . f .
        . . f . . . f .
        . . f f f f f .
        . . . . . . . .
    `, img`
        2 . . . . . 2 .
        2 2 . . . 2 2 .
        . 2 2 . 2 2 . .
        . . 2 2 2 . . .
        . 2 2 . 2 2 . .
        2 2 . . . 2 2 .
        2 . . . . . 2 .
        . . . . . . . .
    `, img`
        . . . 8 . . . .
        . . . 8 . . . .
        . . . 8 . . . .
        8 8 8 8 8 8 8 .
        . . . 8 . . . .
        . . . 8 . . . .
        . . . 8 . . . .
        . . . . . . . .
    `, img`
        . . f . . . . .
        . f f . . . . .
        f f f f f . . .
        . f f . . f . .
        . . f . . . f .
        . . . . . . f .
        . . . f f f . .
        . . . . . . . .
    `, img`
        . 7 . . . . . .
        . 7 7 7 . . . .
        . 7 7 7 7 7 . .
        . 7 7 7 7 7 7 .
        . 7 7 7 7 7 . .
        . 7 7 7 . . . .
        . 7 . . . . . .
        . . . . . . . .
    `]
    const MATERIAL_COLORS = [0, 7, 14, 13, 5, 4, 6, 8, 2, 9, 1, 11]

    function line3D(screen: Image, p: number[], q: number[], color: number) {
        const a = toScreen(p[0], p[1], p[2])
        const b = toScreen(q[0], q[1], q[2])
        if (!a || !b) return
        // not too long, when it is right next to the eye
        if (Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(b[0]) + Math.abs(b[1]) > 4000) return
        screen.drawLine(a[0], a[1], b[0], b[1], color)
    }

    function outline(screen: Image, p: Part, color: number) {
        for (let k = 0; k < 8; k++) {
            const from = [p.x + ((k & 1) ? p.w : 0), p.y + ((k & 2) ? p.h : 0), p.z + ((k & 4) ? p.d : 0)]
            if (!(k & 1)) line3D(screen, from, [from[0] + p.w, from[1], from[2]], color)
            if (!(k & 2)) line3D(screen, from, [from[0], from[1] + p.h, from[2]], color)
            if (!(k & 4)) line3D(screen, from, [from[0], from[1], from[2] + p.d], color)
        }
    }

    function drawBuilder(screen: Image) {
        if (!building) {
            if (ready) screen.print("P build", 2, 112, 15, image.font5)
            return
        }
        // (the picture behind may be one frame older than the lines)
        setCameraPosition(eyeX, eyeY, eyeZ)
        setCameraRotation(eyeYaw * Math.PI / 180, eyeTilt * Math.PI / 180)
        if (picked) {
            outline(screen, picked, floating ? 5 : 1)
            if ((tool == Tool.Move || tool == Tool.Size) && (!floating || handle >= 0) && !(tool == Tool.Size && picked.isSpot())) {
                const over = handle >= 0 ? handle : handleUnderMouse()
                for (let k = 0; k < 6; k++) {
                    const at = handlePlace(picked, k)
                    const s = toScreen(at[0], at[1], at[2])
                    if (!s) continue
                    const color = k == over ? 5 : k < 2 ? 2 : k < 4 ? 7 : 8
                    if (tool == Tool.Size) {
                        screen.fillRect(s[0] - 3, s[1] - 3, 7, 7, 15)
                        screen.fillRect(s[0] - 2, s[1] - 2, 5, 5, color)
                    } else {
                        screen.fillCircle(s[0], s[1], 4, 15)
                        screen.fillCircle(s[0], s[1], 3, color)
                    }
                }
            }
        }
        // tools
        screen.fillRect(0, 0, 160, 13, 15)
        for (let i = 0; i < 10; i++) {
            const on = i == tool || (i == Tool.Add && panel)
            const over = mouseY < 13 && Math.floor(mouseX / 16) == i
            screen.fillRect(i * 16 + 1, 1, 14, 11, on ? 5 : over ? 1 : 13)
            screen.drawTransparentImage(ICONS[i], i * 16 + 5, 3)
        }
        // materials
        screen.fillRect(0, 108, 160, 12, 15)
        const all = palette()
        screen.print("<", 1, 110, 1)
        screen.print(">", 153, 110, 1)
        for (let i = 0; i < 13; i++) {
            const m = all[page * 13 + i]
            if (m == undefined) break
            if (m == material) screen.fillRect(8 + i * 11, 108, 11, 12, 5)
            const picture = m < 100 || m >= 1000 ? materialPicture(m) : null
            if (picture) screen.blit(9 + i * 11, 109, 9, 10, picture, 0, 0, picture.width, picture.height, false, false)
            else screen.fillRect(9 + i * 11, 109, 9, 10, m > 100 ? m - 100 : MATERIAL_COLORS[m])
        }
        if (panel) {
            screen.fillRect(4, 14, 152, 93, 15)
            screen.fillRect(5, 15, 150, 91, 1)
            for (let i = 0; i < SHAPE_NAMES.length; i++) {
                const x = i < 8 ? 8 : 84
                const y = 17 + (i & 7) * 11
                const over = mouseY >= y && mouseY < y + 11 && (mouseX < 80) == (i < 8)
                if (over) screen.fillRect(x - 2, y - 1, 70, 11, 9)
                screen.print(SHAPE_NAMES[i], x, y, i < 7 ? 8 : i == 7 ? 6 : i == 14 ? 4 : 2)
            }
            return
        }
        // what is this?
        let text = game.runtime() < hintUntil ? hint : ""
        if (mouseY < 13) {
            const i = Math.min(9, Math.floor(mouseX / 16))
            text = TOOL_NAMES[i] + (i < 9 ? " (key " + (i + 1) + ")" : " (key P)")
        }
        if (text) {
            screen.fillRect(0, 98, text.length * 6 + 4, 10, 15)
            screen.print(text, 2, 99, 1)
        }
    }

    // The floating part is not in the world, so it is drawn as boxes
    onPaint(function () {
        if (!building || !floating || floating.isSpot()) return
        const p = floating
        const color = p.shape == Part3D.Hole ? 12 : p.material > 100 && p.material < 1000 ? p.material - 100 : p.material < 12 ? MATERIAL_COLORS[p.material] : 13
        if (p.shape == Part3D.Stairs) {
            const long = (p.turn & 1) ? p.w : p.d
            for (let i = 0; i < long; i++) {
                const n = p.turn >= 2 ? long - 1 - i : i
                const h = Math.ceil((i + 1) * p.h / long)
                if (p.turn & 1) ghostBox(p.x + n, p.y, p.z, 1, h, p.d, color)
                else ghostBox(p.x, p.y, p.z + n, p.w, h, 1, color)
            }
        } else if (p.shape == Part3D.Tree) {
            const crown = Math.max(1, Math.ceil(p.h * 0.6))
            ghostBox(p.x + (p.w >> 1), p.y, p.z + (p.d >> 1), 1, p.h - crown, 1, 14)
            ghostBox(p.x, p.y + p.h - crown, p.z, p.w, crown, p.d, color)
        } else ghostBox(p.x, p.y, p.z, p.w, p.h, p.d, color)
    })

    function ghostBox(x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
        const a = getCameraX() > x + w / 2 ? x + w : x
        const b = getCameraY() > y + h / 2 ? y + h : y
        const c = getCameraZ() > z + d / 2 ? z + d : z
        paintFace([a, y, z, a, y + h, z, a, y + h, z + d, a, y, z + d], darker(color))
        paintFace([x, b, z, x + w, b, z, x + w, b, z + d, x, b, z + d], color)
        paintFace([x, y, c, x + w, y, c, x + w, y + h, c, x, y + h, c], darker(darker(color)) == 15 ? darker(color) : color)
    }
}
