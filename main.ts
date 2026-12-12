
//% color="#397CC5" icon="\uf1b2" weight=100
namespace Arcade3D {

    // ==========================================
    // 3DARCADE VOXEL ENGINE
    // Version 0.3.1
    // ==========================================

    const SCREEN_WIDTH = 160
    const SCREEN_HEIGHT = 120

    const RENDER_WIDTH = 80
    const RENDER_HEIGHT = 60

    const CHUNK_SIZE = 16
    const MAX_STEPS = 48
    const MAX_DISTANCE = 45

    // ==========================================
    // BLOCK TYPES
    // ==========================================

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

    // ==========================================
    // WORLD STORAGE
    // ==========================================

    let blocks: any = {}
    let worldReady = false

    function getKey(x: number, y: number, z: number): string {
        let cx = Math.floor(x / CHUNK_SIZE)
        let cy = Math.floor(y / CHUNK_SIZE)
        let cz = Math.floor(z / CHUNK_SIZE)

        let lx = x - cx * CHUNK_SIZE
        let ly = y - cy * CHUNK_SIZE
        let lz = z - cz * CHUNK_SIZE

        return cx + "," + cy + "," + cz + ":" +
            lx + "," + ly + "," + lz
    }

    function readBlock(x: number, y: number, z: number): number {
        let value = blocks[getKey(x, y, z)]

        if (value == undefined) {
            return AIR
        }

        return value
    }

    function writeBlock(x: number, y: number, z: number, id: number) {
        let key = getKey(x, y, z)

        if (id <= AIR) {
            delete blocks[key]
        } else {
            blocks[key] = id
        }
    }

    //% block="create 3D world"
    //% blockId=arcade3d_create_world
    //% group="World"
    //% weight=100
    export function createWorld() {
        blocks = {}
        worldReady = true
    }

    //% block="clear 3D world"
    //% blockId=arcade3d_clear_world
    //% group="World"
    //% weight=90
    export function clearWorld() {
        blocks = {}
        worldReady = true
    }

    //% block="set block at x $x y $y z $z to block $id"
    //% blockId=arcade3d_set_block
    //% group="World"
    //% weight=80
    export function setBlock(
        x: number,
        y: number,
        z: number,
        id: number
    ) {
        if (!worldReady) {
            createWorld()
        }

        writeBlock(x, y, z, id)
    }

    //% block="get block at x $x y $y z $z"
    //% blockId=arcade3d_get_block
    //% group="World"
    //% weight=70
    export function getBlock(
        x: number,
        y: number,
        z: number
    ): number {
        return readBlock(x, y, z)
    }

