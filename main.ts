
/**
 * 3DArcade - MakeCode Arcade 3D voxel engine
 * Compile-first core
 *
 * Includes:
 * - XYZ voxel storage
 * - Triangle rasterization
 * - Perspective projection
 * - Depth buffer
 * - Camera position and rotation
 * - Material palette colors
 * - Directional face lighting
 * - 2D / 3D rendering switch
 */

//% color="#3978B9" weight=100 icon="\uf1b2" block="3DArcade"
namespace Arcade3D {

    //% block="2D"
    //% blockNamespace="Arcade3D"
    export enum RenderMode {
        //% block="2D"
        TwoD,
        //% block="3D"
        ThreeD
    }

    // Materials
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

    const SCREEN_W = 160
    const SCREEN_H = 120
    const FOCAL = 80
    const NEAR = 0.2

    let blocks: any = {}
    let colors: any = {}

    let frame = image.create(SCREEN_W, SCREEN_H)
    let depth: number[] = []

    let mode = RenderMode.TwoD
    let running = false
    let updateInstalled = false

    // Camera
    let camX = 8
    let camY = 5
    let camZ = -10
    let yaw = 0
    let pitch = 0
    let fov = 1

    // Lighting
    let ambient = 0.5
    let sunX = -0.5
    let sunY = 0.8
    let sunZ = -0.4
    let shadows = false
    let patterns = true

    // --------------------------------------------------
    // Utility
    // --------------------------------------------------

    function keyFor(x: number, y: number, z: number): string {
        return Math.floor(x) + "," +
            Math.floor(y) + "," +
            Math.floor(z)
    }

    function blockAt(x: number, y: number, z: number): number {
        let value = blocks[keyFor(x, y, z)]
        if (value == undefined) return AIR
        return value
    }

    function putBlock(x: number, y: number, z: number, id: number) {
        let key = keyFor(x, y, z)
        if (id <= AIR) {
            blocks[key] = 0
        } else {
            blocks[key] = id
        }
    }

    function clamp(value: number, low: number, high: number): number {
        return Math.max(low, Math.min(high, value))
    }

    // --------------------------------------------------
    // World blocks
    // --------------------------------------------------

    //% block="create 3D world"
    //% blockId=arcade3d_create_world
    //% group="World"
    export function createWorld() {
        blocks = {}
    }

    //% block="clear 3D world"
    //% blockId=arcade3d_clear_world
    //% group="World"
    export function clearWorld() {
        blocks = {}
        if (running) render()
    }

    //% block="set block at x $x y $y z $z to material $id"
    //% blockId=arcade3d_set_block
    //% group="World"
    export function setBlock(x: number, y: number, z: number, id: number) {
        putBlock(x, y, z, id)
    }

    //% block="remove block at x $x y $y z $z"
    //% blockId=arcade3d_remove_block
    //% group="World"
    export function removeBlock(x: number, y: number, z: number) {
        putBlock(x, y, z, AIR)
    }

    //% block="get block at x $x y $y z $z"
    //% blockId=arcade3d_get_block
    //% group="World"
    export function getBlock(x: number, y: number, z: number): number {
        return blockAt(x, y, z)
    }

    //% block="fill box from x $x1 y $y1 z $z1 to x $x2 y $y2 z $z2 with material $id"
    //% blockId=arcade3d_fill_box
    //% group="World"
    export function fillBox(
        x1: number, y1: number, z1: number,
        x2: number, y2: number, z2: number,
        id: number
    ) {
        let minX = Math.min(x1, x2)
        let maxX = Math.max(x1, x2)
        let minY = Math.min(y1, y2)
        let maxY = Math.max(y1, y2)
        let minZ = Math.min(z1, z2)
        let maxZ = Math.max(z1, z2)

        for (let x = minX; x <= maxX; x++) {
            for (let y = minY; y <= maxY; y++) {
                for (let z = minZ; z <= maxZ; z++) {
                    putBlock(x, y, z, id)
                }
            }
        }
    }

    // --------------------------------------------------
    // Materials and simple procedural patterns
    // --------------------------------------------------

