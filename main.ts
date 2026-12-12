
namespace Arcade3D {
    // ==========================================
    // 3DArcade - Voxel Engine v0.3
    // ==========================================

    const CHUNK_SIZE = 16
    const SCREEN_W = 160
    const SCREEN_H = 120
    const MAX_RAY_STEPS = 80
    const MAX_RENDER_DISTANCE = 80

    export class VoxelWorld {
        // Blocks are stored in chunk-aware coordinates.
        private blocks: any = {}

        constructor() {
        }

        private getKey(x: number, y: number, z: number): string {
            let cx = Math.floor(x / CHUNK_SIZE)
            let cy = Math.floor(y / CHUNK_SIZE)
            let cz = Math.floor(z / CHUNK_SIZE)

            let lx = x - cx * CHUNK_SIZE
            let ly = y - cy * CHUNK_SIZE
            let lz = z - cz * CHUNK_SIZE

            return cx + "," + cy + "," + cz + ":" +
                lx + "," + ly + "," + lz
        }

        setBlock(x: number, y: number, z: number, id: number) {
            let key = this.getKey(x, y, z)

            if (id <= 0) {
                delete this.blocks[key]
            } else {
                this.blocks[key] = id
            }
        }

        getBlock(x: number, y: number, z: number): number {
            let value = this.blocks[this.getKey(x, y, z)]

            if (value == undefined) {
                return 0
            }

            return value
        }

