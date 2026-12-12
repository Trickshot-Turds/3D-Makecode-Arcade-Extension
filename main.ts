
/**
 * 3DArcade v0.6
 * XYZ voxel engine with software triangle rasterization.
 */

//% color="#3978B9"
//% weight=100
//% icon="\uf1b2"
//% block="3DArcade"
namespace Arcade3D {

    // ==========================================
    // MATERIALS
    // ==========================================

    export const AIR = 0
    export const GRASS = 2
    export const DIRT = 4
    export const STONE = 5
    export const SAND = 6
    export const WOOD = 7
    export const LEAVES = 3
    export const WATER = 9
    export const BRICK = 8
    export const GLASS = 10

    // ==========================================
    // ENGINE SETTINGS
    // ==========================================

    const SCREEN_W = 160
    const SCREEN_H = 120
    const FOCAL_LENGTH = 80
    const NEAR_PLANE = 0.2

    let blocks: any = {}

    let framebuffer = image.create(
        SCREEN_W,
        SCREEN_H
    )

    let depthBuffer: number[] = []

    let engineRunning = false

    // ==========================================
    // CAMERA
    // ==========================================

    let cameraX = 8
    let cameraY = 5
    let cameraZ = -10

    let cameraYaw = 0
    let cameraPitch = 0

    let fieldOfView = 1

    // ==========================================
    // LIGHTING
    // ==========================================

    let ambientLight = 0.5

    let sunX = -0.5
    let sunY = 0.8
    let sunZ = -0.4

    // ==========================================
    // VOXEL STORAGE
    // ==========================================

    function voxelKey(
        x: number,
        y: number,
        z: number
    ): string {
        return Math.floor(x) + "," +
            Math.floor(y) + "," +
            Math.floor(z)
    }

    function readBlock(
        x: number,
        y: number,
        z: number
    ): number {
        let value = blocks[voxelKey(x, y, z)]

        if (value == undefined) {
            return AIR
        }

        return value
    }

    function writeBlock(
        x: number,
        y: number,
        z: number,
        id: number
    ) {
        let key = voxelKey(x, y, z)

        if (id <= AIR) {
            delete blocks[key]
        } else {
            blocks[key] = id
        }
    }

    // ==========================================
    // WORLD BLOCKS
    // ==========================================

    //% block="create 3D world"
    //% blockId=arcade3d_create_world
    //% group="World"
    //% weight=100
    export function createWorld() {
        blocks = {}
    }

    //% block="clear 3D world"
    //% blockId=arcade3d_clear_world
    //% group="World"
    export function clearWorld() {
        createWorld()
    }

    //% block="set block at x $x y $y z $z to $id"
    //% blockId=arcade3d_set_block
    //% group="World Blocks"
    //% weight=100
    export function setBlock(
        x: number,
        y: number,
        z: number,
        id: number
    ) {
        writeBlock(x, y, z, id)
    }

    //% block="remove block at x $x y $y z $z"
    //% blockId=arcade3d_remove_block
    //% group="World Blocks"
    export function removeBlock(
        x: number,
        y: number,
        z: number
    ) {
        writeBlock(x, y, z, AIR)
    }

    //% block="get block at x $x y $y z $z"
    //% blockId=arcade3d_get_block
    //% group="World Blocks"
    export function getBlock(
        x: number,
        y: number,
        z: number
    ): number {
        return readBlock(x, y, z)
    }

    //% block="fill box from x $x1 y $y1 z $z1 to x $x2 y $y2 z $z2 with block $id"
    //% blockId=arcade3d_fill_box
    //% group="World Blocks"
    export function fillBox(
        x1: number, y1: number, z1: number,
        x2: number, y2: number, z2: number,
        id: number
    ) {
        for (let x = Math.min(x1, x2);
            x <= Math.max(x1, x2); x++) {

            for (let y = Math.min(y1, y2);
                y <= Math.max(y1, y2); y++) {

                for (let z = Math.min(z1, z2);
                    z <= Math.max(z1, z2); z++) {

                    writeBlock(x, y, z, id)
                }
            }
        }
    }

    // ==========================================
    // CAMERA TRANSFORMATION
    // ==========================================

