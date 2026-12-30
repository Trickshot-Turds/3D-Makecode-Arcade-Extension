/**
 * 3DArcade 0.19.0 - extension source only
 *
 * 0.19.0: insane graphics
 * - Light that follows where you look: shiny surfaces get highlights that
 *   move as the camera moves (block "3D shine"), stronger on metal, water
 *   and glass
 * - Lamps: put lights anywhere ("add 3D light"), move them, take them away;
 *   they light the blocks and things around them in a soft pool
 * - Day and night: the sun moves across the sky, the sky and light change
 *   with the time of day, and every shadow follows the sun
 * - Things cast shadows on the ground that move with them and with the sun,
 *   shaped like the thing itself; things are lit by the real sun now
 * - Neon outlines (glowing lines in each face's own colour or one colour),
 *   a vector look (dark faces, neon lines, like an old vector arcade game)
 *   and crisp edges (thin outlines even with big 3D pixels)
 * - Picture quality 6: "insane" (everything on)
 *
 * 0.18.0:
 * - The sky is drawn at the full screen resolution (a fine, smooth blend on HD
 *   screens), from a small ready-made strip, so it costs almost nothing
 * - Placing or removing blocks no longer makes the FPS goal jump to big pixels
 *   (the frame that rebuilds the world is not counted)
 * - The FPS goal changes the pixel size one step at a time: no big jumps
 *
 * 0.17.0:
 * - Faster everywhere: the depth of each pixel is kept in a plain list that never
 *   needs clearing, outlines read it directly, and with bigger pixels the picture
 *   goes straight onto the screen (no full-size background copy)
 * - "3D picture image": the 3D picture itself, at its own size
 * - "3D HD preset": one block for a 1080p game (speed, balanced or sharp)
 *
 * 0.16.0:
 * - HD: "3D picture resolution" from 1080p HD (1920x1080) down to 160x90,
 *   for a 1920x1080 screen (see the README: 2 lines at the top of your game)
 * - With bigger pixels the picture is drawn small and scaled to the screen
 *   in one fast copy: 1.5 to 2.5 times faster on big screens
 * - Pixel sizes up to 12; the FPS goal picks its biggest pixels for the screen
 *
 * 0.15.0:
 * - A Graphics section in the toolbox: picture quality, pixel size, outlines,
 *   corner shadows and smooth light, all in one place
 * - FPS controls: a frames-per-second goal (bigger pixels only when the
 *   picture can't keep up, sharp again when it can), sharp picture when the
 *   view stops, a most-frames-per-second limit, an FPS counter, and blocks
 *   that tell the FPS, the time one picture takes and the pixel size now
 * - Changing the pixel size reuses its buffers instead of making new ones
 *
 * 0.14.0:
 * - Soft outline edges: the lines are a darker shade of the face they are
 *   on instead of black, so borders look smooth (block "3D outline style")
 * - Any pixel size: "3D pixel size" draws 1x1, 2x2, 3x3 or 4x4 pixels, so a
 *   big screen (640x480) can still run fast
 *
 * 0.13.0:
 * - Shadows and corners are easier to see: cast shadows can be darker
 *   than faces that just look away from the sun, and deep corners get
 *   two shades darker
 * - Lighting blocks with sliders: sun brightness, ambient light, shadow
 *   darkness and corner darkness; where the sun is (direction and height);
 *   and ready-made light: day, morning, evening, night, cave, studio
 * - A picture quality slider from 1 (fastest) to 5 (best)
 *
 * 0.12.0: better pictures
 * - 3D colors: a palette made for 3D (real dark greens, browns, stone
 *   greys and a soft sky), switched on by "start 3D game". The block
 *   "3D colors classic" brings back the normal Arcade colours.
 * - Soft corner shadows (ambient occlusion): corners, the foot of walls
 *   and the places where things touch the ground get darker, softly
 * - Smooth light on round shapes: balls, domes, cylinders and cones fade
 *   from light to dark instead of showing their flat faces
 * - A calmer sky: solid at the top and at the horizon, with a fine blend
 *   in between
 *
 * 0.11.0:
 * - The look: a sky that fades to the horizon, fog, smooth shading and
 *   outline edges (all on after "start 3D game", each with its own block)
 * - Any screen size: set 320x240 with userconfig and the 3D world is sharper
 * - Smooth shapes: ramps, roofs, pyramids, balls, cylinders, cones and
 *   domes with real slopes and curves, solid to stand on
 * - Models: group parts and smooth shapes, then move, copy, paint or
 *   remove them together
 * - Faster: chunks found through buckets, 1 byte per block, whole-number
 *   depth, nothing drawn again while nothing moves, view distance
 * - Fixes: the easy player no longer takes over your own camera; clearing
 *   the world also forgets parts, shapes and the tilemap build; problems
 *   are shown in plain words
 *
 * 0.10.0:
 * - Easy blocks: start a 3D game, a player that walks, levels from a picture,
 *   and 3D enemies, all with simple blocks
 * - Pick materials from a menu instead of by number
 * - Textures use a material's own shades, if it has them
 * - Parts: build with houses, stairs, towers, trees and big blocks
 * - Tilemaps: a whole level from one tilemap, with parts and enemies on tiles
 * - Renders more than 2 times faster, without holes between blocks
 * - The easy blocks can draw things into the 3D world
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
//% groups='["Easy start", "Graphics", "Player", "Enemies and things", "Events", "Build your own", "Parts", "Smooth shapes", "Models", "World", "Look", "Speed and problems", "Camera", "Lighting", "Materials", "Textures", "Rendering", "Tilemap", "Engine", "Physics", "Information"]'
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

    export enum Quality3D {
        //% block="sharp (every pixel)"
        Sharp,
        //% block="fast (2x2 pixels, for consoles)"
        Fast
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
        //% block="grass"
        Grass,
        //% block="planks"
        Planks,
        //% block="brick"
        Brick,
        //% block="bark"
        Bark,
        //% block="shingles"
        Shingles,
        //% block="gravel"
        Gravel,
        //% block="leaves"
        Leaves,
        //% block="ripples"
        Ripples,
        //% block="stone"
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
    // Inside a smooth shape: solid (you stand on it, shots stop), but never drawn
    export const INSIDE = 99

    // ==================================================
    // ENGINE SETTINGS
    // ==================================================

    // The game's own screen: 160x120 normally, or bigger with
    //   namespace userconfig { export const ARCADE_SCREEN_WIDTH = 320; export const ARCADE_SCREEN_HEIGHT = 240 }
    let SCREEN_W = screen.width
    let SCREEN_H = screen.height
    // grows with the screen, so a bigger screen shows the same view, only sharper
    let FOCAL_LENGTH = SCREEN_W / 2
    const NEAR_PLANE = 0.2

    // ==================================================
    // COLOURS
    // ==================================================
    // The 15 colours keep their place (green stays green, red stays red),
    // but in the 3D colours they are softer and there are real dark shades:
    // 6 is dark green instead of teal, 10 a deep forest green, 11 and 12 greys,
    // 14 a wood brown and 15 an almost-black for the outlines.
    const PALETTE_3D = hex`000000f4f1e6d44c3ef0a693e08b3ef2d468418c3e7cc54f2f5fa88ecaef2e52389b9991504c5dd8ccb68b5b3520202a`
    const PALETTE_CLASSIC = hex`000000ffffffff2121ff93c4ff8135fff609249ca378dc52003fad87f2ff8e2ec4a4839f5c406ce5cdc4a5463d000000`
    // what each colour looks like a step darker
    const DARK_3D = [0, 13, 14, 2, 14, 4, 10, 6, 12, 8, 15, 12, 15, 11, 12, 15]
    const DARK_CLASSIC = [0, 13, 14, 10, 14, 4, 8, 6, 12, 8, 12, 12, 15, 11, 12, 15]
    export let darkOf = DARK_CLASSIC
    // and a step lighter (for highlights and lamps)
    const LIGHT_3D = [0, 1, 3, 1, 5, 1, 7, 1, 9, 1, 6, 13, 11, 1, 4, 12]
    const LIGHT_CLASSIC = [0, 1, 3, 1, 5, 1, 7, 1, 9, 1, 3, 13, 11, 1, 4, 12]
    export let lightOf = LIGHT_CLASSIC
    let colors3D = false

    /**
     * Colours made for 3D (soft greens, browns, greys and sky), or the
     * classic Arcade colours. This changes the colours of the whole game,
     * sprites too. "start 3D game" switches the 3D colours on.
     */
    //% block="3D colors $kind" blockId=arcade3d_colors
    //% group="Look" weight=110
    export function setColors(kind: Colors3D) {
        colors3D = kind == Colors3D.Nature
        darkOf = colors3D ? DARK_3D : DARK_CLASSIC
        lightOf = colors3D ? LIGHT_3D : LIGHT_CLASSIC
        image.setPalette(colors3D ? PALETTE_3D : PALETTE_CLASSIC)
        lightVersion++
        changed = true
    }

    /** The colour one step darker, in the colours in use. */
    export function darkerColor(color: number): number {
        return darkOf[color & 15]
    }

    let mode = RenderMode.TwoD
    let running = false
    let updateInstalled = false
    let frameTime = 50
    let lastFrame = -1000

    class Chunk {
        x: number
        y: number
        z: number
        cells: Buffer       // material slot of each block: one byte, not a 4-byte number
        count: number
        mesh: number[]      // cached greedy rectangles, 10 numbers each
        looks: number[]     // the colours of the rectangles, 8 numbers each
        lookVersion: number
        sunVersion: number  // the sun its shadows were made for
        dirty: boolean      // blocks changed since the mesh was built
        constructor(x: number, y: number, z: number) {
            this.x = x
            this.y = y
            this.z = z
            this.count = 0
            this.mesh = []
            this.looks = []
            this.lookVersion = -1
            this.sunVersion = -1
            this.dirty = true
            this.cells = control.createBuffer(512)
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
    // 256 short lists of chunks, picked by where a chunk is, so that finding
    // one does not mean searching through every chunk of the world
    let buckets: Chunk[][] = []
    for (let i = 0; i < 256; i++) buckets.push([])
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
    let lastLit = false         // the last face shaded is in the sun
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
    //% advanced=true
    //% blockId=arcade3d_enable_physics block="enable physics $enabled" group="Physics"
    export function enablePhysics(enabled: boolean) {
        if (enabled == physicsEnabled) return
        physicsEnabled = enabled
        lastTick = game.runtime()
    }

    /** Freeze a cube as a solid obstacle. Resume with its saved velocity. */
    //% advanced=true
    //% blockId=arcade3d_block_physics block="moving block $id physics $enabled" group="Physics"
    export function setBlockPhysics(id: number, enabled: boolean) {
        let b = findCube(id)
        if (b) b.enabled = enabled
    }

    /** Simulation rate from 0 to 2. One is normal speed. */
    //% advanced=true
    //% blockId=arcade3d_time_scale block="physics time scale $factor" group="Physics"
    //% factor.defl=1
    export function setTimeScale(factor: number) {
        let rate = clamp(factor, 0, 2)
        if (rate == timeScale) return
        timeScale = rate
        lastTick = game.runtime()
    }

    //% advanced=true
    //% block="clear moving blocks" group="Physics"
    export function clearMovingBlocks() {
        bodies = []
        absorbed = 0
        remainder = 0
        lastTick = game.runtime()
        changed = true
    }

    //% advanced=true
    //% block="vertical gravity $g" group="Physics"
    export function setGravity(g: number) {
        gravityY = g
    }

    //% advanced=true
    //% block="gravity source x $x y $y z $z strength $strength capture radius $radius" group="Physics"
    export function setGravitySource(x: number,y: number,z: number,strength: number,radius: number) {
        sourceX = x
        sourceY = y
        sourceZ = z
        mu = Math.max(0,strength)
        capture = Math.max(0,radius)
    }

    //% advanced=true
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

    //% advanced=true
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

    //% advanced=true
    //% block="block $id velocity x $x y $y z $z" group="Physics"
    export function setBlockVelocity(id: number,x: number,y: number,z: number) {
        let b = findCube(id)
        if (b) b.v = [x,y,z]
    }

    //% advanced=true
    //% block="moving block $id mass $mass" group="Physics"
    export function setBlockMass(id: number,mass: number) {
        let b = findCube(id)
        if (b) b.mass = Math.max(0.001,mass)
    }

    //% advanced=true
    //% block="block $id impulse x $x y $y z $z" group="Physics"
    export function applyImpulse(id: number,x: number,y: number,z: number) {
        let b = findCube(id)
        if (b) {
            b.v[0] += x/b.mass
            b.v[1] += y/b.mass
            b.v[2] += z/b.mass
        }
    }

    //% advanced=true
    //% block="multiply all moving block speeds by $factor" group="Physics"
    export function scaleVelocities(factor: number) {
        for (let b of bodies) if (b.enabled) for (let k = 0; k < 3; k++) b.v[k] *= factor
    }

    //% advanced=true
    //% block="moving block count" group="Physics"
    export function movingCount(): number { return bodies.length }
    //% advanced=true
    //% block="captured block count" group="Physics"
    export function capturedCount(): number { return absorbed }

    export function blockCoordinate(id: number,axis: number): number {
        let b = findCube(id)
        return b ? b.p[clamp(Math.floor(axis),0,2)] : 0
    }

    export function depthAt(x: number,y: number): number {
        if (x < 0 || y < 0 || x >= SCREEN_W || y >= SCREEN_H || !depth) return 1000000
        let d = depth[Math.idiv(Math.floor(y), px) * RW + Math.idiv(Math.floor(x), px)] - depthStamp
        return d > 0 ? DEPTH_SCALE / d : 1000000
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
    // the 3D picture at its own size (RW x RH); with bigger pixels it is scaled to the
    // screen in one go at the end, which is much faster on a big (HD) screen
    let pic = framebuffer
    let picCache: Image[] = []
    let screenDrawer = false
    let frameIsBackground = false

    /**
     * The 3D picture at its own size (the screen size divided by the pixel size).
     * Read it instead of the background image: with bigger pixels the 3D picture is
     * drawn straight onto the screen and is no longer the background image.
     */
    //% block="3D picture image" blockId=arcade3d_picture_image
    //% group="Graphics" weight=58
    export function pictureImage(): Image {
        return pic
    }
    // How near the drawn surface is at each pixel, as a 16-bit whole number
    // (bigger is nearer, 0 is nothing). A buffer of whole numbers takes 38 KB
    // and makes no garbage; a list of decimal numbers took far more on a console.
    const DEPTH_SCALE = 12000
    // depth is stepped across a row in 1/64ths, so it stays a whole number
    const DEPTH_FIX = 64
    // depth of every pixel of the 3D picture (bigger = nearer). A plain list is faster
    // than a buffer in the simulator. Each picture adds depthStamp, so the list never
    // has to be cleared: what is below the stamp is from an older picture (empty).
    let depth: number[] = null
    let depthStamp = 0
    // Pixel size: 1 draws every pixel, 2 draws 2x2 pixels (4 times less work)
    let px = 1
    let RW = SCREEN_W
    let RH = SCREEN_H
    // how far to draw, in blocks (0: everything)
    let viewFar = 0

    // THE LOOK
    // outlines: dark lines where faces meet and around everything
    let outlineOn = false
    let outlineColor = 15
    // soft: a line is the face's own colour, two shades darker
    let outlineSoft = false
    // neon: glowing lines in each face's own colour (or neonColor, if not 0)
    let neonOn = false
    let neonColor = 0
    // crisp: with big 3D pixels the lines are still 1 screen pixel thin
    let crispEdges = false
    let edgeBuf: Buffer = null      // which sides of each 3D pixel have a line (crisp and neon)
    let edgeCol: Buffer = null      // and in which colour
    // SHINE AND LAMPS
    let shine = 0                   // 0..1: highlights where the sun reflects towards the camera
    let lampX: number[] = [], lampY: number[] = [], lampZ: number[] = [], lampR: number[] = [], lampP: number[] = []
    let lampCount = 0               // lamps that are on
    let fineLight = false           // big faces are lit in small pieces (a round pool of light)
    // DAY AND NIGHT
    let dayLength = 0               // seconds for a whole day (0: the sun stays where it is)
    let dayClock = 0.42             // 0 midnight, 0.25 sunrise, 0.5 noon, 0.75 sunset
    let dayLast = 0
    let dayNext = 0
    let sunVersion = 0              // grows when the sun moves: shadows are made again
    let shadowRefresh = 3           // parts of the world whose shadows follow the sun each picture
    // THINGS' SHADOWS
    let thingShadows = true
    // which face each pixel shows (for the outlines), one byte per pixel
    let faceIds: Buffer = null
    let faceId = 1
    // soft corner shadows: how strong (0 = off), and how dark a corner is
    // with 0, 1, 2 or 3 blocks touching it (like in Minecraft)
    let cornerShade = 0
    const AO_AMOUNT = [0, 0.22, 0.4, 0.58]
    // fog: far things fade into the sky colour
    let fogOn = false
    let fogNear = 16
    let fogFar = 40
    let fogColor = 1
    // 0: no fog on this face, 1: fog changes across it (pixel by pixel)
    let fogMode = 0
    // smooth light: the brightness of each corner is carried in u, and every
    // pixel picks its colour from the material's shades (null: off)
    let smoothRamp: number[] = null
    // sky: a smooth gradient from the top to the horizon
    let skyOn = false
    let skyTop = 9
    let skyLow = 1
    let skyMid = 0              // 0: two colours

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
    // how much darker a cast shadow is than a face that only looks away
    // from the sun (0: the same, 0.9: almost black)
    let shadowDark = 0.5

    // Current texture used by the rasterizer
    let activeTexture = TextureStyle.Solid
    let activeTextureScale = 4

    // ==================================================
    // GENERAL UTILITIES
    // ==================================================

    // ==================================================
    // PROBLEMS, IN PLAIN WORDS
    // ==================================================

    let lastProblem = ""
    let shownProblem = ""
    let problemsOnScreen = true

    /** Tells about a mistake: in the console, and once on the screen. */
    export function problem(message: string) {
        lastProblem = message
        console.log("3DArcade: " + message)
        if (problemsOnScreen && message != shownProblem) {
            shownProblem = message
            control.runInParallel(function () {
                game.showLongText("3D problem:\n" + message, DialogLayout.Bottom)
            })
        }
    }

    /** The last mistake the 3D engine noticed, in plain words. Empty if all is fine. */
    //% block="3D problem message" blockId=arcade3d_problem
    //% group="Speed and problems" weight=10
    export function problemMessage(): string {
        return lastProblem
    }

    /** Choose whether 3D problems pop up on the screen. They always go to the console. */
    //% block="show 3D problems on screen $on" blockId=arcade3d_problems_on_screen
    //% on.shadow=toggleOnOff on.defl=true
    //% group="Speed and problems" weight=9
    export function showProblems(on: boolean) {
        problemsOnScreen = on
    }

    // ==================================================
    // SPEED: FOR REAL CONSOLES
    // ==================================================

    /**
     * Sharp draws every pixel. Fast draws 2x2 pixels: it looks more blocky,
     * but it is about 4 times less work, so games stay smooth on a real console.
     */
    //% block="3D graphics $quality" blockId=arcade3d_quality
    //% group="Graphics" weight=90
    export function setGraphics(quality: Quality3D) {
        setPixelSize(quality == Quality3D.Fast ? 2 : 1)
    }

    /**
     * How big one 3D pixel is: 1 draws every screen pixel, 2 draws 2x2, and
     * so on (it has to fit the screen evenly; otherwise the nearest that does).
     * Bigger is faster: 2 is 4 times less work, 4 is 16 times less.
     */
    //% block="3D pixel size $size" blockId=arcade3d_pixel_size
    //% size.min=1 size.max=4 size.defl=1
    //% group="Graphics" weight=89
    export function setPixelSize(size: number) {
        size = fitPixel(clamp(Math.round(size), 1, 12))
        // the FPS goal may draw bigger pixels for a while: that is not a change of the size you chose
        if (size == basePx && (targetFps > 0 || size == px)) return
        basePx = size
        forgetMeasurements()
        usePixels(size)
    }

    /**
     * How sharp the 3D picture is, by its size. 1080p HD needs a 1920x1080 screen
     * (2 lines at the top of your game, see the README); on a smaller screen it is
     * as sharp as the screen. Sharper is slower: in the simulator 1080p takes about
     * 2 seconds per picture, 270p about 5 pictures per second, 90p about 18.
     */
    //% block="3D picture resolution $res" blockId=arcade3d_resolution
    //% res.defl=Resolution3D.P270
    //% group="Graphics" weight=118
    export function setResolution(res: Resolution3D) {
        const heights = [1080, 720, 540, 360, 270, 180, 135, 90]
        const h = heights[clamp(res, 0, heights.length - 1)]
        setPixelSize(Math.max(1, Math.round(SCREEN_H / h)))
    }

    /**
     * One block for an HD game: picture quality, resolution and an FPS goal that fit
     * together. Speed: plain look, 135p, as fast as it gets. Balanced: nice look, 270p
     * when still, 135p while moving. Sharp: full 1080p when still, 135p while moving.
     */
    //% block="3D HD preset $preset" blockId=arcade3d_hd_preset
    //% group="Graphics" weight=119
    export function setHDPreset(preset: HDPreset3D) {
        if (preset == HDPreset3D.Speed) {
            setQuality(1)
            setResolution(Resolution3D.P135)
            setFpsGoal(30)
        } else if (preset == HDPreset3D.Balanced) {
            setQuality(3)
            setResolution(Resolution3D.P270)
            setFpsGoal(20)
        } else {
            // (quality 3: quality 4's exact shadows make moving 4 times slower at 1080p)
            setQuality(3)
            setResolution(Resolution3D.P1080)
            setFpsGoal(15)
        }
        setSharpWhenStill(true)
        setMaxFps(0)
    }

    /** True when the screen is 1920x1080 or bigger. */
    //% block="3D screen is HD" blockId=arcade3d_is_hd
    //% group="Graphics" weight=59
    export function screenIsHD(): boolean {
        return SCREEN_W >= 1920 && SCREEN_H >= 1080
    }

    // the nearest size at or below this that fits the screen evenly
    function fitPixel(size: number): number {
        while (size > 1 && (SCREEN_W % size != 0 || SCREEN_H % size != 0)) size--
        return size
    }

    let depthBuffers: number[][] = []
    let faceBuffers: Buffer[] = []

    // draws with this pixel size from the next picture on (buffers are kept for each size)
    function usePixels(size: number) {
        if (size == px) return
        depthBuffers[px] = depth
        faceBuffers[px] = faceIds
        px = size
        RW = Math.idiv(SCREEN_W, px)
        RH = Math.idiv(SCREEN_H, px)
        depth = depthBuffers[px] || null
        faceIds = faceBuffers[px] || null
        if (px == 1) pic = framebuffer
        else {
            if (!picCache[px]) picCache[px] = image.create(RW, RH)
            pic = picCache[px]
        }
        pic.fill(0)
        framebuffer.fill(0)
        changed = true
    }

    /**
     * Only draw blocks up to this many blocks away. Less is faster.
     * 0 draws everything. Try 24 on a console.
     */
    //% block="3D view distance $blocks blocks" blockId=arcade3d_view_distance
    //% blocks.defl=24
    //% group="Speed and problems" weight=95
    export function setViewDistance(blocks: number) {
        viewFar = Math.max(0, blocks)
        changed = true
    }

    /** How big one 3D pixel is now (1 = every screen pixel). With an FPS goal it can be bigger than the size you set. */
    //% block="3D pixel size now" blockId=arcade3d_pixel_now
    //% group="Graphics" weight=60
    export function pixelSize(): number {
        return px
    }

    // ==================================================
    // GRAPHICS: FRAMES PER SECOND
    // ==================================================

    let targetFps = 0           // 0: always the pixel size you set
    let autoMaxPx = 4           // the FPS goal never draws pixels bigger than this
    let basePx = 1              // the pixel size you set
    let sharpWhenStill = true
    let movePx = 0              // the pixel size the FPS goal used before the view stopped
    let stillSince = 0          // when the picture stopped changing (0: it is changing)
    let renderMs = 0            // how long one picture takes (smoothed)
    let gapMs = 0               // time between two pictures (smoothed)
    let lastRenderAt = 0
    let autoWait = 0            // pictures to wait before the next pixel size change
    let showFps = false
    let fpsDrawerAdded = false

    /**
     * A goal for frames per second. When the picture can't keep up, the 3D
     * pixels get bigger (faster); when it can, they get sharp again. They are
     * never smaller than "3D pixel size". 0 turns it off.
     * @param fps frames per second, eg: 30
     * @param biggest the biggest pixels it may use, eg: 4
     */
    //% block="3D frames per second goal $fps || biggest pixels $biggest" blockId=arcade3d_fps_goal
    //% fps.min=0 fps.max=60 fps.defl=30 biggest.min=0 biggest.max=12 biggest.defl=0
    //% group="Graphics" weight=110
    export function setFpsGoal(fps: number, biggest: number = 0) {
        fps = Math.max(0, Math.min(120, Math.round(fps)))
        // 0: for the screen (while moving, never smaller than about 240 wide: bigger pixels look bad)
        autoMaxPx = biggest > 0 ? clamp(Math.round(biggest), 1, 12) : clamp(Math.max(2, Math.idiv(SCREEN_W, 240)), 1, 12)
        if (fps == targetFps) return
        targetFps = fps
        autoWait = 0
        movePx = 0
        forgetMeasurements()
        if (!targetFps) usePixels(basePx)
        // start with big pixels: the first picture is never a slow sharp one (a 1080p picture
        // takes seconds); it only goes sharper when that is fast enough
        else if (px == basePx && fitPixel(autoMaxPx) > basePx) usePixels(fitPixel(autoMaxPx))
    }

    /** With an FPS goal: when nothing moves, draw one sharp picture (the size you set). */
    //% block="3D sharp picture when still $on" blockId=arcade3d_sharp_still
    //% on.shadow=toggleOnOff on.defl=true
    //% group="Graphics" weight=108
    export function setSharpWhenStill(on: boolean) {
        sharpWhenStill = on
    }

    /** The most pictures per second (fewer saves time for the game). 0: as many as it can. */
    //% block="3D most frames per second $fps" blockId=arcade3d_max_fps
    //% fps.min=0 fps.max=60 fps.defl=30
    //% group="Graphics" weight=106
    export function setMaxFps(fps: number) {
        frameTime = fps <= 0 ? 0 : Math.round(1000 / fps)
    }

    /** Shows frames per second and the 3D picture size in a corner. */
    //% block="3D show FPS $on" blockId=arcade3d_show_fps
    //% on.shadow=toggleOnOff on.defl=true
    //% group="Graphics" weight=104
    export function setShowFps(on: boolean) {
        showFps = on
        if (on && !fpsDrawerAdded) {
            fpsDrawerAdded = true
            scene.createRenderable(250, function (target: Image, camera: scene.Camera) {
                if (!showFps || mode != RenderMode.ThreeD) return
                let f = SCREEN_W >= 320 ? image.doubledFont(image.font8) : image.font8
                if (SCREEN_W >= 960) f = image.doubledFont(f)
                const text = framesPerSecond() + " fps " + RW + "x" + RH
                const h = f.charHeight + 2
                target.fillRect(0, SCREEN_H - h, text.length * f.charWidth + 4, h, 15)
                target.print(text, 2, SCREEN_H - h + 1, 5, f)
            })
        }
    }

    /** Pictures per second, while the picture changes. */
    //% block="3D FPS" blockId=arcade3d_fps
    //% group="Graphics" weight=62
    export function framesPerSecond(): number {
        if (!gapMs || game.runtime() - lastRenderAt > 1000) return 0
        return Math.round(1000 / gapMs)
    }

    /** How many milliseconds one 3D picture takes to draw. */
    //% block="3D time per picture (ms)" blockId=arcade3d_render_ms
    //% group="Graphics" weight=61
    export function renderTime(): number {
        return Math.round(renderMs)
    }

    // measured time per frame and per picture for each pixel size (index = size)
    let gapAt: number[] = []
    let renderAt: number[] = []
    let countAt: number[] = []  // how many frames were measured at each size
    let skipNext = 0            // the first picture after a size change is slow (buffers): not measured
    let meshRebuilt = false     // this picture also rebuilt part of the world (slow, not typical)
    let sinceForget = 0

    function forgetMeasurements() {
        gapAt = []
        renderAt = []
        countAt = []
        // after a settings change the world is rebuilt over the next frames: not typical
        skipNext = 10
    }

    // the time one frame would take with pixel size p: measured, or worked out from the
    // size in use (measured: a picture costs about 1/size, because the sky, fog and the
    // rest of the frame do not shrink with the pixels)
    function predictGap(p: number): number {
        if (gapAt[p] && (countAt[p] || 0) >= 3) return gapAt[p]
        const g = gapAt[px] || 0, r3 = renderAt[px] || 0
        const picture = r3 * px / p
        // smaller pixels: the frame takes at least as long as now, longer if the picture gets
        // longer than the frame (frames are often paced by the rest of the game, not the picture)
        if (p < px) return Math.max(g, picture + 0.2 * Math.max(0, g - r3))
        return Math.max(0, g - r3) + picture
    }

    // one picture from the engine's own loop, timed for the FPS goal
    function timedRender(adjust: boolean) {
        const t = control.millis()
        render()
        const now = control.millis()
        const ms = now - t
        if (!adjust) return
        // the first frames after a pause are not typical (menus, loading): not measured
        if (!lastRenderAt || now - lastRenderAt > 300) skipNext = Math.max(skipNext, 2)
        const gap = lastRenderAt && now - lastRenderAt < 1000 ? now - lastRenderAt : 0
        lastRenderAt = now
        // a picture that rebuilt blocks (you placed or removed some) is slow once: not counted
        if (meshRebuilt) { meshRebuilt = false; return }
        // far too slow (one picture takes 3 frames of the goal or more): don't wait to
        // measure, go straight to pixels that should be fast enough
        if (targetFps > 0 && ms > 3000 / targetFps && px < autoMaxPx) {
            let p = px
            while (p < autoMaxPx && ms * px / p > 700 / targetFps) p++
            while (p > px && fitPixel(p) != p) p--
            if (p == px) p = autoMaxPx
            usePixels(fitPixel(p))
            skipNext = 1
            autoWait = 2
            return
        }
        if (skipNext > 0) { skipNext--; return }
        renderMs = renderMs ? renderMs * 0.6 + ms * 0.4 : ms
        if (gap) gapMs = gapMs ? gapMs * 0.6 + gap * 0.4 : gap
        renderAt[px] = renderAt[px] ? renderAt[px] * 0.5 + ms * 0.5 : ms
        if (gap) {
            gapAt[px] = gapAt[px] ? gapAt[px] * 0.5 + gap * 0.5 : gap
            countAt[px] = (countAt[px] || 0) + 1
        }
        // decide only from a few real measurements (of the sharp size too)
        if (targetFps <= 0 || (countAt[px] || 0) < 3) return
        // the scene changes: now and then measure the other sizes again
        // (the sharp size and the size in use are kept, to compare with)
        if (++sinceForget > 600) {
            sinceForget = 0
            const g = gapAt[px], r3 = renderAt[px], c = countAt[px]
            const gb = gapAt[basePx], rb = renderAt[basePx], cb = countAt[basePx]
            forgetMeasurements()
            skipNext = 0
            gapAt[px] = g; renderAt[px] = r3; countAt[px] = c
            gapAt[basePx] = gb; renderAt[basePx] = rb; countAt[basePx] = cb
        }
        if (autoWait > 0) { autoWait--; return }
        const budget = 1000 / targetFps
        // the smallest pixel size that reaches the goal. Going sharper needs a clear margin,
        // so it does not flip back and forth.
        let pick = 0, bestP = basePx, bestG = 1e9
        for (let p = basePx; p <= autoMaxPx; p++) {
            if (fitPixel(p) != p) continue
            const g = predictGap(p)
            if (g < bestG) { bestG = g; bestP = p }
            if (!pick && g <= budget * (p < px ? 0.85 : 1.05)) pick = p
        }
        // nothing reaches the goal: bigger pixels only if they make it much faster (at least
        // 1.4 times the frames); if the rest of the game is the slow part, stay sharp
        if (!pick) pick = bestG * 1.4 < predictGap(basePx) ? bestP : basePx
        if (pick != px) {
            // one step at a time, so the picture changes gently
            let step = px
            if (pick > px) { step = px + 1; while (step < pick && fitPixel(step) != step) step++ }
            else { step = px - 1; while (step > pick && fitPixel(step) != step) step-- }
            usePixels(step)
            skipNext = 1
            autoWait = 3
        }
    }

    // the engine's loop: draws when something changed; sharp again when the view stops
    function engineFrame() {
        if (!running || mode != RenderMode.ThreeD) return
        updateDay()
        if (changed) {
            stillSince = 0
            if (movePx && targetFps > 0) { usePixels(movePx); movePx = 0; skipNext = 1 }
            timedRender(true)
            return
        }
        if (targetFps > 0 && sharpWhenStill && px > basePx) {
            if (!stillSince) stillSince = game.runtime()
            else if (game.runtime() - stillSince > 150) {
                movePx = px
                usePixels(basePx)
                timedRender(false)
                stillSince = 0
            }
        }
    }

    /** How far the 3D world is drawn (0: everything). */
    export function viewDistance(): number {
        return viewFar
    }

    function clamp(value: number, low: number, high: number): number {
        return Math.max(low, Math.min(high, value))
    }

    function bucketOf(a: number, b: number, c: number): number {
        return ((a >> 3) * 31 + (b >> 3) * 17 + (c >> 3) * 7) & 255
    }

    function resetChunks() {
        chunks = []
        for (let i = 0; i < 256; i++) buckets[i] = []
        lastChunk = null
    }

    function lookup(x: number, y: number, z: number, create: boolean): Chunk {
        let a = (Math.floor(x) >> 3) << 3
        let b = (Math.floor(y) >> 3) << 3
        let c = (Math.floor(z) >> 3) << 3
        if (lastChunk && lastChunk.x == a && lastChunk.y == b && lastChunk.z == c) return lastChunk
        let list = buckets[bucketOf(a, b, c)]
        for (let part of list) {
            if (part.x == a && part.y == b && part.z == c) {
                lastChunk = part
                return part
            }
        }
        if (!create) return null
        lastChunk = new Chunk(a, b, c)
        chunks.push(lastChunk)
        list.push(lastChunk)
        return lastChunk
    }

    function offset(p: Chunk, x: number, y: number, z: number): number {
        return Math.floor(x) - p.x + 8 * (Math.floor(y) - p.y) + 64 * (Math.floor(z) - p.z)
    }

    function readBlock(x: number, y: number, z: number): number {
        let p = lookup(x, y, z, false)
        if (!p) return AIR
        return ids[p.cells[offset(p, x, y, z)]]
    }

    function writeBlock(x: number, y: number, z: number, material: number) {
        let id = Math.max(0, Math.floor(material))
        let s = slot(id)
        if (s > 255) {
            problem("Too many different materials (the most is 255).")
            return
        }
        let p = lookup(x, y, z, s > 0)
        if (!p) return
        let i = offset(p, x, y, z)
        if (p.cells[i] == s) return
        let delta = s == 0 ? -1 : (p.cells[i] == 0 ? 1 : 0)
        p.cells[i] = s
        voxelCount += delta
        p.count += delta
        p.dirty = true
        // a block on a chunk's edge also changes its neighbour's faces
        let fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z)
        let lx = fx - p.x, ly = fy - p.y, lz = fz - p.z
        if (p.count == 0) {
            chunks.removeElement(p)
            buckets[bucketOf(p.x, p.y, p.z)].removeElement(p)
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

    //% block="empty 3D world"
    //% blockId=arcade3d_create_world
    //% group="World"
    export function createWorld() {
        emptyWorld()
    }

    // The blocks go, and so does everything that remembers them: parts,
    // the tilemap build and the highest block (used by shadows).
    function emptyWorld() {
        clearMovingBlocks()
        resetChunks()
        voxelCount = 0
        worldTop = -100000
        tmCols = 0
        tmRows = 0
        tmData = null
        forgetParts()
        forgetSmooths()
        dirty = true
        changed = true
    }

    //% block="clear 3D world"
    //% blockId=arcade3d_clear_world
    //% group="World"
    export function clearWorld() {
        emptyWorld()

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

    // a material's own colour: the first of its shades, if it has them
    function baseColor(material: number): number {
        const ramp = materialRamps[slot(material)]
        if (ramp && ramp.length > 0) return ramp[0]
        return getMaterialColor(material)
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
    //% advanced=true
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
    //% advanced=true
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
    //% advanced=true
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
    //% advanced=true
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
    //% advanced=true
    //% blockId=arcade3d_render_all group="Rendering"
    export function clearRenderBox() {
        changed = true
        boxOn = false
    }

    /** Screen rectangle [minX, minY, maxX, maxY] the last render drew into (maxX < minX if nothing). */
    //% block="last render bounds"
    //% blockId=arcade3d_drawn_bounds
    //% advanced=true
    //% group="Rendering"
    export function drawnBounds(): number[] {
        if (boundMaxX < boundMinX) return [boundMinX * px, boundMinY * px, -1, -1]
        return [boundMinX * px, boundMinY * px, (boundMaxX + 1) * px - 1, (boundMaxY + 1) * px - 1]
    }

    //% block="set material $material texture to $style"
    //% material.shadow=arcade3d_material
    //% blockId=arcade3d_material_texture
    //% advanced=true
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
    //% advanced=true
    //% blockId=arcade3d_tile_image group="Textures"
    //% tile.shadow=screen_image_picker
    export function setTextureImage(material: number, tile: Image) {
        tiles[slot(material)] = tile
        changed = true
    }

    //% block="set material $material texture scale to $scale"
    //% material.shadow=arcade3d_material
    //% blockId=arcade3d_texture_scale
    //% advanced=true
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
    let yawC = 1, yawS = 0, pitC = 1, pitS = 0, zoom = 100, rzoom = 100

    function prepareCamera() {
        yawC = Math.cos(cameraYaw)
        yawS = Math.sin(cameraYaw)
        pitC = Math.cos(cameraPitch)
        pitS = Math.sin(cameraPitch)
        zoom = FOCAL_LENGTH * fieldOfView
        // the rasterizer works in its own (maybe smaller) pixels
        rzoom = zoom / px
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
    //% advanced=true
    //% group="Camera"
    export function setCameraPosition(x: number, y: number, z: number) {
        if (x == cameraX && y == cameraY && z == cameraZ) return
        changed = true
        cameraX = x
        cameraY = y
        cameraZ = z
    }

    //% block="set camera rotation yaw $yaw pitch $pitch"
    //% blockId=arcade3d_camera_rotation
    //% advanced=true
    //% group="Camera"
    export function setCameraRotation(yaw: number, pitch: number) {
        pitch = clamp(pitch, -1.4, 1.4)
        if (yaw == cameraYaw && pitch == cameraPitch) return
        changed = true
        cameraYaw = yaw
        cameraPitch = pitch
    }

    //% block="move camera forward $forward sideways $sideways vertical $vertical"
    //% blockId=arcade3d_camera_move
    //% advanced=true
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
    //% advanced=true
    //% group="Camera"
    export function setFieldOfView(value: number) {
        changed = true
        fieldOfView = clamp(value, 0.3, 2)
    }

    // ==================================================
    // DEPTH BUFFER
    // ==================================================

    function clearDepthBuffer() {
        if (!depth || depth.length != RW * RH) {
            depth = []
            for (let i = 0; i < RW * RH; i++) depth.push(0)
        }
        depthStamp += 65536
        if (outlineOn) {
            if (!faceIds || faceIds.length != RW * RH) faceIds = control.createBuffer(RW * RH)
            else faceIds.fill(0)
            if (neonOn && (!neonBuf || neonBuf.length != RW * RH)) neonBuf = control.createBuffer(RW * RH)
        }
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
    // how dark each corner is (soft corner shadows), used when aoFace is on
    let cW = [0, 0, 0, 0]
    let aoFace = false
    // how much lighter each corner is (shine and lamps), used when glowFace is on:
    // 1 = one shade lighter everywhere, 2 = two shades
    let cH = [0, 0, 0, 0]
    let glowFace = false
    // a shadow on whatever is already drawn: pixels get darker (things' shadows)
    let decal = false
    let decalTwice = false
    // the neon colour of the face being drawn (-1: its own colour)
    let faceNeon = -1
    let neonBuf: Buffer = null      // the neon colour of each pixel, for neon outlines
    let vectorLook = false
    // pictures in a deep shadow: this share of pixels is one shade darker
    let dimMix = 0
    // corners as the camera sees them, and after cutting
    let eX = [0, 0, 0, 0], eY = [0, 0, 0, 0], eZ = [0, 0, 0, 0]
    let sX = [0, 0, 0, 0, 0, 0], sY = [0, 0, 0, 0, 0, 0], sI = [0, 0, 0, 0, 0, 0], sU = [0, 0, 0, 0, 0, 0], sV = [0, 0, 0, 0, 0, 0], sW = [0, 0, 0, 0, 0, 0], sH = [0, 0, 0, 0, 0, 0]
    let spanL: number[] = []
    let spanR: number[] = []
    for (let i = 0; i < SCREEN_H; i++) {
        spanL.push(0)
        spanR.push(0)
    }
    // a little too wide, so that there are no holes between neighbours
    const SEAM = 0.06

    function fillQuad(color: number) {
        // neon outlines take the face's own colour; the vector look draws faces almost black
        let nc = faceNeon >= 0 ? faceNeon : color
        faceNeon = -1
        if (vectorLook && !decal && !cutout) {
            color = darkOf[darkOf[darkOf[color]]]
            activeTile = null
            activeTexture = TextureStyle.Solid
            smoothRamp = null
            shadeMix = 0
            aoFace = false
            glowFace = false
        }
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
        // fog: none, all of it, or changing across this face
        fogMode = 0
        if (fogOn) {
            let zmin = Math.max(NEAR_PLANE, Math.min(Math.min(eZ[0], eZ[1]), Math.min(eZ[2], eZ[3])))
            let zmax = Math.max(Math.max(eZ[0], eZ[1]), Math.max(eZ[2], eZ[3]))
            if (zmin >= fogFar) {
                if (!cutout) {
                    activeTile = null
                    smoothRamp = null
                    color = fogColor
                    shadeMix = 0
                    activeTexture = TextureStyle.Solid
                }
            } else if (zmax > fogNear) fogMode = 1
        }
        let n = 0
        let x0 = 100000, x1 = -100000, y0 = 100000, y1 = -100000
        for (let i = 0; i < 4; i++) {
            let k = (i + 3) & 3
            let za = eZ[k], zb = eZ[i]
            if (near > 0 && (za >= NEAR_PLANE) != (zb >= NEAR_PLANE)) {
                let t = (NEAR_PLANE - za) / (zb - za)
                let iz = 1 / NEAR_PLANE
                sX[n] = RW / 2 + (eX[k] + (eX[i] - eX[k]) * t) * rzoom * iz
                sY[n] = RH / 2 - (eY[k] + (eY[i] - eY[k]) * t) * rzoom * iz
                sI[n] = iz
                sU[n] = (cU[k] + (cU[i] - cU[k]) * t) * iz
                sV[n] = (cV[k] + (cV[i] - cV[k]) * t) * iz
                sW[n] = (cW[k] + (cW[i] - cW[k]) * t) * iz
                sH[n] = (cH[k] + (cH[i] - cH[k]) * t) * iz
                n++
            }
            if (zb >= NEAR_PLANE) {
                let iz = 1 / zb
                sX[n] = RW / 2 + eX[i] * rzoom * iz
                sY[n] = RH / 2 - eY[i] * rzoom * iz
                sI[n] = iz
                sU[n] = cU[i] * iz
                sV[n] = cV[i] * iz
                sW[n] = cW[i] * iz
                sH[n] = cH[i] * iz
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
        if (n < 3 || x1 < 0 || x0 > RW || y1 < 0 || y0 > RH) return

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
        let ic = sI[0] - ix * ox - iy * oy
        let dz = Math.round(ix * (DEPTH_SCALE * DEPTH_FIX))

        let top = Math.max(0, Math.ceil(y0 - 0.5 - SEAM)), low = Math.min(RH - 1, Math.floor(y1 - 0.5 + SEAM))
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
        let wide0 = Math.max(0, Math.floor(x0)), wide1 = Math.min(RW - 1, Math.ceil(x1))
        if (wide0 < boundMinX) boundMinX = wide0
        if (wide1 > boundMaxX) boundMaxX = wide1

        let plain = activeTexture == TextureStyle.Solid && !activeTile
        let ids = outlineOn ? faceIds : null
        let nb = outlineOn && neonOn ? neonBuf : null
        if (decal) {
            // a shadow: whatever is already there gets darker (once: the depth is taken)
            const twice = decalTwice
            for (let y = top; y <= low; y++) {
                let l = Math.ceil(spanL[y] - 0.5 - SEAM), r = Math.floor(spanR[y] - 0.5 + SEAM)
                if (l < 0) l = 0
                if (r >= RW) r = RW - 1
                if (l > r) continue
                let at = y * RW + l
                let z = Math.round((ix * (l + 0.5) + iy * (y + 0.5) + ic) * (DEPTH_SCALE * DEPTH_FIX))
                for (let x = l; x <= r; x++) {
                    let q = z >> 6
                    if (q + depthStamp > depth[at]) {
                        let old = pic.getPixel(x, y)
                        if (old > 0) {
                            old = darkOf[old]
                            if (twice) old = darkOf[old]
                            pic.setPixel(x, y, old)
                            depth[at] = q + depthStamp
                        }
                    }
                    at++
                    z += dz
                }
            }
            return
        }
        let dep = depth, st = depthStamp
        let fid = faceId
        let ramp = smoothRamp
        let ao = aoFace
        let gl = glowFace
        let dim = plain ? 0 : dimMix
        if (plain && shadeMix <= 0 && fogMode == 0 && !ramp && !ao && !gl) {
            for (let y = top; y <= low; y++) {
                let l = Math.ceil(spanL[y] - 0.5 - SEAM), r = Math.floor(spanR[y] - 0.5 + SEAM)
                if (l < 0) l = 0
                if (r >= RW) r = RW - 1
                if (l > r) continue
                let at = y * RW + l
                // depth in whole numbers: no decimal maths in this loop
                let z = Math.round((ix * (l + 0.5) + iy * (y + 0.5) + ic) * (DEPTH_SCALE * DEPTH_FIX))
                let run = -1
                for (let x = l; x <= r; x++) {
                    let q = z >> 6
                    if (q + st > dep[at]) {
                        dep[at] = q + st
                        if (ids) ids[at] = fid
                        if (nb) nb[at] = nc
                        if (run < 0) run = x
                    } else if (run >= 0) {
                        pic.fillRect(run, y, x - run, 1, color)
                        run = -1
                    }
                    at++
                    z += dz
                }
                if (run >= 0) {
                    pic.fillRect(run, y, r - run + 1, 1, color)
                }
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
        let hx = 0, hy = 0, hc = 0
        if (gl) {
            qa = sH[best] - sH[0]
            qb = sH[best + 1] - sH[0]
            hx = (qa * by - qb * ay) / det
            hy = (ax * qb - bx * qa) / det
            hc = sH[0] - hx * ox - hy * oy
        }
        let wx = 0, wy = 0, wc = 0
        if (ao) {
            qa = sW[best] - sW[0]
            qb = sW[best + 1] - sW[0]
            wx = (qa * by - qb * ay) / det
            wy = (ax * qb - bx * qa) / det
            wc = sW[0] - wx * ox - wy * oy
        }
        let mix = plain ? shadeMix : 0
        let fogging = fogMode == 1
        let fogSpan = DEPTH_SCALE / (fogFar - fogNear)
        let dark = plain ? 0 : artMix
        let tile = activeTile
        let tw = tile ? tile.width : 1, th = tile ? tile.height : 1
        for (let y = top; y <= low; y++) {
            let l = Math.ceil(spanL[y] - 0.5 - SEAM), r = Math.floor(spanR[y] - 0.5 + SEAM)
            if (l < 0) l = 0
            if (r >= RW) r = RW - 1
            if (l > r) continue
            let at = y * RW + l
            let iz = ix * (l + 0.5) + iy * (y + 0.5) + ic
            let z = Math.round(iz * (DEPTH_SCALE * DEPTH_FIX))
            let uz = ux * (l + 0.5) + uy * (y + 0.5) + uc
            let vz = vx * (l + 0.5) + vy * (y + 0.5) + vc
            let wz = wx * (l + 0.5) + wy * (y + 0.5) + wc
            let hz = hx * (l + 0.5) + hy * (y + 0.5) + hc
            let row = (y & 3) << 2
            for (let x = l; x <= r; x++) {
                let q = z >> 6
                if (q + st > dep[at]) {
                    let col = color
                    if (tile) {
                        let u = uz / iz, v = vz / iz
                        if (cutout) {
                            col = tile.getPixel(u * tw, v * th)
                        } else {
                            u = tile.getPixel((u - Math.floor(u)) * tw, (v - Math.floor(v)) * th)
                            if (u > 0) col = u
                            if (dark > 0) if (BAYER[row + (x & 3)] < dark) col = artShadow
                        }
                    } else if (ramp) {
                        // brightness here, then the two nearest shades, dithered
                        let pos = (0.85 - uz / iz) * 2 * (ramp.length - 1)
                        if (pos < 0) pos = 0
                        let low = Math.floor(pos)
                        if (low >= ramp.length - 1) col = ramp[ramp.length - 1]
                        else col = BAYER[row + (x & 3)] < pos - low ? ramp[low + 1] : ramp[low]
                    } else if (plain) {
                        if (BAYER[row + (x & 3)] < mix) col = shadeAlt
                    } else {
                        col = texturePixel(color, uz / iz, vz / iz)
                        if (dark > 0) if (BAYER[row + (x & 3)] < dark) col = artShadow
                    }
                    // a picture in a deep shadow
                    if (dim > 0 && col > 0 && BAYER[row + (x & 3)] < dim) col = darkOf[col]
                    // soft corner shadow: one shade darker, more often near the corner
                    // (it fades out quickly away from the corner, so it stays in the crease)
                    if (ao && col > 0) {
                        const shadeAmount = (wz / iz - 0.1) * 1.5
                        const t = BAYER[row + (x & 3)]
                        // deep in a corner: two shades darker
                        if (t < shadeAmount - 0.75) col = darkOf[darkOf[col]]
                        else if (t < shadeAmount) col = darkOf[col]
                    }
                    // shine and lamps: lighter, more often where the light is strong
                    if (gl && col > 0) {
                        const g = hz / iz
                        const t = BAYER[row + (x & 3)]
                        if (t < g - 1) col = lightOf[lightOf[col]]
                        else if (t < g) col = lightOf[col]
                    }
                    if (col > 0) {
                        // fog thickens with distance: (distance - near) / (far - near)
                        if (fogging && BAYER[row + (x & 3)] < (DEPTH_SCALE / q - fogNear) * fogSpan / DEPTH_SCALE) col = fogColor
                        if (ids) ids[at] = fid
                        if (nb) nb[at] = nc
                        dep[at] = q + st
                        pic.setPixel(x, y, col)
                    }
                }
                at++
                z += dz
                iz += ix
                uz += ux
                vz += vx
                wz += wx
                hz += hx
            }
        }
    }

    // ==================================================
    // FOR THE EASY BLOCKS (these have no blocks themselves)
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
        faceId = idFromNormal(color)
        fillQuad(color)
    }

    // the outline around some points (x, z) on the ground, filled in
    const hullIdx: number[] = []
    export function _paintShadow(shadowPts: number[], n: number, y: number) {
        // the lowest point first, then the others by angle around it (gift wrapping)
        let start = 0
        for (let i = 1; i < n; i++)
            if (shadowPts[i * 2] < shadowPts[start * 2] || (shadowPts[i * 2] == shadowPts[start * 2] && shadowPts[i * 2 + 1] < shadowPts[start * 2 + 1])) start = i
        let count = 0
        let cur = start
        do {
            hullIdx[count++] = cur
            let next = (cur + 1) % n
            for (let i = 0; i < n; i++) {
                const ax = shadowPts[next * 2] - shadowPts[cur * 2], az = shadowPts[next * 2 + 1] - shadowPts[cur * 2 + 1]
                const bx = shadowPts[i * 2] - shadowPts[cur * 2], bz = shadowPts[i * 2 + 1] - shadowPts[cur * 2 + 1]
                const cross = ax * bz - az * bx
                if (cross < 0 || (cross == 0 && bx * bx + bz * bz > ax * ax + az * az)) next = i
            }
            cur = next
        } while (cur != start && count < n)
        if (count < 3) return
        decal = true
        decalTwice = shadowDark > 0.45
        // a fan of 4-corner pieces from the first point
        const x0 = shadowPts[hullIdx[0] * 2], z0 = shadowPts[hullIdx[0] * 2 + 1]
        for (let i = 1; i < count - 1; i += 2) {
            const i1 = hullIdx[i], i2 = hullIdx[i + 1], i3 = hullIdx[Math.min(i + 2, count - 1)]
            cX[0] = x0; cY[0] = y; cZ[0] = z0
            cX[1] = shadowPts[i1 * 2]; cY[1] = y; cZ[1] = shadowPts[i1 * 2 + 1]
            cX[2] = shadowPts[i2 * 2]; cY[2] = y; cZ[2] = shadowPts[i2 * 2 + 1]
            cX[3] = shadowPts[i3 * 2]; cY[3] = y; cZ[3] = shadowPts[i3 * 2 + 1]
            fillQuad(1)
        }
        decal = false
        decalTwice = false
    }


    // for the easy blocks' things: the light, as numbers
    // [sun x, y, z, ambient, sun strength, shadows on (1/0), things' shadows on (1/0), shine or lamps on (1/0)]
    const lightInfoOut = [0, 0, 0, 0, 0, 0, 0, 0]
    export function _lightInfo(): number[] {
        lightInfoOut[0] = sunX; lightInfoOut[1] = sunY; lightInfoOut[2] = sunZ
        lightInfoOut[3] = ambientLight; lightInfoOut[4] = directionalStrength
        lightInfoOut[5] = shadowsEnabled ? 1 : 0
        lightInfoOut[6] = thingShadows ? 1 : 0
        lightInfoOut[7] = shine > 0 || lampCount > 0 ? 1 : 0
        return lightInfoOut
    }

    // a face of a thing, with shine and lamps on it, and its own colour for neon lines
    export function _paintLitFace(p: number[], color: number, neon: number, nx: number, ny: number, nz: number, lit: boolean) {
        activeTexture = TextureStyle.Solid
        activeTile = null
        shadeMix = 0
        for (let i = 0; i < 4; i++) {
            cX[i] = p[i * 3]
            cY[i] = p[i * 3 + 1]
            cZ[i] = p[i * 3 + 2]
        }
        if (shine > 0 || lampCount > 0) glowFace = glowCorners(nx, ny, nz, lit, 0.9)
        faceId = idFromNormal(color)
        faceNeon = neon
        fillQuad(color)
        glowFace = false
    }

    // An outline id from which way a face looks and its colour: faces that
    // look the same way in the same colour get no line between them
    function idFromNormal(color: number): number {
        let ax = cX[1] - cX[0], ay = cY[1] - cY[0], az = cZ[1] - cZ[0]
        let bx = cX[3] - cX[0], by = cY[3] - cY[0], bz = cZ[3] - cZ[0]
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx
        let l = Math.sqrt(nx * nx + ny * ny + nz * nz)
        if (l < 0.000001) return 1 + color * 3
        let key = (Math.round(nx / l * 2) + 2) * 25 + (Math.round(ny / l * 2) + 2) * 5 + Math.round(nz / l * 2) + 2
        return 1 + (key * 5 + color * 3) % 254
    }

    /**
     * For smooth shapes: one flat face of 3 or 4 corners [x, y, z, ...] in a
     * material, lit by the sun from the direction it faces (nx, ny, nz:
     * pointing out, length 1). Faces with the same group number get no
     * outline between them.
     */
    export function paintShaded(p: number[], corners: number, material: number, nx: number, ny: number, nz: number, group: number, normals?: number[]) {
        for (let i = 0; i < 4; i++) {
            let k = i < corners ? i : corners - 1
            cX[i] = p[k * 3]
            cY[i] = p[k * 3 + 1]
            cZ[i] = p[k * 3 + 2]
            cU[i] = 0
            cV[i] = 0
        }
        // turned away from the camera?
        if (nx * (cameraX - cX[0]) + ny * (cameraY - cY[0]) + nz * (cameraZ - cZ[0]) <= 0) return
        let direct = Math.max(0, nx * sunX + ny * sunY + nz * sunZ)
        let brightness = ambientLight + direct * directionalStrength
        if (direct > 0 && shadowsEnabled) {
            // a shadow from the blocks? look from just outside the middle of the face
            let mx = 0, my = 0, mz = 0
            for (let i = 0; i < corners; i++) { mx += cX[i]; my += cY[i]; mz += cZ[i] }
            if (isVoxelShadowed(mx / corners + nx * 0.6, my / corners + ny * 0.6, mz / corners + nz * 0.6)) brightness = ambientLight * (1 - shadowDark)
        }
        let color = colorForLight(material, clamp(brightness, 0.1, 1))
        activeTexture = TextureStyle.Solid
        activeTile = null
        artMix = 0
        cutout = false
        faceId = 1 + (group * 37) % 254
        // smooth light: every corner has its own direction, so its own light
        let ramp = materialRamps[slot(material)]
        if (normals && ramp && ramp.length > 1 && smoothLight) {
            let shadowed = brightness < ambientLight + 0.0001 && direct > 0
            for (let i = 0; i < 4; i++) {
                let k = i < corners ? i : corners - 1
                let d2 = shadowed ? 0 : Math.max(0, normals[k * 3] * sunX + normals[k * 3 + 1] * sunY + normals[k * 3 + 2] * sunZ)
                cU[i] = clamp(shadowed ? brightness : ambientLight + d2 * directionalStrength, 0.05, 1)
            }
            smoothRamp = ramp
            shadeMix = 0
            fillQuad(color)
            smoothRamp = null
            return
        }
        fillQuad(color)
    }

    let smoothLight = true
    /** Round shapes fade smoothly from light to dark (instead of flat faces). */
    //% block="3D smooth light on round shapes $on" blockId=arcade3d_smooth_light
    //% on.shadow=toggleOnOff on.defl=true
    //% group="Graphics" weight=83
    export function setSmoothLight(on: boolean) {
        smoothLight = on
        changed = true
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
        faceId = idFromNormal(1)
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

        lastLit = direct > 0.05
        if (direct > 0 && (knownShadow < 0 ? isVoxelShadowed(x, y, z) : knownShadow == 1)) {
            brightness = ambientLight * (1 - shadowDark)
            lastLit = false
        }

        brightness = clamp(brightness, 0.1, 1)
        lastBrightness = brightness
        artMix = materialArtShade[slot(material)] ? clamp((0.85 - brightness) / 0.5, 0, 1) * 0.35 : 0
        return colorForLight(material, brightness)
    }

    // How shiny a material is (highlights): metal, water and glass the most
    function shininess(material: number): number {
        if (material == METAL) return 1.4
        if (material == WATER) return 1.6
        if (material == GLASS) return 1.5
        if (material == SNOW) return 0.8
        if (material == GRASS || material == DIRT || material == LEAVES || material == SAND) return 0.12
        return 0.6
    }

    // How much lighter a point of a face is (0 = not, 1 = a shade, 2 = two shades):
    // the sun reflecting towards the camera (it moves when you look around),
    // and every lamp near it
    function glowAt(x: number, y: number, z: number, nx: number, ny: number, nz: number, lit: boolean, shiny: number): number {
        let g = 0
        if (shine > 0 && lit) {
            let vx = cameraX - x, vy = cameraY - y, vz = cameraZ - z
            let vl = Math.sqrt(vx * vx + vy * vy + vz * vz)
            if (vl > 0.0001) {
                let hx = vx / vl + sunX, hy = vy / vl + sunY, hz = vz / vl + sunZ
                let hl = Math.sqrt(hx * hx + hy * hy + hz * hz)
                let d = hl > 0.0001 ? (nx * hx + ny * hy + nz * hz) / hl : 0
                if (d > 0.85) {
                    let p = d * d
                    p *= p; p *= p; p *= p; p *= p; p *= p  // d to the 64th: a small, bright spot
                    g += p * shine * shiny * 2.4
                }
            }
        }
        for (let i = 0; i < lampX.length; i++) {
            const r = lampR[i]
            if (r <= 0 || lampP[i] <= 0) continue
            const dx = lampX[i] - x, dy = lampY[i] - y, dz = lampZ[i] - z
            const d2 = dx * dx + dy * dy + dz * dz
            if (d2 >= r * r) continue
            const d = Math.sqrt(d2)
            let f = 1 - d / r
            f *= f
            const facing = d > 0.0001 ? (nx * dx + ny * dy + nz * dz) / d : 1
            if (facing > -0.2) g += f * lampP[i] * (0.35 + 0.65 * Math.max(0, facing)) * 2.2
        }
        return g > 1.8 ? 1.8 : g
    }

    // Sets the lightness of the 4 corners now in cX/cY/cZ; true if any are lit
    function glowCorners(nx: number, ny: number, nz: number, lit: boolean, shiny: number): boolean {
        let most = 0
        for (let i = 0; i < 4; i++) {
            const g = glowAt(cX[i], cY[i], cZ[i], nx, ny, nz, lit, shiny)
            cH[i] = g
            if (g > most) most = g
        }
        return most > 0.04
    }

    // The colour of a material at this brightness (0.1 to 1), with its shades
    function colorForLight(material: number, brightness: number): number {
        shadeMix = 0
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
    //% advanced=true
    //% group="Lighting"
    export function setAmbientLight(value: number) {
        lightVersion++
        changed = true
        ambientLight = clamp(value, 0, 1)
    }

    //% block="set directional light strength to $value"
    //% blockId=arcade3d_set_directional_strength
    //% advanced=true
    //% group="Lighting"
    export function setDirectionalLightStrength(value: number) {
        lightVersion++
        changed = true
        directionalStrength = clamp(value, 0, 1)
    }

    //% block="set sun direction x $x y $y z $z"
    //% blockId=arcade3d_set_sun_direction
    //% advanced=true
    //% group="Lighting"
    export function setSunDirection(
        x: number,
        y: number,
        z: number
    ) {
        lightVersion++
        sunVersion++
        if (exactShadows) for (let p of chunks) p.dirty = true
        changed = true
        let length = Math.sqrt(x * x + y * y + z * z)

        if (length > 0) {
            sunX = x / length
            sunY = y / length
            sunZ = z / length
        }
    }

    // The sun moves a little: the light changes at once, the shadows follow
    // over the next pictures (a few parts of the world at a time)
    function moveSun(x: number, y: number, z: number) {
        let length = Math.sqrt(x * x + y * y + z * z)
        if (length <= 0) return
        sunX = x / length
        sunY = y / length
        sunZ = z / length
        lightVersion++
        sunVersion++
        changed = true
    }

    // ---------------- DAY AND NIGHT ----------------
    // sky colours [top, horizon] at night, at sunrise/sunset and by day
    function applyTimeOfDay(instant: boolean) {
        const a = (dayClock - 0.25) * 2 * Math.PI       // 0 at sunrise, PI at sunset
        const high = Math.sin(a)                         // -1 midnight, 1 noon
        const day = clamp(high * 3 + 0.15, 0, 1)         // how much daylight
        const edge = clamp(1 - Math.abs(high) * 4, 0, 1) // near sunrise or sunset
        // the sun by day, the moon by night (from the other side, dimmer)
        let sx = Math.cos(a), sy = Math.abs(high), sz = 0.4
        if (high < 0) sx = -sx
        if (sy < 0.12) sy = 0.12
        if (instant) setSunDirection(sx, sy, sz)
        else moveSun(sx, sy, sz)
        directionalStrength = 0.18 + 0.52 * day
        ambientLight = 0.14 + 0.28 * day
        // the sky: night, then red-orange at the edge of day, then blue
        if (day < 0.2) setSky(15, 8)
        else if (edge > 0.5) setSky(8, high > 0 && dayClock < 0.5 ? 3 : 4, 9)
        else setSky(8, 1, 9)
        if (fogOn) fogColor = skyLow
    }

    function updateDay() {
        if (dayLength <= 0) return
        const now = game.runtime()
        if (now < dayNext) return
        // 10 times a second is smooth enough for the sun, and keeps the work down
        const dt = (now - dayLast) / 1000
        dayLast = now
        dayNext = now + 100
        if (dt > 1) return
        dayClock = (dayClock + dt / dayLength) % 1
        applyTimeOfDay(false)
    }

    //% block="block shadows $enabled"
    //% blockId=arcade3d_set_shadows
    //% advanced=true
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
                // (the far edges are only needed for the soft corner shadows)
                let edge = cornerShade <= 0 && (z < 0 || z > 7) && (y < 0 || y > 7)
                for (let x = -1; x < 9; x++) {
                    if (edge) pad[i] = 0
                    else if (inside && x >= 0 && x < 8) pad[i] = ids[cells[x + 8 * y + 64 * z]]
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

        faceId = 1 + (face * 41 + slot(material) * 7) % 254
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
                    if (face == INSIDE) face = AIR
                    if (face != AIR) {
                        let front = at + sign * strideN
                        let next = pad[front]
                        if (next != AIR && next != INSIDE) face = AIR
                        else {
                            any = true
                            // blocks in the shadow do not merge with sunny ones
                            face *= 2
                            if (sunny) {
                                let a = slice + sign * 0.01, b = u + uMin + 0.5, c = v + vMin + 0.5
                                if (axis == 0 ? isVoxelShadowed(a, b, c) : (axis == 1 ? isVoxelShadowed(c, a, b) : isVoxelShadowed(b, c, a))) face++
                            }
                            // soft corner shadows: blocks in front of the face
                            // next to each corner (sides and the diagonal)
                            face *= 256
                            if (cornerShade > 0) {
                                let su = pad[front - strideU] != AIR ? 1 : 0, au = pad[front + strideU] != AIR ? 1 : 0
                                let sv = pad[front - strideV] != AIR ? 1 : 0, av = pad[front + strideV] != AIR ? 1 : 0
                                let l0 = su && sv ? 3 : su + sv + (pad[front - strideU - strideV] != AIR ? 1 : 0)
                                let l1 = au && sv ? 3 : au + sv + (pad[front + strideU - strideV] != AIR ? 1 : 0)
                                let l2 = au && av ? 3 : au + av + (pad[front + strideU + strideV] != AIR ? 1 : 0)
                                let l3 = su && av ? 3 : su + av + (pad[front - strideU + strideV] != AIR ? 1 : 0)
                                face += l0 | (l1 << 2) | (l2 << 4) | (l3 << 6)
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
                    out.push(material >> 9)
                    out.push(exactShadows ? (material >> 8) & 1 : -1)
                    out.push(material & 255)
                }
            }
        }
    }

    function renderGreedyWorld() {
        // the sun moved a little (day and night): a few parts of the world get
        // their shadows made again each picture, so they follow it smoothly
        let following: Chunk[] = []
        if (exactShadows) {
            for (let p of chunks) {
                if (p.dirty || p.sunVersion == sunVersion) continue
                p.dirty = true
                following.push(p)
                if (following.length >= shadowRefresh) break
            }
        }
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
            p.sunVersion = sunVersion
            // (following the sun is every picture's work: it does not count as a rebuild)
            if (following.indexOf(p) < 0) meshRebuilt = true
        }
        // more shadows still to catch up with the sun: draw again next time
        if (following.length >= shadowRefresh) changed = true
        dirty = false
        for (let p of chunks) {
            if (boxOn && (p.x > boxX2 || p.x + 7 < boxX1 || p.y > boxY2 || p.y + 7 < boxY1 || p.z > boxZ2 || p.z + 7 < boxZ1)) continue
            // is the ball around this chunk outside of the picture?
            let dx = p.x + 4 - cameraX, dy = p.y + 4 - cameraY, dz = p.z + 4 - cameraZ
            let flat = dx * yawS + dz * yawC
            let deep = dy * pitS + flat * pitC
            if (deep < -7) continue
            if (viewFar > 0 && deep > viewFar + 7) continue
            let side = dx * yawC - dz * yawS
            let wideX = (deep > 0 ? deep : 0) * SCREEN_W / 2 / zoom + 7 * (1 + SCREEN_W / 2 / zoom)
            if (side > wideX || side < -wideX) continue
            let m = p.mesh
            if (p.lookVersion != lightVersion) {
                p.lookVersion = lightVersion
                p.looks = []
                for (let i = 0; i < m.length; i += 10) lookAt(m, i, p.looks)
            }
            let look = p.looks
            let k = -LOOK_SIZE
            for (let i = 0; i < m.length; i += 10) {
                k += LOOK_SIZE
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
                dimMix = look[k + 8]
                faceId = 1 + ((axis * 2 + (m[i + 1] > 0 ? 1 : 0)) * 41 + s * 7) % 254
                setFaceCorners(axis, plane, u, v, u2, v2)
                // soft corner shadows: how dark each corner is
                let sig = m[i + 9]
                let w0 = 0, w1 = 0, w2 = 0, w3 = 0
                if (sig) {
                    w0 = AO_AMOUNT[sig & 3]
                    w1 = AO_AMOUNT[(sig >> 2) & 3]
                    w2 = AO_AMOUNT[(sig >> 4) & 3]
                    w3 = AO_AMOUNT[(sig >> 6) & 3]
                }
                // shine and lamps: how much lighter each corner is
                let glow = false
                const sign = m[i + 1]
                const fnx = axis == 0 ? sign : 0, fny = axis == 1 ? sign : 0, fnz = axis == 2 ? sign : 0
                const lit = look[k + 9] == 1
                const shiny = shininess(m[i + 7])
                if ((shine > 0 && lit) || lampCount > 0) glow = glowCorners(fnx, fny, fnz, lit, shiny)
                const color = look[k]
                const neon = look[k + 10]
                // a big face with light on it is lit in pieces of 2 blocks, so a
                // lamp makes a round pool and a highlight is a spot, not a stripe
                if (glow && fineLight && (m[i + 5] > 2 || m[i + 6] > 2)) {
                    const sa = shadeMix, sb = shadeAlt, am = artMix, dm = dimMix
                    const at0 = activeTile, tx0 = activeTexture
                    for (let cu = u; cu < u2; cu += 2) {
                        const cu2 = Math.min(u2, cu + 2)
                        for (let cv = v; cv < v2; cv += 2) {
                            const cv2 = Math.min(v2, cv + 2)
                            setFaceCorners(axis, plane, cu, cv, cu2, cv2)
                            shadeMix = sa; shadeAlt = sb; artMix = am; dimMix = dm
                            activeTile = at0; activeTexture = tx0
                            if (sig) {
                                // the corner shadows of the whole face, carried over to this piece
                                const a0 = (cu - u) / (u2 - u), a1 = (cu2 - u) / (u2 - u)
                                const b0 = (cv - v) / (v2 - v), b1 = (cv2 - v) / (v2 - v)
                                cW[0] = blend4(w0, w1, w2, w3, a0, b0)
                                cW[1] = blend4(w0, w1, w2, w3, a1, b0)
                                cW[2] = blend4(w0, w1, w2, w3, a1, b1)
                                cW[3] = blend4(w0, w1, w2, w3, a0, b1)
                                aoFace = true
                            }
                            glowFace = glowCorners(fnx, fny, fnz, lit, shiny)
                            faceNeon = neon
                            fillQuad(color)
                            aoFace = false
                            glowFace = false
                        }
                    }
                } else {
                    if (sig) {
                        cW[0] = w0; cW[1] = w1; cW[2] = w2; cW[3] = w3
                        aoFace = true
                    }
                    glowFace = glow
                    faceNeon = neon
                    fillQuad(color)
                    aoFace = false
                    glowFace = false
                }
                dimMix = 0
            }
        }
    }

    // the 4 corners of a rectangle of a mesh: x, y, z and the texture's u, v
    function setFaceCorners(axis: number, plane: number, u: number, v: number, u2: number, v2: number) {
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
    }

    // a value between 4 corners (0: u, v  1: u2, v  2: u2, v2  3: u, v2)
    function blend4(w0: number, w1: number, w2: number, w3: number, a: number, b: number): number {
        return w0 * (1 - a) * (1 - b) + w1 * a * (1 - b) + w2 * a * b + w3 * (1 - a) * b
    }

    const LOOK_SIZE = 11        // numbers kept for each rectangle's look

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
        // pictures in a deep shadow get darker still (shadow darkness)
        out.push(clamp((0.3 - lastBrightness) / 0.22, 0, 1))
        // in the sun (for shine), and the material's own colour (for neon lines)
        out.push(lastLit ? 1 : 0)
        out.push(baseColor(m[i + 7]))
    }

    //% block="change rendering to $newMode"
    //% blockId=arcade3d_change_rendering
    //% advanced=true
    //% group="Rendering"
    //% weight=120
    export function changeRendering(newMode: RenderMode) {
        if (newMode == RenderMode.ThreeD) start()
        else stop()
    }

    //% block="get rendering mode"
    //% blockId=arcade3d_get_rendering_mode
    //% advanced=true
    //% group="Rendering"
    export function getRenderingMode(): RenderMode {
        return mode
    }

    //% block="render 3D world"
    //% blockId=arcade3d_render
    //% advanced=true
    //% group="Rendering"
    export function render() {
        if (!running || mode != RenderMode.ThreeD) {
            return
        }

        changed = false
        prepareCamera()
        drawSky()
        clearDepthBuffer()
        boundMinX = RW
        boundMinY = RH
        boundMaxX = -1
        boundMaxY = -1
        renderGreedyWorld()
        renderBodies()
        for (let paint of painters) paint()
        drawOutlines()

        if (pic == framebuffer) {
            scene.setBackgroundImage(framebuffer)
            frameIsBackground = true
        } else {
            // bigger pixels: the small picture is scaled straight onto the screen behind the
            // sprites, in one fast copy (no full-size background image to copy as well)
            if (!screenDrawer) {
                screenDrawer = true
                scene.createRenderable(-1000, function (target: Image, camera: scene.Camera) {
                    if (running && mode == RenderMode.ThreeD && pic != framebuffer) {
                        // the sky at full resolution, then the 3D picture over it (its sky is see-through)
                        if (skyOn) drawSkyOn(target)
                        target.blit(0, 0, SCREEN_W, SCREEN_H, pic, 0, 0, RW, RH, skyOn, false)
                        if (crispEdges && outlineOn) drawCrispLines(target)
                    }
                })
            }
            // (asking Arcade for the background would make a new full-size one)
            if (frameIsBackground) {
                scene.setBackgroundImage(null)
                frameIsBackground = false
            }
        }
    }

    // A smooth gradient from skyTop high up to skyLow at the horizon.
    // It is drawn at the full screen resolution (a fine blend on HD screens): only the
    // blended band needs pixels, from a ready-made strip 16 pixels wide that is copied
    // across the screen; above and below it are plain fills.
    let skyStrip: Image = null
    let skyStripKey = -1
    let skyBandTop = 0          // where the band starts, from the horizon (in screen pixels)

    function makeSkyStrip() {
        const span = SCREEN_H * 0.45
        const key = (skyTop * 16 + skyLow) * 16 + skyMid
        if (skyStrip && key == skyStripKey) return
        skyStripKey = key
        // t goes from 0.03 to 0.97 between these two heights above the horizon
        const above0 = span * (0.12 + 0.88 * 0.97), above1 = span * (0.12 + 0.88 * 0.03)
        skyBandTop = Math.ceil(above0)
        const h = Math.max(1, skyBandTop - Math.floor(above1))
        skyStrip = image.create(16, h)
        for (let r = 0; r < h; r++) {
            const t = ((skyBandTop - r) / span - 0.12) / 0.88
            const row = (r & 3) << 2
            // two colours, or low -> middle -> top
            let a = skyLow, b = skyTop, k = t
            if (skyMid) {
                if (t < 0.5) { b = skyMid; k = t * 2 }
                else { a = skyMid; k = (t - 0.5) * 2 }
            }
            for (let x = 0; x < 16; x++) skyStrip.setPixel(x, r, BAYER[row + (x & 3)] < k ? b : a)
        }
    }

    // the sky on a whole screen-size image (the screen itself, or the full-size picture)
    function drawSkyOn(target: Image) {
        makeSkyStrip()
        const horizon = Math.round(SCREEN_H / 2 + Math.tan(cameraPitch) * zoom)
        const y0 = horizon - skyBandTop, y1 = y0 + skyStrip.height
        if (y0 > 0) target.fillRect(0, 0, SCREEN_W, Math.min(SCREEN_H, y0), skyTop)
        if (y1 > 0 && y0 < SCREEN_H) for (let x = 0; x < SCREEN_W; x += 16) target.drawImage(skyStrip, x, y0)
        if (y1 < SCREEN_H) target.fillRect(0, Math.max(0, y1), SCREEN_W, SCREEN_H - Math.max(0, y1), skyLow)
    }

    function drawSky() {
        if (!skyOn) {
            pic.fill(0)
            return
        }
        // with bigger pixels the sky is drawn on the screen (sharp), so here it stays see-through
        if (pic != framebuffer) pic.fill(0)
        else drawSkyOn(pic)
    }

    /**
     * Soft shadows in corners, at the foot of walls and where things touch
     * the ground. Strength 0 to 10 (0 switches them off).
     */
    //% block="3D soft corner shadows $on || strength $strength" blockId=arcade3d_corner_shadows
    //% on.shadow=toggleOnOff on.defl=true strength.defl=5
    //% group="Graphics" weight=84
    export function setCornerShadows(on: boolean, strength?: number) {
        if (strength == undefined) strength = 5
        const before = cornerShade > 0
        cornerShade = on ? clamp(strength, 0, 10) : 0
        // how dark a corner gets with 1, 2 or 3 blocks next to it
        // (above 1 the deepest corners become two shades darker)
        const k = cornerShade / 5
        AO_AMOUNT[1] = Math.min(1.1, 0.24 * k)
        AO_AMOUNT[2] = Math.min(1.3, 0.44 * k)
        AO_AMOUNT[3] = Math.min(1.5, 0.64 * k)
        // switching on or off: the faces have to be cut up differently
        if (before != cornerShade > 0) for (let p of chunks) p.dirty = true
        changed = true
    }

    // Dark lines where two faces meet, and around everything. A pixel gets a
    // line if a neighbour shows another face, or if the depth jumps there
    // (1/distance changes evenly across a flat face, so a jump is an edge).
    function drawOutlines() {
        if (!outlineOn || !faceIds) return
        let d = depth
        if (!d) return
        if (neonOn || (crispEdges && px > 1)) { drawFancyOutlines(); return }
        const st = depthStamp
        for (let y = 1; y < RH - 1; y++) {
            let at = y * RW + 1
            for (let x = 1; x < RW - 1; x++) {
                let here = d[at] - st
                if (here > 0) {
                    let id = faceIds[at]
                    let line = false
                    let l = d[at - 1] - st
                    let r = d[at + 1] - st
                    let u = d[at - RW] - st
                    let b = d[at + RW] - st
                    if (l < 0) l = 0
                    if (r < 0) r = 0
                    if (u < 0) u = 0
                    if (b < 0) b = 0
                    // another face next to it, and this one is the nearer
                    if ((faceIds[at + 1] != id && here >= r) || (faceIds[at - 1] != id && here > l)
                        || (faceIds[at + RW] != id && here >= b) || (faceIds[at - RW] != id && here > u)) line = true
                    // a jump in depth, and this side is the nearer one
                    else if ((Math.abs(l + r - 2 * here) * 10 > here && here >= l && here >= r)
                        || (Math.abs(u + b - 2 * here) * 10 > here && here >= u && here >= b)) line = true
                    if (line && fogOn) {
                        // lines fade with the fog too
                        let far = DEPTH_SCALE / here
                        if (far >= fogFar || BAYER[((y & 3) << 2) + (x & 3)] < (far - fogNear) / (fogFar - fogNear)) line = false
                    }
                    if (line) {
                        let c = outlineColor
                        if (outlineSoft) {
                            c = pic.getPixel(x, y)
                            c = darkOf[darkOf[c]]
                            if (c == 0) c = outlineColor
                        }
                        pic.setPixel(x, y, c)
                    }
                }
                at++
            }
        }
    }

    // Neon and crisp outlines. First every line pixel is found, with the sides
    // of it where the other face is (1 right, 2 left, 4 below, 8 above); then
    // neon lines glow around them, and crisp lines are drawn later, on the
    // screen, 1 screen pixel thin along those sides.
    function drawFancyOutlines() {
        const d = depth
        const st = depthStamp
        const n = RW * RH
        if (!edgeBuf || edgeBuf.length != n) { edgeBuf = control.createBuffer(n); edgeCol = control.createBuffer(n) }
        else edgeBuf.fill(0)
        const crisp = crispEdges && px > 1
        const nb = neonOn ? neonBuf : null
        for (let y = 1; y < RH - 1; y++) {
            let at = y * RW + 1
            for (let x = 1; x < RW - 1; x++) {
                let here = d[at] - st
                if (here > 0) {
                    let id = faceIds[at]
                    let l = d[at - 1] - st, r = d[at + 1] - st, u = d[at - RW] - st, b = d[at + RW] - st
                    if (l < 0) l = 0
                    if (r < 0) r = 0
                    if (u < 0) u = 0
                    if (b < 0) b = 0
                    let sides = 0
                    if (faceIds[at + 1] != id && here >= r) sides |= 1
                    if (faceIds[at - 1] != id && here > l) sides |= 2
                    if (faceIds[at + RW] != id && here >= b) sides |= 4
                    if (faceIds[at - RW] != id && here > u) sides |= 8
                    if (!sides) {
                        if (Math.abs(l + r - 2 * here) * 10 > here && here >= l && here >= r) sides |= here - l > here - r ? 2 : 1
                        if (Math.abs(u + b - 2 * here) * 10 > here && here >= u && here >= b) sides |= here - u > here - b ? 8 : 4
                    }
                    if (sides && fogOn) {
                        let far = DEPTH_SCALE / here
                        if (far >= fogFar || BAYER[((y & 3) << 2) + (x & 3)] < (far - fogNear) / (fogFar - fogNear)) sides = 0
                    }
                    if (sides) {
                        let c = outlineColor
                        if (nb) {
                            // each face's own colour, a shade lighter if it is a dark one
                            const c0 = nb[at] & 15
                            c = neonColor > 0 ? neonColor : (c0 == 15 || c0 == 12 || c0 == 10 || c0 == 14 || c0 == 8 ? lightOf[c0] : c0)
                        }
                        else if (outlineSoft) {
                            c = darkOf[darkOf[pic.getPixel(x, y)]]
                            if (c == 0) c = outlineColor
                        }
                        edgeBuf[at] = sides
                        edgeCol[at] = c
                    }
                }
                at++
            }
        }
        if (crisp) return
        // neon: a soft glow on both sides of each line, then the bright line
        if (nb) {
            for (let y = 1; y < RH - 1; y++) {
                let at = y * RW + 1
                const row = (y & 3) << 2
                for (let x = 1; x < RW - 1; x++) {
                    if (edgeBuf[at] && BAYER[row + (x & 3)] < (vectorLook ? 0.3 : 0.5)) {
                        const g = darkOf[edgeCol[at]]
                        if (!edgeBuf[at - 1] && d[at - 1] > st) pic.setPixel(x - 1, y, g)
                        if (!edgeBuf[at + 1] && d[at + 1] > st) pic.setPixel(x + 1, y, g)
                        if (!edgeBuf[at - RW] && d[at - RW] > st) pic.setPixel(x, y - 1, g)
                        if (!edgeBuf[at + RW] && d[at + RW] > st) pic.setPixel(x, y + 1, g)
                    }
                    at++
                }
            }
        }
        for (let y = 1; y < RH - 1; y++) {
            let at = y * RW + 1
            for (let x = 1; x < RW - 1; x++) {
                if (edgeBuf[at]) pic.setPixel(x, y, edgeCol[at])
                at++
            }
        }
    }

    // crisp lines on the screen, over the scaled-up 3D picture
    function drawCrispLines(target: Image) {
        if (!edgeBuf || edgeBuf.length != RW * RH) return
        const p = px
        for (let y = 1; y < RH - 1; y++) {
            let at = y * RW + 1
            const Y = y * p
            for (let x = 1; x < RW - 1; x++) {
                const e = edgeBuf[at]
                if (e) {
                    const c = edgeCol[at]
                    const X = x * p
                    if (e & 1) target.fillRect(X + p - 1, Y, 1, p, c)
                    if (e & 2) target.fillRect(X, Y, 1, p, c)
                    if (e & 4) target.fillRect(X, Y + p - 1, p, 1, c)
                    if (e & 8) target.fillRect(X, Y, p, 1, c)
                }
                at++
            }
        }
    }

    // ==================================================
    // THE LOOK: SKY, FOG, OUTLINES
    // ==================================================

    /**
     * The sky fades from one colour high up to another at the horizon. With a
     * middle colour it fades through three colours (richer, best on HD screens).
     */
    //% block="3D sky from $top at the top to $low at the horizon || through $middle" blockId=arcade3d_sky
    //% top.shadow=colorindexpicker top.defl=8 low.shadow=colorindexpicker low.defl=9
    //% middle.shadow=colorindexpicker middle.defl=0
    //% group="Look" weight=100
    export function setSky(top: number, low: number, middle: number = 0) {
        skyOn = true
        skyTop = clamp(Math.floor(top), 1, 15)
        skyLow = clamp(Math.floor(low), 1, 15)
        skyMid = middle > 0 ? clamp(Math.floor(middle), 1, 15) : 0
        if (fogOn) fogColor = skyLow
        changed = true
    }

    /** No sky gradient: the scene's background colour shows instead. */
    //% block="3D plain background" blockId=arcade3d_no_sky
    //% group="Look" weight=99
    export function noSky() {
        skyOn = false
        changed = true
    }

    /**
     * Far away things fade into the colour of the horizon. Nothing past
     * the far distance is drawn, which is faster too.
     */
    //% block="3D fog $on from $near to $far blocks" blockId=arcade3d_fog
    //% on.shadow=toggleOnOff on.defl=true near.defl=16 far.defl=40
    //% group="Look" weight=95
    export function setFog(on: boolean, near: number, far: number) {
        fogOn = on
        fogNear = Math.max(0, near)
        fogFar = Math.max(fogNear + 1, far)
        fogColor = skyOn ? skyLow : 1
        if (on) viewFar = Math.max(viewFar, 0) == 0 ? fogFar : Math.min(viewFar, fogFar)
        changed = true
    }

    /** Thin lines where faces meet and around everything, like a clean drawing. */
    //% block="3D outline edges $on in colour $color" blockId=arcade3d_outlines
    //% on.shadow=toggleOnOff on.defl=true color.shadow=colorindexpicker color.defl=15
    //% group="Graphics" weight=82
    export function setOutlines(on: boolean, color: number) {
        outlineOn = on
        outlineColor = clamp(Math.floor(color), 1, 15)
        faceIds = null
        changed = true
    }

    /**
     * Sharp: the outlines are one colour (black by default). Soft: each line
     * is its face's own colour, two shades darker, so borders look smoother.
     */
    //% block="3D outline style $style" blockId=arcade3d_outline_style
    //% group="Graphics" weight=80
    export function setOutlineStyle(style: OutlineStyle3D) {
        outlineSoft = style == OutlineStyle3D.Soft
        neonOn = style == OutlineStyle3D.Neon
        changed = true
    }

    /** The colour of neon outlines. 0: each face's own colour. */
    //% block="3D neon colour $color" blockId=arcade3d_neon_colour
    //% color.shadow=colorindexpicker color.defl=0
    //% group="Graphics" weight=79
    export function setNeonColor(color: number) {
        neonColor = clamp(Math.floor(color), 0, 15)
        changed = true
    }

    /**
     * The vector look: faces almost black, edges as glowing neon lines, like
     * an old vector arcade game. Off: back to normal faces (the outlines stay).
     */
    //% block="3D vector look $on" blockId=arcade3d_vector_look
    //% on.shadow=toggleOnOff on.defl=true
    //% group="Graphics" weight=78
    export function setVectorLook(on: boolean) {
        vectorLook = on
        if (on) {
            outlineOn = true
            neonOn = true
        }
        lightVersion++
        changed = true
    }

    /** With big 3D pixels, the outlines stay 1 screen pixel thin and sharp. */
    //% block="3D crisp edges $on" blockId=arcade3d_crisp_edges
    //% on.shadow=toggleOnOff on.defl=true
    //% group="Graphics" weight=77
    export function setCrispEdges(on: boolean) {
        crispEdges = on
        changed = true
    }

    /**
     * Highlights where the sun shines back at you, in percent: they move when
     * the camera moves. Metal, water and glass shine the most.
     */
    //% block="3D shine $percent" blockId=arcade3d_shine
    //% percent.min=0 percent.max=100 percent.defl=60
    //% group="Look" weight=105
    export function setShine(percent: number) {
        shine = clamp(percent, 0, 100) / 100
        lightVersion++
        changed = true
    }

    /**
     * Light big faces in small pieces, so lamps make a round pool of light and
     * highlights are spots (nicer, a bit slower).
     */
    //% block="3D fine light $on" blockId=arcade3d_fine_light
    //% on.shadow=toggleOnOff on.defl=true
    //% group="Look" weight=104
    export function setFineLight(on: boolean) {
        fineLight = on
        changed = true
    }

    /** A lamp: it lights everything near it (radius in blocks, brightness in percent). Gives its number. */
    //% block="add 3D light at x $x y $y z $z radius $radius brightness $brightness" blockId=arcade3d_add_light
    //% radius.defl=5 brightness.defl=80 inlineInputMode=inline
    //% group="Look" weight=103
    export function addLight(x: number, y: number, z: number, radius: number, brightness: number): number {
        let id = lampR.indexOf(0)
        if (id < 0) {
            id = lampX.length
            lampX.push(0); lampY.push(0); lampZ.push(0); lampR.push(0); lampP.push(0)
        }
        lampX[id] = x; lampY[id] = y; lampZ[id] = z
        lampR[id] = Math.max(0.5, radius)
        lampP[id] = clamp(brightness, 0, 200) / 100
        countLamps()
        return id
    }

    /** Moves a lamp. */
    //% block="move 3D light $id to x $x y $y z $z" blockId=arcade3d_move_light
    //% inlineInputMode=inline
    //% group="Look" weight=102
    export function moveLight(id: number, x: number, y: number, z: number) {
        if (id < 0 || id >= lampX.length || lampR[id] <= 0) return
        if (lampX[id] == x && lampY[id] == y && lampZ[id] == z) return
        lampX[id] = x; lampY[id] = y; lampZ[id] = z
        changed = true
    }

    /** Changes how bright a lamp is (0 is off). */
    //% block="set 3D light $id brightness $brightness" blockId=arcade3d_light_brightness
    //% group="Look" weight=101
    export function setLightBrightness(id: number, brightness: number) {
        if (id < 0 || id >= lampX.length || lampR[id] <= 0) return
        lampP[id] = clamp(brightness, 0, 200) / 100
        changed = true
    }

    /** Takes a lamp away. */
    //% block="remove 3D light $id" blockId=arcade3d_remove_light
    //% group="Look" weight=100
    export function removeLight(id: number) {
        if (id < 0 || id >= lampX.length) return
        lampR[id] = 0
        countLamps()
    }

    /** Takes all lamps away. */
    //% block="remove all 3D lights" blockId=arcade3d_clear_lights
    //% group="Look" weight=99
    export function clearLights() {
        for (let i = 0; i < lampR.length; i++) lampR[i] = 0
        countLamps()
    }

    function countLamps() {
        lampCount = 0
        for (let r of lampR) if (r > 0) lampCount++
        changed = true
    }

    /**
     * Day and night: the sun goes round once in this many seconds; the light,
     * the sky and every shadow follow it. 0 stops it.
     */
    //% block="3D day and night every $seconds seconds" blockId=arcade3d_day_cycle
    //% seconds.defl=120
    //% group="Look" weight=98
    export function setDayCycle(seconds: number) {
        dayLength = Math.max(0, seconds)
        dayLast = game.runtime()
        dayNext = 0
        if (dayLength > 0) applyTimeOfDay(true)
    }

    /** The time of day, in hours: 0 is midnight, 6 sunrise, 12 noon, 18 sunset. */
    //% block="3D time of day $hour" blockId=arcade3d_time_of_day
    //% hour.min=0 hour.max=24 hour.defl=10
    //% group="Look" weight=97
    export function setTimeOfDay(hour: number) {
        dayClock = ((hour % 24) + 24) % 24 / 24
        applyTimeOfDay(true)
    }

    /** The time of day now, in hours (0 to 24). */
    //% block="3D time of day" blockId=arcade3d_time_now
    //% group="Look" weight=96
    export function timeOfDay(): number {
        return dayClock * 24
    }

    /** How many parts of the world get new shadows each picture while the sun moves (more: smoother, slower). */
    //% block="3D shadows follow the sun $parts parts per picture" blockId=arcade3d_shadow_refresh
    //% parts.defl=3 advanced=true
    //% group="Look"
    export function setShadowRefresh(parts: number) {
        shadowRefresh = Math.max(1, Math.round(parts))
    }

    /** Enemies and things cast shadows on the ground. */
    //% block="3D things cast shadows $on" blockId=arcade3d_thing_shadows
    //% on.shadow=toggleOnOff on.defl=true
    //% group="Look" weight=95
    export function setThingShadows(on: boolean) {
        thingShadows = on
        changed = true
    }

    // ==================================================
    // LIGHT AND QUALITY, WITH SLIDERS
    // ==================================================

    /**
     * How the 3D world is lit, in percent. Sun: how bright the sunny sides
     * are. Ambient: the light everywhere (the shaded sides). Shadows: how much
     * darker a shadow on the ground is. Corners: how dark corners and the foot
     * of walls get.
     */
    //% block="set 3D light: sun $sun ambient $ambient shadows $shadows corners $corners"
    //% blockId=arcade3d_light_sliders
    //% sun.min=0 sun.max=100 sun.defl=65
    //% ambient.min=0 ambient.max=100 ambient.defl=40
    //% shadows.min=0 shadows.max=100 shadows.defl=55
    //% corners.min=0 corners.max=100 corners.defl=60
    //% inlineInputMode=inline
    //% group="Look" weight=108
    export function setLight(sun: number, ambient: number, shadows: number, corners: number) {
        setDirectionalLightStrength(clamp(sun, 0, 100) / 100)
        setAmbientLight(clamp(ambient, 0, 100) / 100)
        setShadowDarkness(shadows)
        setCornerShadows(corners > 0, clamp(corners, 0, 100) / 10)
    }

    /** How much darker a shadow on the ground is, in percent (0: no darker than shaded sides). */
    //% block="3D shadow darkness $percent" blockId=arcade3d_shadow_darkness
    //% percent.min=0 percent.max=100 percent.defl=55
    //% group="Look" weight=106
    export function setShadowDarkness(percent: number) {
        shadowDark = clamp(percent, 0, 100) / 100 * 0.9
        lightVersion++
        changed = true
    }

    /**
     * Where the sun is. Direction: 0 is in front (z), 90 to the right (x),
     * like the player's direction. Height: 5 is low at the horizon (long
     * shadows), 90 straight up (short shadows).
     */
    //% block="3D sun from $direction ° at height $height °" blockId=arcade3d_sun_place
    //% direction.min=0 direction.max=359 direction.defl=220
    //% height.min=5 height.max=90 height.defl=55
    //% group="Look" weight=107
    export function setSun(direction: number, height: number) {
        const a = direction * Math.PI / 180
        const h = clamp(height, 1, 90) * Math.PI / 180
        setSunDirection(Math.sin(a) * Math.cos(h), Math.sin(h), Math.cos(a) * Math.cos(h))
    }

    /** Ready-made light, sky colours included. */
    //% block="3D light like $kind" blockId=arcade3d_light_preset
    //% group="Look" weight=109
    export function setLightPreset(kind: Light3D) {
        if (kind == Light3D.Day) { setSun(220, 55); setLight(65, 40, 55, 60); setSky(8, 1, 9) }
        else if (kind == Light3D.Morning) { setSun(90, 18); setLight(75, 35, 65, 60); setSky(9, 3, 1) }
        else if (kind == Light3D.Evening) { setSun(270, 12); setLight(70, 30, 70, 65); setSky(8, 4, 3) }
        else if (kind == Light3D.Night) { setSun(160, 40); setLight(30, 18, 60, 70); setSky(15, 8) }
        else if (kind == Light3D.Cave) { setSun(0, 90); setLight(0, 40, 0, 90); setSky(15, 12) }
        else { setSun(200, 60); setLight(45, 60, 35, 50); setSky(1, 13) }
        if (fogOn) fogColor = skyLow
    }

    let quality = 4
    /**
     * Picture quality from 1 (fastest) to 6 (insane).
     * 1: big pixels, nothing extra. 2: big pixels with outlines, corners and
     * smooth light. 3: every pixel. 4: and shadows that follow every block
     * (what "start 3D game" uses). 5: and you see further, with stronger corners.
     * 6: and shine, fine light, crisp edges: everything on.
     */
    //% block="3D picture quality $level" blockId=arcade3d_quality_slider
    //% level.min=1 level.max=6 level.defl=4
    //% group="Graphics" weight=120
    export function setQuality(level: number) {
        quality = clamp(Math.round(level), 1, 6)
        forgetMeasurements()
        setGraphics(quality <= 2 ? Quality3D.Fast : Quality3D.Sharp)
        setOutlines(quality >= 2, outlineColor)
        setCornerShadows(quality >= 2, quality >= 5 ? 7 : 6)
        setSmoothLight(quality >= 2)
        setDithering(quality >= 2)
        setExactShadows(quality >= 4)
        // fog starts far enough that nearby things stay clear
        const near = [20, 20, 20, 18, 26, 30][quality - 1]
        const far = [28, 34, 40, 44, 64, 80][quality - 1]
        viewFar = 0
        // 6, insane: shine, fine light, crisp edges and things' shadows too
        const insane = quality == 6
        shine = insane ? 0.7 : 0
        fineLight = insane
        crispEdges = insane
        thingShadows = quality >= 4
        lightVersion++
        setFog(fogOn || quality >= 1, near, far)
    }

    /** The picture quality in use (1 to 6). */
    export function pictureQuality(): number {
        return quality
    }

    // ==================================================
    // ENGINE CONTROLS
    // ==================================================

    //% block="start 3D engine"
    //% blockId=arcade3d_start
    //% advanced=true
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
                engineFrame()
            })
        }

        render()
    }

    //% block="stop 3D engine"
    //% blockId=arcade3d_stop
    //% advanced=true
    //% group="Engine"
    export function stop() {
        if (running && previous) scene.setBackgroundImage(previous)
        previous = null
        mode = RenderMode.TwoD
        running = false
    }

    //% block="is 3D engine running"
    //% blockId=arcade3d_is_running
    //% advanced=true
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
    //% advanced=true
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
    //% advanced=true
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
    //% advanced=true
    //% blockId=arcade3d_tile_walls group="Tilemap" weight=90
    //% material.defl=3 height.defl=2
    export function setTilemapWalls(material: number, height: number) {
        tmWallMaterial = Math.max(0, Math.floor(material))
        tmWallHeight = clamp(Math.floor(height), 0, 64)
    }

    /** Floor block under tiles that have no flat block of their own (material 0 = no floor). */
    //% block="tilemap floor material $material"
    //% material.shadow=arcade3d_material
    //% advanced=true
    //% blockId=arcade3d_tile_floor group="Tilemap" weight=89
    export function setTilemapFloor(material: number) {
        tmFloor = Math.max(0, Math.floor(material))
    }

    /** Colour used to shade tile-art blocks on faces turned away from the sun. */
    //% block="tile art shadow colour $color"
    //% advanced=true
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
    //% advanced=true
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
    //% advanced=true
    //% blockId=arcade3d_sync_tilemap group="Tilemap" weight=79
    export function syncTilemap(enabled: boolean) {
        tmSync = enabled
        if (enabled && !tmData) buildFromTilemap(tmBaseY)
    }

    /** Rebuild one tile's column, e.g. after changing it. */
    //% block="update 3D tile at column $col row $row"
    //% advanced=true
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
    //% advanced=true
    //% blockId=arcade3d_tile_world_x group="Tilemap" weight=70
    export function worldX(px: number): number {
        let tm = currentTilemap()
        return tm ? px / tileSize(tm) : px / 16
    }

    /** World z of a tilemap pixel y position (e.g. a sprite's y). */
    //% block="3D z of tilemap pixel y $py"
    //% advanced=true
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
    //% advanced=true
    //% blockId=arcade3d_camera_sprite group="Tilemap" weight=68
    //% sprite.shadow=variables_get sprite.defl=mySprite eye.defl=0.6
    export function cameraFollowSprite(sprite: Sprite, eye: number) {
        if (!sprite) return
        setCameraPosition(worldX(sprite.x), tmBaseY + eye, worldZ(sprite.y))
    }

    // ==================================================
    // INFORMATION
    // ==================================================

    //% block="number of blocks in the 3D world"
    //% blockId=arcade3d_voxel_count
    //% advanced=true
    //% group="Information"
    export function getVoxelCount(): number {
        return voxelCount
    }

    //% block="get camera X"
    //% blockId=arcade3d_camera_x
    //% advanced=true
    //% group="Information"
    export function getCameraX(): number {
        return cameraX
    }

    //% block="get camera Y"
    //% blockId=arcade3d_camera_y
    //% advanced=true
    //% group="Information"
    export function getCameraY(): number {
        return cameraY
    }

    //% block="get camera Z"
    //% blockId=arcade3d_camera_z
    //% advanced=true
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

enum HDPreset3D {
    //% block="speed"
    Speed,
    //% block="balanced"
    Balanced,
    //% block="sharp"
    Sharp
}

enum Resolution3D {
    //% block="1080p HD (1920x1080)"
    P1080,
    //% block="720p (1280x720 screen)"
    P720,
    //% block="540p (960x540)"
    P540,
    //% block="360p (640x360)"
    P360,
    //% block="270p (480x270)"
    P270,
    //% block="180p (320x180)"
    P180,
    //% block="135p (240x135)"
    P135,
    //% block="90p (160x90, fastest)"
    P90
}

enum OutlineStyle3D {
    //% block="sharp"
    Sharp,
    //% block="soft"
    Soft,
    //% block="neon"
    Neon
}

enum Light3D {
    //% block="day"
    Day,
    //% block="morning"
    Morning,
    //% block="evening"
    Evening,
    //% block="night"
    Night,
    //% block="cave"
    Cave,
    //% block="studio"
    Studio
}

enum Colors3D {
    //% block="made for 3D"
    Nature,
    //% block="classic Arcade"
    Classic
}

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
    // (the darker colours follow the palette in use: see "3D colors")
    // Colors from a picture become materials 101 to 115
    const COLOR_MATERIAL = 100

    function niceColors() {
        setMaterialShades(GRASS, [7, 7, 6, 6])
        setMaterialShades(DIRT, [14, 14, 12, 15])
        setMaterialShades(STONE, [13, 13, 11, 12])
        setMaterialShades(SAND, [5, 13, 4, 14])
        setMaterialShades(WOOD, [4, 4, 14, 15])
        setMaterialShades(LEAVES, [7, 6, 6, 6])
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
        for (let c = 1; c < 16; c++) setMaterialShades(COLOR_MATERIAL + c, [c, c, darkOf[c], darkOf[darkOf[c]]])
    }

    // Gives a material a picture, and makes the dark one for the shadow
    function setPicture(material: number, picture: Image) {
        const dark = picture.clone()
        for (let x = 0; x < dark.width; x++) {
            for (let y = 0; y < dark.height; y++) dark.setPixel(x, y, darkOf[picture.getPixel(x, y)])
        }
        setPictures(material, picture, dark)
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
        // colours made for 3D first: the shaded pictures are made from them
        setColors(Colors3D.Nature)
        niceColors()
        scene.setBackgroundColor(sky)
        setAmbientLight(0.4)
        setDirectionalLightStrength(0.65)
        setSunDirection(-0.4, 0.85, -0.5)
        setShadowDarkness(55)
        setFrameTime(0)
        setExactShadows(true)
        // the look: smooth shading, a sky that fades to the horizon, fog, outlines
        setDithering(true)
        setSky(sky, sky == 1 ? 9 : 1)
        setFog(true, 18, 44)
        setOutlines(true, 15)
        setCornerShadows(true, 6)
        clearThings()
        forgetParts()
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

    /** A material that looks like this tile: for parts. */
    //% block="picture of $picture" blockId=arcade3d_tile_look
    //% picture.shadow=tileset_tile_picker picture.decompileIndirectFixedInstances=true
    //% group="World" weight=8
    export function tileMaterial(picture: Image): number {
        for (let i = 0; i < tilePictures.length; i++) if (tilePictures[i] == picture || tilePictures[i].equals(picture)) return tileMaterials[i]
        const id = 1000 + tilePictures.length
        // see-through pixels show the main color of the picture
        const count: number[] = []
        for (let c = 0; c < 16; c++) count.push(0)
        for (let x = 0; x < picture.width; x++) for (let y = 0; y < picture.height; y++) count[picture.getPixel(x, y)]++
        let main = 1
        for (let c = 2; c < 16; c++) if (count[c] > count[main]) main = c
        setMaterialShades(id, [main, main, darkOf[main], darkOf[darkOf[main]]])
        setPicture(id, picture)
        tilePictures.push(picture)
        tileMaterials.push(id)
        return id
    }

    /** The color of a color in the shadow. */
    export function darker(color: number): number {
        return darkOf[color]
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
    // the player only takes over the camera once a player block is used,
    // so "start 3D game" plus your own camera blocks works too
    let playerOn = false

    /** Puts the player somewhere. y is the height of the feet: 0 is on the floor. */
    //% block="put player at x $x y $y z $z" blockId=arcade3d_easy_place
    //% group="Player" weight=100
    export function placePlayer(x: number, y: number, z: number) {
        playerOn = true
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
        playerOn = true
        playerSpeed = speed
    }

    /** 0 is forward (z), 90 is right (x). */
    //% block="player looks to $degrees °" blockId=arcade3d_easy_look
    //% group="Player" weight=90
    export function setPlayerAngle(degrees: number) {
        playerOn = true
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
        playerOn = true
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
        crosshair.setPosition(screen.width / 2, screen.height / 2)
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
        // something was built right here, or an elevator comes up
        if (touchesBlocks(playerX, playerY, playerZ, 0.3, 1.6)) {
            for (let i = 1; i < 4; i++) {
                const up = Math.floor(playerY) + i
                if (touchesBlocks(playerX, up, playerZ, 0.3, 1.6)) continue
                stepUp += up - playerY
                playerY = up
                playerFall = 0
                break
            }
        }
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
        if (playerOn) updatePlayer(dt)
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
        // a still scene is not drawn again: saves the console's time and battery
        if (things.length > 0 || shots.length > 0 || bits.length > 0) redraw()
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
        // shadows first, on the ground: they follow the things and the sun
        const L = _lightInfo()
        if (L[5] && L[6] && L[1] > 0.08) {
            for (const t of things) if (!t.picture && t._parts.length > 0) paintThingShadow(t)
        }
        for (const t of things) {
            // behind the player?
            const dx = t.x - getCameraX()
            const dz = t.z - getCameraZ()
            const deep = dx * sin + dz * cos
            if (deep < -1.5 * t.size || Math.abs(dx * cos - dz * sin) > deep * 1.1 + 3 * t.size) continue
            if (viewDistance() > 0 && deep > viewDistance() + 2) continue
            if (t.picture) paintThickPicture(t, now < t._flash)
            else paintParts(t, now < t._flash)
            if (t.health < t.maxHealth) paintBar(t, cos, sin)
        }
        for (const b of shots) paintCube(b)
        for (const b of bits) paintCube(b)
    }

    // A thing's shadow: every box of it, pushed down onto the ground along the
    // sun's direction, drawn as a darker patch on whatever ground is there
    const shadowPts: number[] = []
    function paintThingShadow(t: Thing3D) {
        // the ground under it
        let gy = Math.floor(t.y + 0.01) - 1
        const bx = Math.floor(t.x), bz = Math.floor(t.z)
        while (gy > t.y - 8 && getBlock(bx, gy, bz) == AIR) gy--
        const ground = gy + 1 + 0.02
        if (t.y - ground > 6) return
        // too far away to see?
        const dx = t.x - getCameraX(), dz = t.z - getCameraZ()
        if (dx * dx + dz * dz > 30 * 30) return
        const a = t.angle * Math.PI / 180
        const cos = Math.cos(a), sin = Math.sin(a)
        const swing = Math.sin(t._walk * 4) * (t._speed > 0 ? 0.55 : 0)
        const wide = t.size, high = t.size
        const up = t.flies ? 0.25 + Math.sin(game.runtime() / 300) * 0.12 : 0
        const L = _lightInfo()
        const kx = -L[0] / L[1], kz = -L[2] / L[1]
        for (const part of t._parts) {
            const p = part as Part
            const turn = p.move == Move3D.Left ? swing : p.move == Move3D.Right ? -swing : 0
            const tc = Math.cos(turn), ts = Math.sin(turn)
            let n = 0
            for (let i = 0; i < 8; i++) {
                let x = p.x + ((i & 1) ? p.w / 2 : -p.w / 2)
                let y = (i & 2) ? p.h : 0
                let z = (i & 4) ? p.d / 2 : -p.d / 2
                if (turn != 0) {
                    const below = y - p.h
                    y = p.h + below * tc - z * ts
                    z = below * ts + z * tc
                }
                y = (y + p.y) * high + up
                z += p.z
                const wx = t.x + (x * cos + z * sin) * wide
                const wy = t.y + y
                const wz = t.z + (z * cos - x * sin) * wide
                // along the sun's rays down to the ground
                const h = wy - ground
                shadowPts[n * 2] = wx + kx * h
                shadowPts[n * 2 + 1] = wz + kz * h
                n++
            }
            _paintShadow(shadowPts, n, ground)
        }
    }

    function shade(color: number, light: number): number {
        return light > 0.55 ? color : light > 0.15 ? darkOf[color] : darkOf[darkOf[color]]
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
        const L = _lightInfo()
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
                // lit by the real sun: its sunny sides change when the sun moves
                const fx = nx / long, fy = ny / long, fz = nz / long
                const toSun = fx * L[0] + fy * L[1] + fz * L[2]
                const light = L[3] + Math.max(0, toSun) * L[4]
                const quad = [c[i0], c[i0 + 1], c[i0 + 2], c[i1], c[i1 + 1], c[i1 + 2], c[i2], c[i2 + 1], c[i2 + 2], c[i3], c[i3 + 1], c[i3 + 2]]
                if (flash) paintFace(quad, 1)
                else _paintLitFace(quad, shade(p.color, light), p.color, fx, fy, fz, toSun > 0.05)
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
            const color = flash ? 1 : darkOf[e[i + 4]]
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
        paintFace([x, b.y - s, b.z - s, x, b.y + s, b.z - s, x, b.y + s, b.z + s, x, b.y - s, b.z + s], darkOf[b.color])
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
 * 3DArcade parts - build with big parts instead of little blocks
 *
 *   let house = Arcade3D.createPart(Shape3D.House, Block3D.Wood, 7, 4, 7, 10, 0, 6)
 *   house.paint(Block3D.Brick)
 *   house.move(0, 0, 3)
 *
 * or on a tilemap: every tile with a tree on it becomes a tree
 *
 *   Arcade3D.putPartOnTiles(assets.tile`tree`, Shape3D.Tree, Block3D.Leaves, 3, 5, 3)
 */

enum Shape3D {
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
    Hole
}

namespace Arcade3D {
    /** A big part of the level. You can still change it later. */
    //% blockNamespace=Arcade3D
    export class Part3D {
        constructor(
            public shape: number, public material: number,
            public x: number, public y: number, public z: number,
            public w: number, public h: number, public d: number,
            public turned: number
        ) { }

        _copy(): Part3D {
            return new Part3D(this.shape, this.material, this.x, this.y, this.z, this.w, this.h, this.d, this.turned)
        }

        // Draws the place where it was, and the place where it is now
        _update(old: Part3D) {
            if (parts.indexOf(this) < 0) return
            refresh(old)
            refresh(this)
        }

        /** Moves it by this many blocks: x right, y up, z forward. */
        //% block="move $this(part) by x $x y $y z $z" blockId=arcade3d_part_move
        //% inlineInputMode=inline
        //% group="Parts" weight=90
        move(x: number, y: number, z: number) {
            this.place(this.x + x, this.y + y, this.z + z)
        }

        /** Puts its lowest corner here. */
        //% block="put $this(part) at x $x y $y z $z" blockId=arcade3d_part_place
        //% inlineInputMode=inline
        //% group="Parts" weight=89
        place(x: number, y: number, z: number) {
            const old = this._copy()
            this.x = Math.floor(x)
            this.y = Math.floor(y)
            this.z = Math.floor(z)
            this._update(old)
        }

        //% block="make $this(part) width $w height $h depth $d" blockId=arcade3d_part_size
        //% w.defl=4 h.defl=3 d.defl=4
        //% inlineInputMode=inline
        //% group="Parts" weight=88
        resize(w: number, h: number, d: number) {
            const old = this._copy()
            this.w = Math.max(1, Math.floor(w))
            this.h = Math.max(1, Math.floor(h))
            this.d = Math.max(1, Math.floor(d))
            this._update(old)
        }

        /** A quarter turn. Good for stairs and for the doors of houses. */
        //% block="turn $this(part)" blockId=arcade3d_part_turn
        //% group="Parts" weight=87
        turn() {
            const old = this._copy()
            this.turned = (this.turned + 1) & 3
            this.w = old.d
            this.d = old.w
            this.x += (old.w - this.w) >> 1
            this.z += (old.d - this.d) >> 1
            this._update(old)
        }

        //% block="paint $this(part) with $material" blockId=arcade3d_part_paint
        //% material.shadow=arcade3d_material
        //% group="Parts" weight=86
        paint(material: number) {
            this.material = material
            if (parts.indexOf(this) >= 0) refresh(this)
        }

        /** Another one that looks the same. */
        //% block="copy of $this(part) at x $x y $y z $z" blockId=arcade3d_part_copy
        //% blockSetVariable=part2 inlineInputMode=inline
        //% group="Parts" weight=85
        copyTo(x: number, y: number, z: number): Part3D {
            return createPart(this.shape, this.material, this.w, this.h, this.d, x, y, z, this.turned)
        }

        /** What was there before comes back. */
        //% block="remove $this(part)" blockId=arcade3d_part_remove
        //% group="Parts" weight=84
        remove() {
            if (parts.removeElement(this)) refresh(this)
        }

        // What is in this cell? -1: not ours, 0: air, or a material
        _at(x: number, y: number, z: number): number {
            let a = x - this.x, b = y - this.y, c = z - this.z
            if (a < 0 || b < 0 || c < 0 || a >= this.w || b >= this.h || c >= this.d) return -1
            if (this.shape == Shape3D.Block) return this.material
            if (this.shape == Shape3D.Hole) return 0
            if (this.shape == Shape3D.Stairs) {
                const long = (this.turned & 1) ? this.w : this.d
                let step = (this.turned & 1) ? a : c
                if (this.turned >= 2) step = long - 1 - step
                return b < Math.ceil((step + 1) * this.h / long) ? this.material : -1
            }
            // -1 to 1 from one side to the other
            const p = (a + 0.5) * 2 / this.w - 1
            const q = (b + 0.5) * 2 / this.h - 1
            const r = (c + 0.5) * 2 / this.d - 1
            if (this.shape == Shape3D.Ball) return p * p + q * q + r * r <= 1.02 ? this.material : -1
            if (this.shape == Shape3D.Tower) return p * p + r * r <= 1.02 ? this.material : -1
            if (this.shape == Shape3D.Tree) {
                const trunk = a == (this.w >> 1) && c == (this.d >> 1) && b < this.h - 1
                if (trunk) return WOOD
                const crown = Math.max(1, Math.ceil(this.h * 0.6))
                const s = (b - (this.h - crown) + 0.5) * 2 / crown - 1
                return s > -1 && p * p + s * s + r * r <= 1.15 ? this.material : -1
            }
            // house: walls, a flat roof and a door
            if (b == this.h - 1) return this.material
            if (a > 0 && c > 0 && a < this.w - 1 && c < this.d - 1) return -1
            const side = (this.turned & 1) ? c - (this.d >> 1) : a - (this.w >> 1)
            const front = this.turned == 0 ? c == 0 : this.turned == 1 ? a == 0 : this.turned == 2 ? c == this.d - 1 : a == this.w - 1
            if (front && side == 0 && b < 2) return -1
            // windows
            const along = (a == 0 || a == this.w - 1) ? c : a
            const long = (a == 0 || a == this.w - 1) ? this.d : this.w
            if (b == 1 && !front && along > 0 && along < long - 1 && (along & 1) == 0 && this.h > 3) return GLASS
            return this.material
        }
    }

    let parts: Part3D[] = []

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
    function refresh(p: Part3D) {
        const near: Part3D[] = []
        for (const o of parts) {
            if (o.x < p.x + p.w && p.x < o.x + o.w && o.y < p.y + p.h && p.y < o.y + o.h
                && o.z < p.z + p.d && p.z < o.z + o.d) near.push(o)
        }
        for (let x = p.x; x < p.x + p.w; x++) {
            for (let y = p.y; y < p.y + p.h; y++) {
                for (let z = p.z; z < p.z + p.d; z++) {
                    let m = -1
                    const below = underAt(x, y, z)
                    for (let i = near.length - 1; i >= 0 && m < 0; i--) m = near[i]._at(x, y, z)
                    setBlock(x, y, z, m < 0 ? below : m)
                }
            }
        }
    }

    /** Forgets all parts. (startGame does that.) */
    export function forgetParts() {
        parts = []
        under = []
        lastUnder = null
    }

    /**
     * One big part instead of many little blocks. x, y and z are its lowest
     * corner. Turned: 0 to 3 quarter turns, for stairs and doors.
     */
    //% block="put $shape of $material width $w height $h depth $d at x $x y $y z $z || turned $turned"
    //% blockId=arcade3d_part
    //% material.shadow=arcade3d_material
    //% w.defl=4 h.defl=3 d.defl=4 turned.defl=0
    //% inlineInputMode=inline
    //% group="Parts" weight=100
    export function addPart(shape: Shape3D, material: number, w: number, h: number, d: number, x: number, y: number, z: number, turned?: number) {
        createPart(shape, material, w, h, d, x, y, z, turned)
    }

    /** The same, but in a variable, so that you can change it later. */
    //% block="new part $shape of $material width $w height $h depth $d at x $x y $y z $z || turned $turned"
    //% blockId=arcade3d_new_part blockSetVariable=part
    //% material.shadow=arcade3d_material
    //% w.defl=4 h.defl=3 d.defl=4 turned.defl=0
    //% inlineInputMode=inline
    //% group="Parts" weight=99
    export function createPart(shape: Shape3D, material: number, w: number, h: number, d: number, x: number, y: number, z: number, turned?: number): Part3D {
        const p = new Part3D(shape, material, Math.floor(x), Math.floor(y), Math.floor(z),
            Math.max(1, Math.floor(w)), Math.max(1, Math.floor(h)), Math.max(1, Math.floor(d)), (turned || 0) & 3)
        parts.push(p)
        refresh(p)
        return p
    }

    // ==================================================
    // PARTS AND ENEMIES ON A TILEMAP
    // ==================================================

    /** Puts a part on every tile like this one. The tile is in its middle. */
    //% block="on every $tile tile put $shape of $material width $w height $h depth $d || turned $turned"
    //% blockId=arcade3d_tiles_part
    //% tile.shadow=tileset_tile_picker tile.decompileIndirectFixedInstances=true
    //% material.shadow=arcade3d_material
    //% w.defl=3 h.defl=4 d.defl=3 turned.defl=0
    //% inlineInputMode=inline
    //% group="Easy start" weight=94
    export function putPartOnTiles(tile: Image, shape: Shape3D, material: number, w: number, h: number, d: number, turned?: number) {
        forEachTile(tile, (x, y, z) => {
            addPart(shape, material, w, h, d, Math.floor(x) - ((w - 1) >> 1), y, Math.floor(z) - ((d - 1) >> 1), turned)
        })
    }

    /** Puts an enemy on every tile like this one. With speed 0 it stands still. */
    //% block="on every $tile tile put enemy $enemy of kind $kind chasing with speed $speed"
    //% blockId=arcade3d_tiles_enemy
    //% tile.shadow=tileset_tile_picker tile.decompileIndirectFixedInstances=true
    //% kind.shadow=spritekind speed.defl=1.5
    //% inlineInputMode=inline
    //% group="Easy start" weight=93
    export function putEnemyOnTiles(tile: Image, enemy: Enemy3D, kind: number, speed: number) {
        forEachTile(tile, (x, y, z) => {
            const e = createEnemy(enemy, kind, x, y, z)
            if (speed > 0) e.chasePlayer(speed)
        })
    }

    /** Puts the player on the first tile like this one. */
    //% block="put player on $tile tile" blockId=arcade3d_tiles_player
    //% tile.shadow=tileset_tile_picker tile.decompileIndirectFixedInstances=true
    //% group="Easy start" weight=92
    export function putPlayerOnTile(tile: Image) {
        let done = false
        forEachTile(tile, (x, y, z) => {
            if (!done) placePlayer(x, y, z)
            done = true
        })
    }
}

/**
 * 3DArcade smooth shapes - real slopes and curves, made of flat faces
 *
 *   let hill = Arcade3D.createSmooth(SmoothShape.Ramp, Block3D.Grass, 4, 2, 6, 10, 0, 4)
 *   Arcade3D.addSmooth(SmoothShape.Roof, Block3D.Brick, 7, 3, 7, 10, 4, 10)
 *
 * They are drawn as polygons, not cubes. Inside, invisible blocks make them
 * solid: the player stands on them and shots stop at them.
 */

enum SmoothShape {
    //% block="ramp"
    Ramp,
    //% block="roof"
    Roof,
    //% block="pyramid"
    Pyramid,
    //% block="ball"
    Ball,
    //% block="cylinder"
    Cylinder,
    //% block="cone"
    Cone,
    //% block="dome"
    Dome
}

namespace Arcade3D {
    const ROUND = 16      // corners around round shapes
    const RINGS = 8       // rings from bottom to top of a ball

    /** A smooth shape: slopes and curves instead of cubes. You can change it later. */
    //% blockNamespace=Arcade3D
    export class Smooth3D {
        _faces: number[]      // [corners, group, nx, ny, nz, smooth, x, y, z, ..., (corner normals)] for every face
        _cells: number[]      // the invisible blocks it put into the world: x, y, z, ...
        _id: number

        constructor(
            public shape: number, public material: number,
            public x: number, public y: number, public z: number,
            public w: number, public h: number, public d: number,
            public turned: number
        ) {
            this._faces = null
            this._cells = []
            this._id = nextSmooth++
        }

        /** Moves it by this many blocks: x right, y up, z forward. */
        //% block="move $this(shape) by x $x y $y z $z" blockId=arcade3d_smooth_move
        //% inlineInputMode=inline
        //% group="Smooth shapes" weight=90
        move(x: number, y: number, z: number) {
            this.place(this.x + x, this.y + y, this.z + z)
        }

        /** Puts its lowest corner here. Halves are fine: it does not have to sit on the grid. */
        //% block="put $this(shape) at x $x y $y z $z" blockId=arcade3d_smooth_place
        //% inlineInputMode=inline
        //% group="Smooth shapes" weight=89
        place(x: number, y: number, z: number) {
            this._lift()
            this.x = x
            this.y = y
            this.z = z
            this._land()
        }

        //% block="make $this(shape) width $w height $h depth $d" blockId=arcade3d_smooth_size
        //% w.defl=4 h.defl=2 d.defl=4 inlineInputMode=inline
        //% group="Smooth shapes" weight=88
        resize(w: number, h: number, d: number) {
            this._lift()
            this.w = Math.max(0.1, w)
            this.h = Math.max(0.1, h)
            this.d = Math.max(0.1, d)
            this._land()
        }

        /** A quarter turn, in its own place. A ramp then rises to another side. */
        //% block="turn $this(shape)" blockId=arcade3d_smooth_turn
        //% group="Smooth shapes" weight=87
        turn() {
            this._lift()
            this.turned = (this.turned + 1) & 3
            this._land()
        }

        //% block="paint $this(shape) with $material" blockId=arcade3d_smooth_paint
        //% material.shadow=arcade3d_material
        //% group="Smooth shapes" weight=86
        paint(material: number) {
            this.material = material
            redraw()
        }

        /** Another one that looks the same. */
        //% block="copy of $this(shape) at x $x y $y z $z" blockId=arcade3d_smooth_copy
        //% blockSetVariable=shape2 inlineInputMode=inline
        //% group="Smooth shapes" weight=85
        copyTo(x: number, y: number, z: number): Smooth3D {
            return createSmooth(this.shape, this.material, this.w, this.h, this.d, x, y, z, this.turned)
        }

        //% block="remove $this(shape)" blockId=arcade3d_smooth_remove
        //% group="Smooth shapes" weight=84
        remove() {
            if (!smooths.removeElement(this)) return
            this._lift()
            redraw()
        }

        // Takes its invisible blocks out of the world (other shapes keep theirs)
        _lift() {
            for (let i = 0; i < this._cells.length; i += 3) {
                const x = this._cells[i], y = this._cells[i + 1], z = this._cells[i + 2]
                if (getBlock(x, y, z) == INSIDE) setBlock(x, y, z, AIR)
            }
            this._cells = []
            this._faces = null
            // shapes that overlapped this one put their blocks back
            for (const o of smooths) if (o != this && o._overlaps(this)) o._fill()
            redraw()
        }

        // Puts it into the world again after a change
        _land() {
            if (smooths.indexOf(this) < 0) return
            this._fill()
            redraw()
        }

        _overlaps(o: Smooth3D): boolean {
            return this.x < o.x + o.w && o.x < this.x + this.w && this.y < o.y + o.h && o.y < this.y + this.h
                && this.z < o.z + o.d && o.z < this.z + this.d
        }

        // Invisible blocks in every cell whose middle is inside the shape
        _fill() {
            for (let bx = Math.floor(this.x); bx < this.x + this.w; bx++) {
                for (let by = Math.floor(this.y); by < this.y + this.h; by++) {
                    for (let bz = Math.floor(this.z); bz < this.z + this.d; bz++) {
                        if (!this._inside(bx + 0.5, by + 0.5, bz + 0.5)) continue
                        if (getBlock(bx, by, bz) != AIR) continue
                        setBlock(bx, by, bz, INSIDE)
                        this._cells.push(bx)
                        this._cells.push(by)
                        this._cells.push(bz)
                    }
                }
            }
        }

        // Is this place inside? Works in the shape's own box, 0 to 1 on every side.
        _inside(wx: number, wy: number, wz: number): boolean {
            const a = (wx - this.x) / this.w, Y = (wy - this.y) / this.h, c = (wz - this.z) / this.d
            if (a < 0 || a > 1 || Y < 0 || Y > 1 || c < 0 || c > 1) return false
            // undo the turn
            let X = a, Z = c
            if (this.turned == 1) { X = 1 - c; Z = a }
            else if (this.turned == 2) { X = 1 - a; Z = 1 - c }
            else if (this.turned == 3) { X = c; Z = 1 - a }
            const p = 2 * X - 1, q = 2 * Y - 1, r = 2 * Z - 1
            if (this.shape == SmoothShape.Ramp) return Y <= Z
            if (this.shape == SmoothShape.Roof) return Y <= 1 - Math.abs(r)
            if (this.shape == SmoothShape.Pyramid) return Y <= 1 - Math.max(Math.abs(p), Math.abs(r))
            if (this.shape == SmoothShape.Ball) return p * p + q * q + r * r <= 1
            if (this.shape == SmoothShape.Cylinder) return p * p + r * r <= 1
            if (this.shape == SmoothShape.Cone) return Math.sqrt(p * p + r * r) <= 1 - Y
            return p * p + Y * Y + r * r <= 1      // dome
        }

        // From the shape's own box (0 to 1) to the world, with the turn
        _world(X: number, Y: number, Z: number, out: number[]) {
            let a = X, c = Z
            if (this.turned == 1) { a = Z; c = 1 - X }
            else if (this.turned == 2) { a = 1 - X; c = 1 - Z }
            else if (this.turned == 3) { a = 1 - Z; c = X }
            out.push(this.x + a * this.w)
            out.push(this.y + Y * this.h)
            out.push(this.z + c * this.d)
        }

        // Builds the list of faces (only after a change)
        _build() {
            const f: number[] = []
            const s = this
            // one face from corners given in the box: [X, Y, Z, X, Y, Z, ...]
            // group 1 of round shapes is their curved side: smooth light there
            const round = this.shape == SmoothShape.Ball || this.shape == SmoothShape.Dome
                || this.shape == SmoothShape.Cylinder || this.shape == SmoothShape.Cone
            const face = (group: number, box: number[]) => {
                const n = box.length / 3
                const w: number[] = []
                for (let i = 0; i < n; i++) s._world(box[i * 3], box[i * 3 + 1], box[i * 3 + 2], w)
                // which way it looks: away from the middle of the shape
                let nx = (w[4] - w[1]) * (w[n * 3 - 1] - w[2]) - (w[5] - w[2]) * (w[n * 3 - 2] - w[1])
                let ny = (w[5] - w[2]) * (w[n * 3 - 3] - w[0]) - (w[3] - w[0]) * (w[n * 3 - 1] - w[2])
                let nz = (w[3] - w[0]) * (w[n * 3 - 2] - w[1]) - (w[4] - w[1]) * (w[n * 3 - 3] - w[0])
                const l = Math.sqrt(nx * nx + ny * ny + nz * nz)
                if (l < 0.0000001) return
                nx /= l; ny /= l; nz /= l
                let mx = 0, my = 0, mz = 0
                for (let i = 0; i < n; i++) { mx += w[i * 3]; my += w[i * 3 + 1]; mz += w[i * 3 + 2] }
                const cx = s.x + s.w / 2, cy = s.y + s.h / 2, cz = s.z + s.d / 2
                if (nx * (mx / n - cx) + ny * (my / n - cy) + nz * (mz / n - cz) < 0) { nx = -nx; ny = -ny; nz = -nz }
                const curved = round && group == 1
                f.push(n); f.push(group); f.push(nx); f.push(ny); f.push(nz); f.push(curved ? 1 : 0)
                for (const v of w) f.push(v)
                if (curved) for (let i = 0; i < n; i++) s._normal(w[i * 3], w[i * 3 + 1], w[i * 3 + 2], nx, ny, nz, f)
            }
            const sh = this.shape
            if (sh == SmoothShape.Ramp) {
                face(0, [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1])          // bottom
                face(1, [0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1])          // high back
                face(2, [0, 0, 0, 1, 0, 0, 1, 1, 1, 0, 1, 1])          // slope
                face(3, [0, 0, 0, 0, 0, 1, 0, 1, 1])                   // sides
                face(4, [1, 0, 0, 1, 0, 1, 1, 1, 1])
            } else if (sh == SmoothShape.Roof) {
                face(0, [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1])
                face(1, [0, 0, 0, 1, 0, 0, 1, 1, 0.5, 0, 1, 0.5])
                face(2, [0, 0, 1, 1, 0, 1, 1, 1, 0.5, 0, 1, 0.5])
                face(3, [0, 0, 0, 0, 0, 1, 0, 1, 0.5])
                face(4, [1, 0, 0, 1, 0, 1, 1, 1, 0.5])
            } else if (sh == SmoothShape.Pyramid) {
                face(0, [0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1])
                face(1, [0, 0, 0, 1, 0, 0, 0.5, 1, 0.5])
                face(2, [1, 0, 0, 1, 0, 1, 0.5, 1, 0.5])
                face(3, [1, 0, 1, 0, 0, 1, 0.5, 1, 0.5])
                face(4, [0, 0, 1, 0, 0, 0, 0.5, 1, 0.5])
            } else if (sh == SmoothShape.Cylinder || sh == SmoothShape.Cone) {
                for (let i = 0; i < ROUND; i++) {
                    const a0 = i * 2 * Math.PI / ROUND, a1 = (i + 1) * 2 * Math.PI / ROUND
                    const x0 = 0.5 + Math.cos(a0) / 2, z0 = 0.5 + Math.sin(a0) / 2
                    const x1 = 0.5 + Math.cos(a1) / 2, z1 = 0.5 + Math.sin(a1) / 2
                    face(0, [0.5, 0, 0.5, x0, 0, z0, x1, 0, z1])                          // bottom
                    if (sh == SmoothShape.Cylinder) {
                        face(1, [x0, 0, z0, x1, 0, z1, x1, 1, z1, x0, 1, z0])            // side
                        face(2, [0.5, 1, 0.5, x0, 1, z0, x1, 1, z1])                      // top
                    } else face(1, [x0, 0, z0, x1, 0, z1, 0.5, 1, 0.5])
                }
            } else {
                // ball: rings from bottom to top; dome: the top half, standing on its flat side
                const dome = sh == SmoothShape.Dome
                const from = dome ? RINGS / 2 : 0
                for (let ring = from; ring < RINGS; ring++) {
                    const b0 = -Math.PI / 2 + ring * Math.PI / RINGS, b1 = b0 + Math.PI / RINGS
                    const y0 = dome ? Math.sin(b0) : 0.5 + Math.sin(b0) / 2, y1 = dome ? Math.sin(b1) : 0.5 + Math.sin(b1) / 2
                    const r0 = Math.cos(b0) / 2, r1 = Math.cos(b1) / 2
                    for (let i = 0; i < ROUND; i++) {
                        const a0 = i * 2 * Math.PI / ROUND, a1 = (i + 1) * 2 * Math.PI / ROUND
                        const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1)
                        if (r1 < 0.001) face(1, [0.5 + c0 * r0, y0, 0.5 + s0 * r0, 0.5 + c1 * r0, y0, 0.5 + s1 * r0, 0.5, y1, 0.5])
                        else if (r0 < 0.001) face(1, [0.5, y0, 0.5, 0.5 + c1 * r1, y1, 0.5 + s1 * r1, 0.5 + c0 * r1, y1, 0.5 + s0 * r1])
                        else face(1, [0.5 + c0 * r0, y0, 0.5 + s0 * r0, 0.5 + c1 * r0, y0, 0.5 + s1 * r0,
                            0.5 + c1 * r1, y1, 0.5 + s1 * r1, 0.5 + c0 * r1, y1, 0.5 + s0 * r1])
                        if (dome && ring == from) face(0, [0.5, 0, 0.5, 0.5 + c0 / 2, 0, 0.5 + s0 / 2, 0.5 + c1 / 2, 0, 0.5 + s1 / 2])
                    }
                }
            }
            this._faces = f
        }

        // The direction the curved surface looks at this corner (length 1)
        _normal(px: number, py: number, pz: number, fx: number, fy: number, fz: number, out: number[]) {
            const rx = this.w / 2, ry = this.h / 2, rz = this.d / 2
            const dx = (px - (this.x + rx)) / (rx * rx)
            const dz = (pz - (this.z + rz)) / (rz * rz)
            let nx = dx, ny = 0, nz = dz
            if (this.shape == SmoothShape.Ball) ny = (py - (this.y + ry)) / (ry * ry)
            else if (this.shape == SmoothShape.Dome) ny = (py - this.y) / (this.h * this.h)
            else if (this.shape == SmoothShape.Cone) {
                // sideways out, and up as much as the slope leans
                const flat = Math.sqrt(dx * dx * rx * rx + dz * dz * rz * rz)
                if (flat < 0.0001) { out.push(fx); out.push(fy); out.push(fz); return }
                const l2 = Math.sqrt(nx * nx + nz * nz)
                nx /= l2; nz /= l2
                ny = (rx + rz) / 2 / this.h
            }
            const l = Math.sqrt(nx * nx + ny * ny + nz * nz)
            if (l < 0.000001) { out.push(fx); out.push(fy); out.push(fz); return }
            out.push(nx / l); out.push(ny / l); out.push(nz / l)
        }

        _paint() {
            if (!this._faces) this._build()
            const f = this._faces
            const far = viewDistance()
            if (far > 0) {
                const dx = this.x + this.w / 2 - getCameraX(), dz = this.z + this.d / 2 - getCameraZ()
                if (Math.sqrt(dx * dx + dz * dz) > far + Math.max(this.w, this.d)) return
            }
            let i = 0
            while (i < f.length) {
                const n = f[i]
                const curved = f[i + 5] == 1
                const corners: number[] = []
                for (let k = 0; k < n * 3; k++) corners.push(f[i + 6 + k])
                let normals: number[] = null
                if (curved) {
                    normals = []
                    for (let k = 0; k < n * 3; k++) normals.push(f[i + 6 + n * 3 + k])
                }
                paintShaded(corners, n, this.material, f[i + 2], f[i + 3], f[i + 4], this._id * 8 + f[i + 1], normals)
                i += 6 + n * 3 + (curved ? n * 3 : 0)
            }
        }
    }

    let smooths: Smooth3D[] = []
    let nextSmooth = 1
    let smoothPainting = false

    function paintSmooths() {
        for (const s of smooths) s._paint()
    }

    /** Forgets all smooth shapes (start 3D game and clear 3D world do that). */
    export function forgetSmooths() {
        smooths = []
    }

    /**
     * A smooth shape: a ramp, roof, pyramid, ball, cylinder, cone or dome,
     * drawn with real slopes and curves. x, y and z are its lowest corner.
     */
    //% block="put smooth $shape of $material width $w height $h depth $d at x $x y $y z $z || turned $turned"
    //% blockId=arcade3d_smooth
    //% material.shadow=arcade3d_material
    //% w.defl=4 h.defl=2 d.defl=4 turned.defl=0
    //% inlineInputMode=inline
    //% group="Smooth shapes" weight=100
    export function addSmooth(shape: SmoothShape, material: number, w: number, h: number, d: number, x: number, y: number, z: number, turned?: number) {
        createSmooth(shape, material, w, h, d, x, y, z, turned)
    }

    /** The same, but in a variable, so that you can change it later. */
    //% block="new smooth $shape of $material width $w height $h depth $d at x $x y $y z $z || turned $turned"
    //% blockId=arcade3d_new_smooth blockSetVariable=shape
    //% material.shadow=arcade3d_material
    //% w.defl=4 h.defl=2 d.defl=4 turned.defl=0
    //% inlineInputMode=inline
    //% group="Smooth shapes" weight=99
    export function createSmooth(shape: SmoothShape, material: number, w: number, h: number, d: number, x: number, y: number, z: number, turned?: number): Smooth3D {
        if (!smoothPainting) {
            smoothPainting = true
            onPaint(paintSmooths)
        }
        const s = new Smooth3D(shape, material, x, y, z, Math.max(0.1, w), Math.max(0.1, h), Math.max(0.1, d), (turned || 0) & 3)
        smooths.push(s)
        s._land()
        return s
    }

    // ==================================================
    // MODELS: GROUPS OF PARTS AND SMOOTH SHAPES
    // ==================================================

    /** A group of parts and smooth shapes that move, copy and go away together. */
    //% blockNamespace=Arcade3D
    export class Model3D {
        _parts: Part3D[]
        _smooth: Smooth3D[]
        constructor() {
            this._parts = []
            this._smooth = []
        }

        //% block="add part $part to $this(model)" blockId=arcade3d_model_add_part
        //% part.shadow=variables_get part.defl=part
        //% group="Models" weight=90
        addPart(part: Part3D) {
            if (part && this._parts.indexOf(part) < 0) this._parts.push(part)
        }

        //% block="add smooth shape $shape to $this(model)" blockId=arcade3d_model_add_smooth
        //% shape.shadow=variables_get shape.defl=shape
        //% group="Models" weight=89
        addSmooth(shape: Smooth3D) {
            if (shape && this._smooth.indexOf(shape) < 0) this._smooth.push(shape)
        }

        /** Everything in it moves by this many blocks. */
        //% block="move $this(model) by x $x y $y z $z" blockId=arcade3d_model_move
        //% inlineInputMode=inline
        //% group="Models" weight=85
        move(x: number, y: number, z: number) {
            for (const p of this._parts) p.move(x, y, z)
            for (const s of this._smooth) s.move(x, y, z)
        }

        /** Its lowest corner goes here; everything keeps its place inside the model. */
        //% block="put $this(model) at x $x y $y z $z" blockId=arcade3d_model_place
        //% inlineInputMode=inline
        //% group="Models" weight=84
        place(x: number, y: number, z: number) {
            const c = this._corner()
            this.move(Math.floor(x) - c[0], Math.floor(y) - c[1], Math.floor(z) - c[2])
        }

        /** A new model that looks the same, with its lowest corner here. */
        //% block="copy of $this(model) at x $x y $y z $z" blockId=arcade3d_model_copy
        //% blockSetVariable=model2 inlineInputMode=inline
        //% group="Models" weight=83
        copyTo(x: number, y: number, z: number): Model3D {
            const c = this._corner()
            const dx = Math.floor(x) - c[0], dy = Math.floor(y) - c[1], dz = Math.floor(z) - c[2]
            const m = new Model3D()
            for (const p of this._parts) m.addPart(p.copyTo(p.x + dx, p.y + dy, p.z + dz))
            for (const s of this._smooth) m.addSmooth(s.copyTo(s.x + dx, s.y + dy, s.z + dz))
            return m
        }

        //% block="paint $this(model) with $material" blockId=arcade3d_model_paint
        //% material.shadow=arcade3d_material
        //% group="Models" weight=82
        paint(material: number) {
            for (const p of this._parts) p.paint(material)
            for (const s of this._smooth) s.paint(material)
        }

        //% block="remove $this(model)" blockId=arcade3d_model_remove
        //% group="Models" weight=81
        remove() {
            for (const p of this._parts) p.remove()
            for (const s of this._smooth) s.remove()
            this._parts = []
            this._smooth = []
        }

        // The lowest corner of everything in it
        _corner(): number[] {
            let x = 1000000, y = 1000000, z = 1000000
            for (const p of this._parts) { x = Math.min(x, p.x); y = Math.min(y, p.y); z = Math.min(z, p.z) }
            for (const s of this._smooth) { x = Math.min(x, s.x); y = Math.min(y, s.y); z = Math.min(z, s.z) }
            return x == 1000000 ? [0, 0, 0] : [Math.floor(x), Math.floor(y), Math.floor(z)]
        }
    }

    /** An empty model. Add parts and smooth shapes to it. */
    //% block="new empty model" blockId=arcade3d_new_model blockSetVariable=model
    //% group="Models" weight=100
    export function createModel(): Model3D {
        return new Model3D()
    }
}