    function initializeMaterials() {
        colors[GRASS] = 7
        colors[DIRT] = 4
        colors[STONE] = 13
        colors[SAND] = 5
        colors[WOOD] = 9
        colors[LEAVES] = 10
        colors[WATER] = 12
        colors[BRICK] = 2
        colors[GLASS] = 1
    }

    //% block="set material $id palette color to $color"
    //% blockId=arcade3d_set_material_color
    //% group="Materials"
    export function setMaterialColor(id: number, color: number) {
        colors[id] = clamp(Math.floor(color), 1, 15)
    }

    //% block="enable material patterns $enabled"
    //% blockId=arcade3d_patterns
    //% group="Materials"
    export function setMaterialPatterns(enabled: boolean) {
        patterns = enabled
    }

    function materialColor(id: number, x: number, y: number, z: number): number {
        let base = colors[id]
        if (base == undefined) base = 13

        if (patterns) {
            if ((Math.floor(x) + Math.floor(y) + Math.floor(z)) % 2 == 0) {
                base = Math.min(15, base + 1)
            }
        }
        return base
    }

    // --------------------------------------------------
    // Camera transformation and projection
    // --------------------------------------------------

    function transform(x: number, y: number, z: number): any {
        let dx = x - camX
        let dy = y - camY
        let dz = z - camZ

        let cy = Math.cos(yaw)
        let sy = Math.sin(yaw)
        let cp = Math.cos(pitch)
        let sp = Math.sin(pitch)

        let rx = dx * cy - dz * sy
        let rz = dx * sy + dz * cy
        let ry = dy * cp - rz * sp
        let finalZ = dy * sp + rz * cp

        return { x: rx, y: ry, z: finalZ }
    }

    function project(v: any): any {
        let scale = FOCAL * fov / v.z
        return {
            x: SCREEN_W / 2 + v.x * scale,
            y: SCREEN_H / 2 - v.y * scale,
            z: v.z
        }
    }

    // --------------------------------------------------
    // Triangle rasterizer
    // --------------------------------------------------

    function edge(
        ax: number, ay: number,
        bx: number, by: number,
        px: number, py: number
    ): number {
        return (px - ax) * (by - ay) -
            (py - ay) * (bx - ax)
    }

    function clearDepth() {
        depth = []
        for (let i = 0; i < SCREEN_W * SCREEN_H; i++) {
            depth.push(999999)
        }
    }

    function triangle(a: any, b: any, c: any, color: number) {
        // This first version skips triangles crossing the near plane.
        if (a.z <= NEAR || b.z <= NEAR || c.z <= NEAR) return

        let p1 = project(a)
        let p2 = project(b)
        let p3 = project(c)

        let minX = Math.max(0, Math.floor(
            Math.min(p1.x, Math.min(p2.x, p3.x))
        ))
        let maxX = Math.min(159, Math.ceil(
            Math.max(p1.x, Math.max(p2.x, p3.x))
        ))
        let minY = Math.max(0, Math.floor(
            Math.min(p1.y, Math.min(p2.y, p3.y))
        ))
        let maxY = Math.min(119, Math.ceil(
            Math.max(p1.y, Math.max(p2.y, p3.y))
        ))

        let area = edge(
            p1.x, p1.y,
            p2.x, p2.y,
            p3.x, p3.y
        )

        if (Math.abs(area) < 0.001) return

        for (let py = minY; py <= maxY; py++) {
            for (let px = minX; px <= maxX; px++) {
                let sx = px + 0.5
                let sy = py + 0.5

                let w1 = edge(
                    p2.x, p2.y,
                    p3.x, p3.y,
                    sx, sy
                ) / area

                let w2 = edge(
                    p3.x, p3.y,
                    p1.x, p1.y,
                    sx, sy
                ) / area

                let w3 = 1 - w1 - w2

                if (w1 >= 0 && w2 >= 0 && w3 >= 0) {
                    let invZ = w1 / p1.z + w2 / p2.z + w3 / p3.z

                    if (invZ > 0) {
                        let z = 1 / invZ
                        let index = py * SCREEN_W + px

                        if (z < depth[index]) {
                            depth[index] = z
                            frame.setPixel(px, py, color)
                        }
                    }
                }
            }
        }
    }

