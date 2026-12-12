
/**
 * 3DArcade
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
        Grain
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

    let world: any = {}
    let materialColors: any = {}
    let materialTextures: any = {}
    let materialScales: any = {}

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

    function blockKey(x: number, y: number, z: number): string {
        return Math.floor(x) + "," +
            Math.floor(y) + "," +
            Math.floor(z)
    }

    function readBlock(x: number, y: number, z: number): number {
        let value = world[blockKey(x, y, z)]

        if (value == undefined) {
            return AIR
        }

        return value
    }

    function writeBlock(x: number, y: number, z: number, material: number) {
        let key = blockKey(x, y, z)

        if (material <= AIR) {
            world[key] = AIR
        } else {
            world[key] = Math.floor(material)
        }
    }

    // ==================================================
    // WORLD BLOCKS
    // ==================================================

    //% block="create 3D world"
    //% blockId=arcade3d_create_world
    //% group="World"
    export function createWorld() {
        world = {}
    }

    //% block="clear 3D world"
    //% blockId=arcade3d_clear_world
    //% group="World"
    export function clearWorld() {
        world = {}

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
        let minX = Math.min(x1, x2)
        let maxX = Math.max(x1, x2)
        let minY = Math.min(y1, y2)
        let maxY = Math.max(y1, y2)
        let minZ = Math.min(z1, z2)
        let maxZ = Math.max(z1, z2)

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
        let value = materialColors[material]

        if (value == undefined) {
            return 13
        }

        return clamp(value, 1, 15)
    }

    //% block="set material $material palette color to $color"
    //% blockId=arcade3d_material_color
    //% group="Materials"
    export function setMaterialColor(material: number, color: number) {
        materialColors[material] = clamp(Math.floor(color), 1, 15)
    }

    // ==================================================
    // TEXTURE BLOCKS
    // ==================================================

    //% block="set material $material texture to $style"
    //% blockId=arcade3d_material_texture
    //% group="Textures"
    export function setMaterialTexture(
        material: number,
        style: TextureStyle
    ) {
        materialTextures[material] = style
    }

    //% block="set material $material texture scale to $scale"
    //% blockId=arcade3d_texture_scale
    //% group="Textures"
    export function setTextureScale(material: number, scale: number) {
        materialScales[material] = clamp(Math.floor(scale), 1, 16)
    }

    function texturePixel(
        baseColor: number,
        x: number,
        y: number
    ): number {
        let scale = activeTextureScale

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
                x % (scale * 2) < 2 &&
                y % (scale * 2) < 2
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

    function transformPoint(x: number, y: number, z: number): any {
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

    function projectPoint(point: any): any {
        let scale = FOCAL_LENGTH * fieldOfView / point.z

        return {
            x: SCREEN_W / 2 + point.x * scale,
            y: SCREEN_H / 2 - point.y * scale,
            z: point.z
        }
    }

    //% block="set camera position x $x y $y z $z"
    //% blockId=arcade3d_camera_position
    //% group="Camera"
    export function setCameraPosition(x: number, y: number, z: number) {
        cameraX = x
        cameraY = y
        cameraZ = z
    }

    //% block="set camera rotation yaw $yaw pitch $pitch"
    //% blockId=arcade3d_camera_rotation
    //% group="Camera"
    export function setCameraRotation(yaw: number, pitch: number) {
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
        fieldOfView = clamp(value, 0.3, 2)
    }

    // ==================================================
    // DEPTH BUFFER
    // ==================================================

    function clearDepthBuffer() {
        depthBuffer = []

        for (let i = 0; i < SCREEN_W * SCREEN_H; i++) {
            depthBuffer.push(999999)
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

    function drawTriangle(
        a: any,
        b: any,
        c: any,
        color: number
    ) {
        // Near-plane clipping is not implemented in this version.
        if (
            a.z <= NEAR_PLANE ||
            b.z <= NEAR_PLANE ||
            c.z <= NEAR_PLANE
        ) {
            return
        }

        let p1 = projectPoint(a)
        let p2 = projectPoint(b)
        let p3 = projectPoint(c)

        let minX = Math.max(
            0,
            Math.floor(Math.min(p1.x, Math.min(p2.x, p3.x)))
        )

        let maxX = Math.min(
            SCREEN_W - 1,
            Math.ceil(Math.max(p1.x, Math.max(p2.x, p3.x)))
        )

        let minY = Math.max(
            0,
            Math.floor(Math.min(p1.y, Math.min(p2.y, p3.y)))
        )

        let maxY = Math.min(
            SCREEN_H - 1,
            Math.ceil(Math.max(p1.y, Math.max(p2.y, p3.y)))
        )

        let area = edgeFunction(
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

                let w1 = edgeFunction(
                    p2.x, p2.y,
                    p3.x, p3.y,
                    px, py
                ) / area

                let w2 = edgeFunction(
                    p3.x, p3.y,
                    p1.x, p1.y,
                    px, py
                ) / area

                let w3 = 1 - w1 - w2

                if (w1 >= 0 && w2 >= 0 && w3 >= 0) {
                    let inverseZ =
                        w1 / p1.z +
                        w2 / p2.z +
                        w3 / p3.z

                    if (inverseZ > 0) {
                        let z = 1 / inverseZ
                        let index = y * SCREEN_W + x

                        if (z < depthBuffer[index]) {
                            depthBuffer[index] = z

                            framebuffer.setPixel(
                                x,
                                y,
                                texturePixel(color, x, y)
                            )
                        }
                    }
                }
            }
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

        if (isVoxelShadowed(x, y, z)) {
            brightness = ambientLight
        }

        brightness = clamp(brightness, 0.1, 1)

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
        ambientLight = clamp(value, 0, 1)
    }

    //% block="set directional light strength to $value"
    //% blockId=arcade3d_set_directional_strength
    //% group="Lighting"
    export function setDirectionalLightStrength(value: number) {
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

    function getFaceMaterial(
        axis: number,
        sign: number,
        slice: number,
        u: number,
        v: number
    ): number {
        let voxelPosition = slice
        let neighborPosition = slice - 1

        if (sign > 0) {
            voxelPosition = slice - 1
            neighborPosition = slice
        }

        let material = readAxisBlock(
            axis,
            voxelPosition,
            u,
            v
        )

        let neighbor = readAxisBlock(
            axis,
            neighborPosition,
            u,
            v
        )

        if (material == AIR || neighbor != AIR) {
            return AIR
        }

        return material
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

        activeTexture = materialTextures[material]

        if (activeTexture == undefined) {
            activeTexture = TextureStyle.Solid
        }

        activeTextureScale = materialScales[material]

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
            let slice = sliceMin;
            slice <= sliceMax + 1;
            slice++
        ) {
            let mask: number[] = []

            for (let i = 0; i < uCount * vCount; i++) {
                mask.push(AIR)
            }

            // Build the face mask for this slice.
            for (let v = 0; v < vCount; v++) {
                for (let u = 0; u < uCount; u++) {
                    let material = getFaceMaterial(
                        axis,
                        sign,
                        slice,
                        u + uMin,
                        v + vMin
                    )

                    mask[v * uCount + u] = material
                }
            }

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

                    let plane = slice

                    if (sign < 0) {
                        plane = slice
                    }

                    drawGreedyRectangle(
                        axis,
                        sign,
                        plane,
                        u + uMin,
                        v + vMin,
                        rectangleWidth,
                        rectangleHeight,
                        material
                    )
                }
            }
        }
    }

    function renderGreedyWorld() {
        let minX = 999999
        let minY = 999999
        let minZ = 999999

        let maxX = -999999
        let maxY = -999999
        let maxZ = -999999

        let found = false

        // Find occupied world bounds.
        for (let key in world) {
            let material = world[key]

            if (material != undefined && material != AIR) {
                let parts = key.split(",")

                let x = parseInt(parts[0])
                let y = parseInt(parts[1])
                let z = parseInt(parts[2])

                minX = Math.min(minX, x)
                minY = Math.min(minY, y)
                minZ = Math.min(minZ, z)

                maxX = Math.max(maxX, x)
                maxY = Math.max(maxY, y)
                maxZ = Math.max(maxZ, z)

                found = true
            }
        }

        if (!found) {
            return
        }

        // Both face directions on all three axes.
        renderGreedyDirection(
            0, 1,
            minX, maxX, minY, maxY, minZ, maxZ
        )

        renderGreedyDirection(
            0, -1,
            minX, maxX, minY, maxY, minZ, maxZ
        )

        renderGreedyDirection(
            1, 1,
            minX, maxX, minY, maxY, minZ, maxZ
        )

        renderGreedyDirection(
            1, -1,
            minX, maxX, minY, maxY, minZ, maxZ
        )

        renderGreedyDirection(
            2, 1,
            minX, maxX, minY, maxY, minZ, maxZ
        )

        renderGreedyDirection(
            2, -1,
            minX, maxX, minY, maxY, minZ, maxZ
        )
    }

    // ==================================================
    // RENDERING MODE
    // ==================================================

    //% block="change rendering to $newMode"
    //% blockId=arcade3d_change_rendering
    //% group="Rendering"
    //% weight=120
    export function changeRendering(newMode: RenderMode) {
        mode = newMode

        if (mode == RenderMode.TwoD) {
            running = false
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

    //% block="render 3D world"
    //% blockId=arcade3d_render
    //% group="Rendering"
    export function render() {
        if (!running || mode != RenderMode.ThreeD) {
            return
        }

        framebuffer.fill(0)
        clearDepthBuffer()
        renderGreedyWorld()

        scene.setBackgroundImage(framebuffer)
    }

    // ==================================================
    // ENGINE CONTROLS
    // ==================================================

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

    // ==================================================
    // INFORMATION
    // ==================================================

    //% block="get voxel count"
    //% blockId=arcade3d_voxel_count
    //% group="Information"
    export function getVoxelCount(): number {
        let count = 0

        for (let key in world) {
            if (world[key] != undefined && world[key] != AIR) {
                count++
            }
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

    // Initialize built-in material defaults.
    initializeMaterials()
}