    function transformPoint(
        x: number,
        y: number,
        z: number
    ): any {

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
            x: rotatedX,
            y: rotatedY,
            z: finalZ
        }
    }

    // ==========================================
    // PERSPECTIVE PROJECTION
    // ==========================================

    function projectVertex(v: any): any {

        let scale = FOCAL_LENGTH * fieldOfView / v.z

        return {
            x: SCREEN_W / 2 + v.x * scale,
            y: SCREEN_H / 2 - v.y * scale,
            z: v.z
        }
    }

    // ==========================================
    // TRIANGLE MATHEMATICS
    // ==========================================

    function edge(
        ax: number,
        ay: number,
        bx: number,
        by: number,
        px: number,
        py: number
    ): number {

        return (px - ax) * (by - ay) -
            (py - ay) * (bx - ax)
    }

    // ==========================================
    // DEPTH BUFFER
    // ==========================================

    function clearDepth() {

        depthBuffer = []

        for (let i = 0;
            i < SCREEN_W * SCREEN_H; i++) {

            depthBuffer.push(999999)
        }
    }

    // ==========================================
    // TRIANGLE RASTERIZER
    // ==========================================

    function drawTriangle(
        a: any,
        b: any,
        c: any,
        color: number
    ) {

        // Reject triangles behind the camera.
        // Near-plane clipping is not implemented yet.

        if (
            a.z <= NEAR_PLANE ||
            b.z <= NEAR_PLANE ||
            c.z <= NEAR_PLANE
        ) {
            return
        }

        let p1 = projectVertex(a)
        let p2 = projectVertex(b)
        let p3 = projectVertex(c)

        let minX = Math.max(0, Math.floor(
            Math.min(p1.x, p2.x, p3.x)
        ))

        let maxX = Math.min(159, Math.ceil(
            Math.max(p1.x, p2.x, p3.x)
        ))

        let minY = Math.max(0, Math.floor(
            Math.min(p1.y, p2.y, p3.y)
        ))

        let maxY = Math.min(119, Math.ceil(
            Math.max(p1.y, p2.y, p3.y)
        ))

        let area = edge(
            p1.x, p1.y,
            p2.x, p2.y,
            p3.x, p3.y
        )

        if (Math.abs(area) < 0.001) {
            return
        }

        for (let y = minY; y <= maxY; y++) {

            for (let x = minX; x <= maxX; x++) {

                let px = x + 0.5
                let py = y + 0.5

                let w1 = edge(
                    p2.x, p2.y,
                    p3.x, p3.y,
                    px, py
                ) / area

                let w2 = edge(
                    p3.x, p3.y,
                    p1.x, p1.y,
                    px, py
                ) / area

                let w3 = 1 - w1 - w2

                if (
                    w1 >= 0 &&
                    w2 >= 0 &&
                    w3 >= 0
                ) {

                    // Perspective-correct depth interpolation.
                    let inverseDepth =
                        w1 / p1.z +
                        w2 / p2.z +
                        w3 / p3.z

                    if (inverseDepth <= 0) {
                        continue
                    }

                    let depth = 1 / inverseDepth

                    let index = y * SCREEN_W + x

                    if (depth < depthBuffer[index]) {

                        depthBuffer[index] = depth

                        framebuffer.setPixel(
                            x,
                            y,
                            color
                        )
                    }
                }
            }
        }
    }

    // ==========================================
    // QUAD TO TRIANGLE CONVERSION
    // ==========================================

    function drawQuad(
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

        // Every quad becomes two triangles.

        drawTriangle(a, b, c, color)
        drawTriangle(a, c, d, color)
    }

    // ==========================================
    // BASIC FACE LIGHTING
    // ==========================================

    function faceColor(
        material: number,
        face: number
    ): number {

        let brightness = ambientLight

        if (face == 2) {
            brightness += 0.4
        } else if (face == 3) {
            brightness -= 0.25
        } else {
            brightness += 0.1
        }

        if (brightness > 1) {
            brightness = 1
        }

        if (brightness < 0.2) {
            brightness = 0.2
        }

        // Approximate palette shading.
        let result = Math.round(material * brightness)

        return Math.max(1, Math.min(15, result))
    }

    // ==========================================
    // VOXEL FACE RENDERING
    // ==========================================

    function drawVoxelFace(
        x: number,
        y: number,
        z: number,
        face: number,
        material: number
    ) {

        let color = faceColor(material, face)

        // Positive X face
        if (face == 0) {

            drawQuad(
                x + 1, y, z,
                x + 1, y + 1, z,
                x + 1, y + 1, z + 1,
                x + 1, y, z + 1,
                color
            )

        // Negative X face
        } else if (face == 1) {

            drawQuad(
                x, y, z + 1,
                x, y + 1, z + 1,
                x, y + 1, z,
                x, y, z,
                color
            )

        // Positive Y face
        } else if (face == 2) {

            drawQuad(
                x, y + 1, z,
                x, y + 1, z + 1,
                x + 1, y + 1, z + 1,
                x + 1, y + 1, z,
                color
            )

        // Negative Y face
        } else if (face == 3) {

            drawQuad(
                x, y, z + 1,
                x, y, z,
                x + 1, y, z,
                x + 1, y, z + 1,
                color
            )

        // Positive Z face
        } else if (face == 4) {

            drawQuad(
                x + 1, y, z + 1,
                x + 1, y + 1, z + 1,
                x, y + 1, z + 1,
                x, y, z + 1,
                color
            )

        // Negative Z face
        } else {

            drawQuad(
                x, y, z,
                x, y + 1, z,
                x + 1, y + 1, z,
                x + 1, y, z,
                color
            )
        }
    }

    // ==========================================
    // EXPOSED FACE CHECKING
    // ==========================================

    function drawVoxel(
        x: number,
        y: number,
        z: number,
        material: number
    ) {

        if (readBlock(x + 1, y, z) == AIR) {
            drawVoxelFace(x, y, z, 0, material)
        }

        if (readBlock(x - 1, y, z) == AIR) {
            drawVoxelFace(x, y, z, 1, material)
        }

        if (readBlock(x, y + 1, z) == AIR) {
            drawVoxelFace(x, y, z, 2, material)
        }

        if (readBlock(x, y - 1, z) == AIR) {
            drawVoxelFace(x, y, z, 3, material)
        }

        if (readBlock(x, y, z + 1) == AIR) {
            drawVoxelFace(x, y, z, 4, material)
        }

        if (readBlock(x, y, z - 1) == AIR) {
            drawVoxelFace(x, y, z, 5, material)
        }
    }

    // ==========================================
    // MAIN RENDERER
    // ==========================================

    //% block="render 3D world"
    //% blockId=arcade3d_render
    //% group="Rendering"
    //% weight=100
    export function render() {

        framebuffer.fill(0)
        clearDepth()

        for (let key in blocks) {

            let parts = key.split(",")

            let x = parseInt(parts[0])
            let y = parseInt(parts[1])
            let z = parseInt(parts[2])

            let material = blocks[key]

            if (material != AIR) {
                drawVoxel(x, y, z, material)
            }
        }

        scene.setBackgroundImage(framebuffer)
    }

    // ==========================================
    // CAMERA BLOCKS
    // ==========================================

    //% block="set camera position x $x y $y z $z"
    //% blockId=arcade3d_camera_position
    //% group="Camera"
    export function setCameraPosition(
        x: number,
        y: number,
        z: number
    ) {
        cameraX = x
        cameraY = y
        cameraZ = z
    }

    //% block="set camera rotation yaw $yaw pitch $pitch"
    //% blockId=arcade3d_camera_rotation
    //% group="Camera"
    export function setCameraRotation(
        yaw: number,
        pitch: number
    ) {
        cameraYaw = yaw
        cameraPitch = Math.max(
            -1.4,
            Math.min(1.4, pitch)
        )
    }

    //% block="move camera forward $forward sideways $sideways vertical $vertical"
    //% blockId=arcade3d_camera_move
    //% group="Camera"
    export function moveCamera(
        forward: number,
        sideways: number,
        vertical: number
    ) {

        cameraX += Math.sin(cameraYaw) * forward +
            Math.cos(cameraYaw) * sideways

        cameraZ += Math.cos(cameraYaw) * forward -
            Math.sin(cameraYaw) * sideways

        cameraY += vertical
    }

    //% block="set field of view to $value"
    //% blockId=arcade3d_fov
    //% group="Camera"
    export function setFieldOfView(value: number) {
        fieldOfView = Math.max(
            0.3,
            Math.min(2, value)
        )
    }

    // ==========================================
    // LIGHTING BLOCKS
    // ==========================================

    //% block="set ambient light to $value"
    //% blockId=arcade3d_ambient
    //% group="Lighting"
    export function setAmbientLight(value: number) {
        ambientLight = Math.max(
            0,
            Math.min(1, value)
        )
    }

    //% block="set sun direction x $x y $y z $z"
    //% blockId=arcade3d_sun
    //% group="Lighting"
    export function setSunDirection(
        x: number,
        y: number,
        z: number
    ) {

        let length = Math.sqrt(
            x * x + y * y + z * z
        )

        if (length > 0) {
            sunX = x / length
            sunY = y / length
            sunZ = z / length
        }
    }

    // ==========================================
    // ENGINE CONTROL
    // ==========================================

    //% block="start 3D engine"
    //% blockId=arcade3d_start
    //% group="Engine"
    export function start() {

        if (engineRunning) {
            return
        }

        engineRunning = true

        game.onUpdateInterval(100, function () {
            if (engineRunning) {
                render()
            }
        })
    }

    //% block="stop 3D engine"
    //% blockId=arcade3d_stop
    //% group="Engine"
    export function stop() {
        engineRunning = false
    }

    //% block="is 3D engine running"
    //% blockId=arcade3d_is_running
    //% group="Engine"
    export function isRunning(): boolean {
        return engineRunning
    }

    // ==========================================
    // INFORMATION
    // ==========================================

    //% block="get voxel count"
    //% blockId=arcade3d_voxel_count
    //% group="Information"
    export function getVoxelCount(): number {

        let count = 0

        for (let key in blocks) {
            count++
        }

        return count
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
}