    //% block="fill box from x $x1 y $y1 z $z1 to x $x2 y $y2 z $z2 with block $id"
    //% blockId=arcade3d_fill_box
    //% group="World"
    //% weight=60
    export function fillBox(
        x1: number,
        y1: number,
        z1: number,
        x2: number,
        y2: number,
        z2: number,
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
                    writeBlock(x, y, z, id)
                }
            }
        }
    }

    // ==========================================
    // CAMERA
    // ==========================================

    let cameraX = 8
    let cameraY = 5
    let cameraZ = -10

    let cameraYaw = 0
    let cameraPitch = 0

    let fov = 1.0

    //% block="set camera position x $x y $y z $z"
    //% blockId=arcade3d_camera_position
    //% group="Camera"
    //% weight=100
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
    //% weight=90
    export function setCameraRotation(
        yaw: number,
        pitch: number
    ) {
        cameraYaw = yaw
        cameraPitch = Math.max(-1.4, Math.min(1.4, pitch))
    }

    //% block="move camera forward $forward strafe $strafe vertical $vertical"
    //% blockId=arcade3d_camera_move
    //% group="Camera"
    //% weight=80
    export function moveCamera(
        forward: number,
        strafe: number,
        vertical: number
    ) {
        let s = Math.sin(cameraYaw)
        let c = Math.cos(cameraYaw)

        cameraX += s * forward + c * strafe
        cameraZ += c * forward - s * strafe
        cameraY += vertical
    }

    //% block="set camera field of view $value"
    //% blockId=arcade3d_camera_fov
    //% group="Camera"
    //% weight=70
    export function setFieldOfView(value: number) {
        fov = Math.max(0.3, Math.min(2.5, value))
    }

    // ==========================================
    // LIGHTING
    // ==========================================

    let ambient = 0.35

    let sunX = -0.5
    let sunY = 0.8
    let sunZ = -0.4

    let shadows = true

    //% block="set ambient light $value"
    //% blockId=arcade3d_ambient
    //% group="Lighting"
    //% weight=100
    export function setAmbientLight(value: number) {
        ambient = Math.max(0, Math.min(1, value))
    }

    //% block="set sunlight direction x $x y $y z $z"
    //% blockId=arcade3d_sun
    //% group="Lighting"
    //% weight=90
    export function setSunDirection(
        x: number,
        y: number,
        z: number
    ) {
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
    //% weight=80
    export function setShadows(enabled: boolean) {
        shadows = enabled
    }

    // ==========================================
    // MATERIAL SYSTEM
    // ==========================================

    function getMaterialColor(id: number, light: number): number {
        let shade = 0

        if (light > 0.72) {
            shade = 0
        } else if (light > 0.42) {
            shade = 1
        } else {
            shade = 2
        }

        if (id == GRASS) {
            return [7, 6, 5][shade]
        }

        if (id == DIRT) {
            return [13, 14, 15][shade]
        }

        if (id == STONE) {
            return [1, 9, 10][shade]
        }

        if (id == SAND) {
            return [5, 4, 13][shade]
        }

        if (id == WOOD) {
            return [13, 14, 15][shade]
        }

        if (id == LEAVES) {
            return [7, 6, 12][shade]
        }

        if (id == WATER) {
            return [9, 8, 10][shade]
        }

        if (id == BRICK) {
            return [2, 4, 13][shade]
        }

        if (id == GLASS) {
            return [9, 8, 10][shade]
        }

        return 1
    }

    // ==========================================
    // SHADOW CHECK
    // ==========================================

    function isInShadow(
        x: number,
        y: number,
        z: number
    ): boolean {
        if (!shadows) {
            return false
        }

        for (let i = 1; i <= 5; i++) {
            let sx = Math.floor(x + sunX * i)
            let sy = Math.floor(y + sunY * i)
            let sz = Math.floor(z + sunZ * i)

            if (readBlock(sx, sy, sz) != AIR) {
                return true
            }
        }

        return false
    }

    // ==========================================
    // 3D DDA RAYCASTER
    // ==========================================

    function raycast(
        ox: number,
        oy: number,
        oz: number,
        dx: number,
        dy: number,
        dz: number
    ): number {

        let vx = Math.floor(ox)
        let vy = Math.floor(oy)
        let vz = Math.floor(oz)

        let stepX = dx >= 0 ? 1 : -1
        let stepY = dy >= 0 ? 1 : -1
        let stepZ = dz >= 0 ? 1 : -1

        let deltaX = dx == 0 ? 100000 : Math.abs(1 / dx)
        let deltaY = dy == 0 ? 100000 : Math.abs(1 / dy)
        let deltaZ = dz == 0 ? 100000 : Math.abs(1 / dz)

        let maxX = dx > 0 ? (vx + 1 - ox) / dx :
            dx < 0 ? (ox - vx) / -dx : 100000

        let maxY = dy > 0 ? (vy + 1 - oy) / dy :
            dy < 0 ? (oy - vy) / -dy : 100000

        let maxZ = dz > 0 ? (vz + 1 - oz) / dz :
            dz < 0 ? (oz - vz) / -dz : 100000

        let nx = 0
        let ny = 0
        let nz = 0

        let distance = 0

        for (let i = 0; i < MAX_STEPS; i++) {

            let id = readBlock(vx, vy, vz)

            if (id != AIR) {
                let hx = ox + dx * distance
                let hy = oy + dy * distance
                let hz = oz + dz * distance

                let light = ambient

                let direct = nx * sunX + ny * sunY + nz * sunZ

                light += Math.max(0, direct) * (1 - ambient)

                if (isInShadow(
                    hx + nx * 0.05,
                    hy + ny * 0.05,
                    hz + nz * 0.05
                )) {
                    light *= 0.55
                }

                if (distance > 25) {
                    light *= Math.max(0.25, 1 - (distance - 25) / 45)
                }

                return getMaterialColor(id, light)
            }

            if (maxX < maxY && maxX < maxZ) {
                distance = maxX
                maxX += deltaX
                vx += stepX

                nx = -stepX
                ny = 0
                nz = 0

            } else if (maxY < maxZ) {
                distance = maxY
                maxY += deltaY
                vy += stepY

                nx = 0
                ny = -stepY
                nz = 0

            } else {
                distance = maxZ
                maxZ += deltaZ
                vz += stepZ

                nx = 0
                ny = 0
                nz = -stepZ
            }

            if (distance > MAX_DISTANCE) {
                break
            }
        }

        return 9
    }

    // ==========================================
    // RENDERER
    // ==========================================

    let frame = image.create(SCREEN_WIDTH, SCREEN_HEIGHT)
    let running = false

    //% block="render 3D world"
    //% blockId=arcade3d_render
    //% group="Rendering"
    //% weight=100
    export function render() {

        if (!worldReady) {
            return
        }

        let sy = Math.sin(cameraYaw)
        let cy = Math.cos(cameraYaw)

        let sp = Math.sin(cameraPitch)
        let cp = Math.cos(cameraPitch)

        // Forward
        let fx = sy * cp
        let fy = sp
        let fz = cy * cp

        // Right
        let rx = cy
        let rz = -sy

        // Up
        let ux = -sy * sp
        let uy = cp
        let uz = -cy * sp

        for (let py = 0; py < RENDER_HEIGHT; py++) {
            for (let px = 0; px < RENDER_WIDTH; px++) {

                let sx = (px - RENDER_WIDTH / 2) / RENDER_WIDTH
                let screenY = (RENDER_HEIGHT / 2 - py) / RENDER_HEIGHT

                let dx = fx + rx * sx * fov + ux * screenY * fov
                let dy = fy + uy * screenY * fov
                let dz = fz + rz * sx * fov + uz * screenY * fov

                let length = Math.sqrt(dx * dx + dy * dy + dz * dz)

                dx /= length
                dy /= length
                dz /= length

                let color = raycast(
                    cameraX,
                    cameraY,
                    cameraZ,
                    dx,
                    dy,
                    dz
                )

                // Upscale each ray sample to a 2x2 pixel area.
                let x = px * 2
                let y = py * 2

                frame.setPixel(x, y, color)
                frame.setPixel(x + 1, y, color)
                frame.setPixel(x, y + 1, color)
                frame.setPixel(x + 1, y + 1, color)
            }
        }

        scene.setBackgroundImage(frame)
    }

    //% block="start 3D engine"
    //% blockId=arcade3d_start
    //% group="Rendering"
    //% weight=90
    export function start() {

        if (!worldReady) {
            createWorld()
        }

        if (running) {
            return
        }

        running = true

        game.onUpdateInterval(200, function () {
            if (running) {
                render()
            }
        })
    }

    //% block="stop 3D engine"
    //% blockId=arcade3d_stop
    //% group="Rendering"
    //% weight=80
    export function stop() {
        running = false
    }
}