    function quad(
        x1: number, y1: number, z1: number,
        x2: number, y2: number, z2: number,
        x3: number, y3: number, z3: number,
        x4: number, y4: number, z4: number,
        color: number
    ) {
        let a = transform(x1, y1, z1)
        let b = transform(x2, y2, z2)
        let c = transform(x3, y3, z3)
        let d = transform(x4, y4, z4)

        triangle(a, b, c, color)
        triangle(a, c, d, color)
    }

    // --------------------------------------------------
    // Lighting and voxel shadows
    // --------------------------------------------------

    function isShadowed(x: number, y: number, z: number): boolean {
        if (!shadows) return false

        for (let step = 1; step <= 5; step++) {
            let sx = Math.floor(x + sunX * step)
            let sy = Math.floor(y + sunY * step)
            let sz = Math.floor(z + sunZ * step)

            if (blockAt(sx, sy, sz) != AIR) return true
        }
        return false
    }

    function shade(id: number, face: number, x: number, y: number, z: number): number {
        let light = ambient

        // Face direction dot sun direction.
        if (face == 0) light += sunX * 0.4
        else if (face == 1) light -= sunX * 0.4
        else if (face == 2) light += sunY * 0.4
        else if (face == 3) light -= sunY * 0.4
        else if (face == 4) light += sunZ * 0.4
        else light -= sunZ * 0.4

        if (isShadowed(x, y, z)) light *= 0.55

        light = clamp(light, 0.15, 1)

        let base = materialColor(id, x, y, z)
        if (light > 0.8) return base
        if (light > 0.55) return Math.max(1, base - 1)
        if (light > 0.3) return Math.max(1, base - 2)
        return Math.max(1, base - 3)
    }

    // --------------------------------------------------
    // Voxel faces
    // --------------------------------------------------

    function drawFace(x: number, y: number, z: number, face: number, id: number) {
        let color = shade(id, face, x, y, z)

        if (face == 0) {
            quad(
                x + 1, y, z,
                x + 1, y + 1, z,
                x + 1, y + 1, z + 1,
                x + 1, y, z + 1,
                color
            )
        } else if (face == 1) {
            quad(
                x, y, z + 1,
                x, y + 1, z + 1,
                x, y + 1, z,
                x, y, z,
                color
            )
        } else if (face == 2) {
            quad(
                x, y + 1, z,
                x, y + 1, z + 1,
                x + 1, y + 1, z + 1,
                x + 1, y + 1, z,
                color
            )
        } else if (face == 3) {
            quad(
                x, y, z + 1,
                x, y, z,
                x + 1, y, z,
                x + 1, y, z + 1,
                color
            )
        } else if (face == 4) {
            quad(
                x + 1, y, z + 1,
                x + 1, y + 1, z + 1,
                x, y + 1, z + 1,
                x, y, z + 1,
                color
            )
        } else {
            quad(
                x, y, z,
                x, y + 1, z,
                x + 1, y + 1, z,
                x + 1, y, z,
                color
            )
        }
    }

    function drawVoxel(x: number, y: number, z: number, id: number) {
        if (blockAt(x + 1, y, z) == AIR) drawFace(x, y, z, 0, id)
        if (blockAt(x - 1, y, z) == AIR) drawFace(x, y, z, 1, id)
        if (blockAt(x, y + 1, z) == AIR) drawFace(x, y, z, 2, id)
        if (blockAt(x, y - 1, z) == AIR) drawFace(x, y, z, 3, id)
        if (blockAt(x, y, z + 1) == AIR) drawFace(x, y, z, 4, id)
        if (blockAt(x, y, z - 1) == AIR) drawFace(x, y, z, 5, id)
    }

    // --------------------------------------------------
    // Rendering
    // --------------------------------------------------

    //% block="render 3D world"
    //% blockId=arcade3d_render
    //% group="Rendering"
    export function render() {
        if (!running || mode != RenderMode.ThreeD) return

        frame.fill(0)
        clearDepth()

        for (let key in blocks) {
            let id = blocks[key]

            if (id != undefined && id != AIR) {
                let parts = key.split(",")
                let x = parseInt(parts[0])
                let y = parseInt(parts[1])
                let z = parseInt(parts[2])

                drawVoxel(x, y, z, id)
            }
        }

        scene.setBackgroundImage(frame)
    }