        fillBox(
            x1: number, y1: number, z1: number,
            x2: number, y2: number, z2: number,
            id: number
        ) {
            for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) {
                for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
                    for (let z = Math.min(z1, z2); z <= Math.max(z1, z2); z++) {
                        this.setBlock(x, y, z, id)
                    }
                }
            }
        }

        clear() {
            this.blocks = {}
        }
    }

    // ==========================================
    // BLOCK MATERIALS
    // ==========================================

    export const AIR = 0
    export const GRASS = 1
    export const DIRT = 2
    export const STONE = 3
    export const SAND = 4
    export const WOOD = 5
    export const LEAVES = 6
    export const WATER = 7

    // ==========================================
    // WORLD AND CAMERA
    // ==========================================

    let activeWorld: VoxelWorld

    let cameraX = 8
    let cameraY = 8
    let cameraZ = -10

    let cameraYaw = 0
    let cameraPitch = 0

    let fieldOfView = 1.15

    let sunlightX = -0.5
    let sunlightY = 0.8
    let sunlightZ = -0.4

    let ambientLight = 0.35
    let shadowsEnabled = true
    let rendering = false

    let frame = image.create(SCREEN_W, SCREEN_H)

    export function createWorld(): VoxelWorld {
        return new VoxelWorld()
    }

    export function setWorld(world: VoxelWorld) {
        activeWorld = world
    }

    export function setCameraPosition(x: number, y: number, z: number) {
        cameraX = x
        cameraY = y
        cameraZ = z
    }

    export function setCameraRotation(yaw: number, pitch: number) {
        cameraYaw = yaw
        cameraPitch = pitch

        if (cameraPitch > 1.45) {
            cameraPitch = 1.45
        }

        if (cameraPitch < -1.45) {
            cameraPitch = -1.45
        }
    }

    export function setFieldOfView(value: number) {
        fieldOfView = Math.max(0.3, Math.min(2.5, value))
    }

    export function setAmbientLight(value: number) {
        ambientLight = Math.max(0, Math.min(1, value))
    }

    export function setShadows(enabled: boolean) {
        shadowsEnabled = enabled
    }

    export function setSunDirection(x: number, y: number, z: number) {
        let length = Math.sqrt(x * x + y * y + z * z)

        if (length <= 0) {
            return
        }

        sunlightX = x / length
        sunlightY = y / length
        sunlightZ = z / length
    }

    export function moveCamera(forward: number, strafe: number, vertical: number) {
        let sinYaw = Math.sin(cameraYaw)
        let cosYaw = Math.cos(cameraYaw)

        cameraX += sinYaw * forward + cosYaw * strafe
        cameraZ += cosYaw * forward - sinYaw * strafe
        cameraY += vertical
    }

    // ==========================================
    // MATERIAL COLOURS
    // ==========================================

    function materialColor(id: number, brightness: number): number {
        let level = 0

        if (brightness > 0.72) {
            level = 0
        } else if (brightness > 0.42) {
            level = 1
        } else {
            level = 2
        }

        if (id == GRASS) {
            let colors = [7, 6, 5]
            return colors[level]
        }

        if (id == DIRT) {
            let colors = [13, 14, 15]
            return colors[level]
        }

        if (id == STONE) {
            let colors = [1, 9, 10]
            return colors[level]
        }

        if (id == SAND) {
            let colors = [5, 4, 13]
            return colors[level]
        }

        if (id == WOOD) {
            let colors = [13, 14, 15]
            return colors[level]
        }

        if (id == LEAVES) {
            let colors = [7, 6, 12]
            return colors[level]
        }

        if (id == WATER) {
            let colors = [9, 8, 10]
            return colors[level]
        }

        return 1
    }

    // ==========================================
    // BASIC VOXEL SHADOW TEST
    // ==========================================

    function isInShadow(x: number, y: number, z: number): boolean {
        if (!shadowsEnabled || !activeWorld) {
            return false
        }

        for (let i = 1; i <= 7; i++) {
            let sx = Math.floor(x + sunlightX * i)
            let sy = Math.floor(y + sunlightY * i)
            let sz = Math.floor(z + sunlightZ * i)

            if (activeWorld.getBlock(sx, sy, sz) != AIR) {
                return true
            }
        }

        return false
    }

    // ==========================================
    // TRUE 3D DDA VOXEL RAYCASTER
    // ==========================================

    function castRay(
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

        let deltaX = dx == 0 ? 100000000 : Math.abs(1 / dx)
        let deltaY = dy == 0 ? 100000000 : Math.abs(1 / dy)
        let deltaZ = dz == 0 ? 100000000 : Math.abs(1 / dz)

        let maxX = dx > 0 ? (vx + 1 - ox) / dx :
            dx < 0 ? (ox - vx) / -dx : 100000000

        let maxY = dy > 0 ? (vy + 1 - oy) / dy :
            dy < 0 ? (oy - vy) / -dy : 100000000

        let maxZ = dz > 0 ? (vz + 1 - oz) / dz :
            dz < 0 ? (oz - vz) / -dz : 100000000

        let normalX = 0
        let normalY = 0
        let normalZ = 0

        let distance = 0

        for (let i = 0; i < MAX_RAY_STEPS; i++) {
            let block = activeWorld.getBlock(vx, vy, vz)

            if (block != AIR) {
                if (distance > MAX_RENDER_DISTANCE) {
                    return 9
                }

                let hitX = ox + dx * distance
                let hitY = oy + dy * distance
                let hitZ = oz + dz * distance

                let light = ambientLight

                let sunlight = normalX * sunlightX +
                    normalY * sunlightY +
                    normalZ * sunlightZ

                light += Math.max(0, sunlight) * (1 - ambientLight)

                if (isInShadow(
                    hitX + normalX * 0.05,
                    hitY + normalY * 0.05,
                    hitZ + normalZ * 0.05
                )) {
                    light *= 0.55
                }

                // Distance fog
                if (distance > 35) {
                    light *= Math.max(0.25, 1 - (distance - 35) / 80)
                }

                return materialColor(block, light)
            }

            if (maxX < maxY && maxX < maxZ) {
                distance = maxX
                maxX += deltaX
                vx += stepX
                normalX = -stepX
                normalY = 0
                normalZ = 0
            } else if (maxY < maxZ) {
                distance = maxY
                maxY += deltaY
                vy += stepY
                normalX = 0
                normalY = -stepY
                normalZ = 0
            } else {
                distance = maxZ
                maxZ += deltaZ
                vz += stepZ
                normalX = 0
                normalY = 0
                normalZ = -stepZ
            }

            if (distance > MAX_RENDER_DISTANCE) {
                break
            }
        }

        return 9
    }

    // ==========================================
    // 3D CAMERA RENDERER
    // ==========================================

    export function render() {
        if (!activeWorld) {
            return
        }

        let sy = Math.sin(cameraYaw)
        let cy = Math.cos(cameraYaw)

        let sp = Math.sin(cameraPitch)
        let cp = Math.cos(cameraPitch)

        // Camera forward vector
        let fx = sy * cp
        let fy = sp
        let fz = cy * cp

        // Camera right vector
        let rx = cy
        let ry = 0
        let rz = -sy

        // Camera up vector
        let ux = -sy * sp
        let uy = cp
        let uz = -cy * sp

        for (let py = 0; py < SCREEN_H; py++) {
            for (let px = 0; px < SCREEN_W; px++) {
                let screenX = (px - SCREEN_W / 2) /
                    (SCREEN_W / 2)

                let screenY = (SCREEN_H / 2 - py) /
                    (SCREEN_H / 2)

                let dx = fx + rx * screenX * fieldOfView +
                    ux * screenY * fieldOfView

                let dy = fy + ry * screenX * fieldOfView +
                    uy * screenY * fieldOfView

                let dz = fz + rz * screenX * fieldOfView +
                    uz * screenY * fieldOfView

                let length = Math.sqrt(dx * dx + dy * dy + dz * dz)

                dx /= length
                dy /= length
                dz /= length

                let color = castRay(
                    cameraX, cameraY, cameraZ,
                    dx, dy, dz
                )

                frame.setPixel(px, py, color)
            }
        }

        scene.setBackgroundImage(frame)
    }

    // ==========================================
    // ENGINE START
    // ==========================================

    export function start(world: VoxelWorld) {
        activeWorld = world

        if (rendering) {
            return
        }

        rendering = true

        game.onUpdateInterval(100, function () {
            render()
        })
    }

    export function stop() {
        rendering = false
    }

    // ==========================================
    // WORLD EDITING HELPERS
    // ==========================================

    export function setBlock(
        world: VoxelWorld,
        x: number,
        y: number,
        z: number,
        id: number
    ) {
        world.setBlock(x, y, z, id)
    }

    export function getBlock(
        world: VoxelWorld,
        x: number,
        y: number,
        z: number
    ): number {
        return world.getBlock(x, y, z)
    }

    export function fillBox(
        world: VoxelWorld,
        x1: number, y1: number, z1: number,
        x2: number, y2: number, z2: number,
        id: number
    ) {
        world.fillBox(x1, y1, z1, x2, y2, z2, id)
    }
}