    //% block="change rendering to $newMode"
    //% blockId=arcade3d_change_rendering
    //% group="Rendering"
    //% weight=120
    export function changeRendering(newMode: RenderMode) {
        mode = newMode

        if (mode == RenderMode.TwoD) {
            running = false
            scene.setBackgroundImage(image.create(SCREEN_W, SCREEN_H))
        } else {
            running = true
            render()
        }
    }

    //% block="get rendering mode"
    //% blockId=arcade3d_get_rendering_mode
    //% group="Rendering"
    export function getRenderingMode(): RenderMode {
        return mode
    }

    // --------------------------------------------------
    // Camera blocks
    // --------------------------------------------------

    //% block="set camera position x $x y $y z $z"
    //% blockId=arcade3d_camera_position
    //% group="Camera"
    export function setCameraPosition(x: number, y: number, z: number) {
        camX = x
        camY = y
        camZ = z
    }

    //% block="set camera rotation yaw $newYaw pitch $newPitch"
    //% blockId=arcade3d_camera_rotation
    //% group="Camera"
    export function setCameraRotation(newYaw: number, newPitch: number) {
        yaw = newYaw
        pitch = clamp(newPitch, -1.4, 1.4)
    }

    //% block="move camera forward $forward sideways $sideways vertical $vertical"
    //% blockId=arcade3d_camera_move
    //% group="Camera"
    export function moveCamera(forward: number, sideways: number, vertical: number) {
        camX += Math.sin(yaw) * forward + Math.cos(yaw) * sideways
        camZ += Math.cos(yaw) * forward - Math.sin(yaw) * sideways
        camY += vertical
    }

    //% block="set field of view to $value"
    //% blockId=arcade3d_fov
    //% group="Camera"
    export function setFieldOfView(value: number) {
        fov = clamp(value, 0.3, 2)
    }

    // --------------------------------------------------
    // Lighting blocks
    // --------------------------------------------------

    //% block="set ambient light to $value"
    //% blockId=arcade3d_ambient
    //% group="Lighting"
    export function setAmbientLight(value: number) {
        ambient = clamp(value, 0, 1)
    }

    //% block="set sun direction x $x y $y z $z"
    //% blockId=arcade3d_sun_direction
    //% group="Lighting"
    export function setSunDirection(x: number, y: number, z: number) {
        let length = Math.sqrt(x * x + y * y + z * z)

        if (length > 0) {
            sunX = x / length
            sunY = y / length
            sunZ = z / length
        }
    }

    //% block="enable voxel shadows $enabled"
    //% blockId=arcade3d_shadows
    //% group="Lighting"
    export function setShadows(enabled: boolean) {
        shadows = enabled
    }

    // --------------------------------------------------
    // Engine controls
    // --------------------------------------------------

    //% block="start 3D engine"
    //% blockId=arcade3d_start
    //% group="Engine"
    export function start() {
        mode = RenderMode.ThreeD
        running = true

        if (!updateInstalled) {
            updateInstalled = true
            game.onUpdateInterval(100, function () {
                if (running && mode == RenderMode.ThreeD) {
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
        running = false
    }

    //% block="is 3D engine running"
    //% blockId=arcade3d_is_running
    //% group="Engine"
    export function isRunning(): boolean {
        return running
    }

    // --------------------------------------------------
    // Information
    // --------------------------------------------------

    //% block="get voxel count"
    //% blockId=arcade3d_voxel_count
    //% group="Information"
    export function getVoxelCount(): number {
        let count = 0

        for (let key in blocks) {
            if (blocks[key] != undefined && blocks[key] != AIR) {
                count++
            }
        }
        return count
    }

    //% block="get camera X"
    //% blockId=arcade3d_camera_x
    //% group="Information"
    export function getCameraX(): number {
        return camX
    }

    //% block="get camera Y"
    //% blockId=arcade3d_camera_y
    //% group="Information"
    export function getCameraY(): number {
        return camY
    }

    //% block="get camera Z"
    //% blockId=arcade3d_camera_z
    //% group="Information"
    export function getCameraZ(): number {
        return camZ
    }

    initializeMaterials()
}
