# 3DArcade — a 3D world for MakeCode Arcade

Build 3D levels from blocks, parts and smooth shapes, walk around them,
and fight enemies. The world has a sky that fades to the horizon, fog,
smooth shading and clean outline edges.

---

## Add it to your game

1. Open your game in MakeCode Arcade.
2. Click **Extensions** at the bottom of the block list.
3. Paste `github.com/Trickshot-Turds/3D-Makecode-Arcade-Extension` and press Enter.
4. Click the result. A blue **3DArcade** drawer appears.

The drawer starts with the everyday blocks. Low-level blocks (camera, lighting,
materials, textures, tilemap engine, physics) are under **More**.

---

## Your first 3D game (4 blocks)

```blocks
Arcade3D.startGame(9)
Arcade3D.fillBox(0, -1, 0, 31, -1, 31, Arcade3D.material(Block3D.Grass))
Arcade3D.placePlayer(16, 0, 4)
Arcade3D.controlPlayer(4)
```

- **start 3D game with sky** turns everything on: colours, light, the sky, fog and outlines.
- **put player** and **buttons move player**: up and down walk, left and right turn.

Places: **x** goes right, **y** goes up, **z** goes forward. One block is 1 big.
Directions are in degrees: 0 is forward (z), 90 is right (x).

---

## Guides

Each guide is a few blocks you can copy. In the editor, switch to **JavaScript**, paste,
and switch back to **Blocks** to see them as blocks.

### Guide 1: a player who walks, looks, jumps and shoots

```blocks
Arcade3D.startGame(9)
Arcade3D.fillBox(0, -1, 0, 31, -1, 31, Arcade3D.material(Block3D.Grass))
Arcade3D.placePlayer(16, 0, 4)
Arcade3D.controlPlayer(4)
Arcade3D.showCrosshair(true)
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    Arcade3D.playerJump(1.5)
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    Arcade3D.shoot(2, 12)
})
```

- **buttons move player with speed 4**: up/down walk, left/right turn. A bigger number walks faster.
- **player looks to [90] °** turns the player (0 = forward along z, 90 = right).
  **player looks up by [20] °** tilts the view up (minus looks down).
- **player jumps [1.5] blocks high**, **player shoots [colour] with speed [12]**.
- **player [x / y / z]** tells you where the player is, for example to open a door when they get close.

### Guide 2: the camera

There are three ways to have the camera:

1. **The player's eyes** (first person): use any player block, as in guide 1. The camera is the player.
2. **Follow a sprite**: `camera follows sprite [mySprite] eye height [1.5]` puts the 3D camera
   on a normal Arcade sprite. Move the sprite with `move mySprite with buttons` and you walk
   through the 3D world (the sprite's x and y become 3D x and z).
3. **Your own camera**: don't use player blocks. Then **More → Camera** is yours:

```typescript
// a camera that circles around the middle of the world
let turn = 0
game.onUpdate(function () {
    turn += 0.02
    Arcade3D.setCameraPosition(16 - Math.sin(turn) * 20, 10, 16 - Math.cos(turn) * 20)
    Arcade3D.setCameraRotation(turn, -0.4)   // in radians: -0.4 looks a little down
})
```

- **set camera rotation yaw [..] pitch [..]**: yaw turns left and right, pitch looks up (+) and down (-).
- **move camera forward [..] sideways [..] vertical [..]** moves it the way it is looking.
- **set field of view to [1]**: smaller zooms in, bigger shows more (fish-eye above 1.5).

### Guide 3: enemies and things

```blocks
let zombie = Arcade3D.createEnemy(Enemy3D.Zombie, SpriteKind.Enemy, 10, 0, 20)
zombie.chasePlayer(2)
Arcade3D.onShotHit(SpriteKind.Enemy, function (thing) {
    thing.hurt(1)
})
Arcade3D.onTouch(SpriteKind.Enemy, function (thing) {
    info.changeLifeBy(-1)
})
```

Any picture can become a 3D thing too (`new 3D thing from picture`): coins, keys, hearts.

### Guide 4: a level from a picture

Draw a picture where each colour is something: walls, the floor, where things go. Then
`build level from picture [..] walls [3] high` and `on every [colour] spot put [..]`.
With tilemaps: `build 3D level from [tilemap] walls [3] high` and `on every [tile] tile put [..]`.

### Guide 5: sharp or fast

1. Start with **3D picture quality [3]** (Graphics). 1 is fastest, 5 is the most detail.
2. Turn on **3D show FPS** to see frames per second.
3. Too slow? Add **3D frames per second goal [30]**. While things move, the picture uses bigger
   pixels only when that really helps, and turns sharp again when everything stops.
4. A big world? **3D view distance [24] blocks** stops drawing what is far away.

### Guide 6: 1080p HD

1. **Make the screen 1920x1080.** Open **JavaScript** and put these lines at the very top:

```typescript
namespace userconfig {
    export const ARCADE_SCREEN_WIDTH = 1920
    export const ARCADE_SCREEN_HEIGHT = 1080
}
```

2. **Add one block:** `3D HD preset [balanced]` (Graphics), after `start 3D game`.
3. Press play and make the simulator big (the full-screen button).

| Preset | While moving | When still |
|---|---|---|
| speed | about 18 fps, 240x135, plain look | 240x135 |
| balanced | about 14 fps, 240x135 | 480x270, nice look |
| sharp | about 13 fps, 240x135 | **full 1920x1080** (drawing it takes about 2 seconds, once, each time you stop) |

The sky is always drawn at the full 1920x1080, so it stays smooth even while the 3D picture
uses bigger pixels.

(Measured in the simulator with a world of 70 towers; a small scene is faster.)

**Why not 60 fps at 1080p?** MakeCode Arcade itself can't do it: in the simulator an *empty*
game with a 1920x1080 screen runs at about 50 fps, and just putting any picture on that many
pixels costs about 9 ms per frame, before any 3D is drawn. For the fastest HD-looking game, use a
**960x540** screen instead: it looks the same in full screen when the 3D picture is 540p or less,
and every frame has 4 times fewer pixels to copy (the speed preset reaches about 22 to 27 fps
there, with sharp 960x540 pictures when still).

Other HD blocks: `3D picture resolution [1080p ... 90p]` to choose the sharpness yourself,
`3D screen is HD`, `3D picture image` (the 3D picture at its own size, see Graphics).

---

## Make it sharper: a bigger screen

For crisp straight edges, give your game a 320×240 screen. Switch to
**JavaScript** and add this at the top of your code:

```typescript
namespace userconfig {
    export const ARCADE_SCREEN_WIDTH = 320
    export const ARCADE_SCREEN_HEIGHT = 240
}
```

The 3D world adapts by itself. This works in the browser; handheld consoles
cannot show a bigger screen.

---

## Building

### Blocks

`set block`, `fill box` and `remove block` place single cubes or whole boxes of a material.
Materials come from a menu (grass, stone, brick…), or use `block in color` for any of the 16 colours.

### Parts

Big pieces made of cubes: **block, stairs, ball, tower, house, tree, hole**.

```blocks
let house = Arcade3D.createPart(Shape3D.House, Arcade3D.material(Block3D.Wood), 7, 4, 7, 10, 0, 10)
house.paint(Arcade3D.material(Block3D.Brick))
house.move(0, 0, 3)
```

When a part moves or is removed, what was there before comes back.

### Smooth shapes

Real slopes and curves instead of steps: **ramp, roof, pyramid, ball, cylinder, cone, dome**.

```blocks
Arcade3D.addSmooth(SmoothShape.Roof, Arcade3D.material(Block3D.Brick), 7, 3, 7, 10, 4, 10)
let hill = Arcade3D.createSmooth(SmoothShape.Ramp, Arcade3D.material(Block3D.Grass), 4, 2, 6, 3, 0, 3)
hill.turn()
```

- x, y and z are the lowest corner; width, height and depth are the size of its box.
  Halves are allowed, so a cone can sit exactly on a cylinder.
- **turn** gives a quarter turn: a ramp then rises to another side.
- They are solid. The player walks up ramps and stands on roofs, and shots stop at them.
  Inside they are filled with invisible blocks; `get block` reports those as 99.

### Models: groups that stay together

```blocks
let house = Arcade3D.createPart(Shape3D.House, Arcade3D.material(Block3D.Wood), 7, 4, 7, 10, 0, 10)
let roof = Arcade3D.createSmooth(SmoothShape.Roof, Arcade3D.material(Block3D.Brick), 7, 3, 7, 10, 4, 10)
let home = Arcade3D.createModel()
home.addPart(house)
home.addSmooth(roof)
let home2 = home.copyTo(20, 0, 10)
home2.paint(Arcade3D.material(Block3D.Stone))
```

**move**, **put at**, **copy**, **paint** and **remove** work on everything in the model at once.

### Levels from a picture or a tilemap

- `build level from picture`: every pixel is a block; colours are walls.
  Red, pink and yellow pixels are spots for enemies, the player and coins.
- `build 3D level from tilemap`: draw the level in the tilemap editor. Wall tiles become
  high blocks, and every tile keeps its own picture.
- `on every [tile] put [part]`, `on every [tile] put enemy`, `put player on [tile]`.

---

## Player, enemies and things

- `new 3D enemy`: zombie, slime, spider, ghost, robot or giant. Then **chases player**,
  **walks around**, **runs away** or **stands still**.
- `new 3D thing from picture`: any picture becomes a thick 3D object (coins, keys, hearts).
- `new empty 3D thing` + `add box`: build your own enemy from boxes. Legs can swing.
- `player shoots`, `when a shot hits`, `when player touches`, `when 3D … is defeated`.

---

## The look

### Light and quality (with sliders)

| Block | What it does |
|---|---|
| `3D picture quality [4]` | 1 (fastest) to 5 (best). 1: big pixels, nothing extra. 2: big pixels with outlines, corner shadows and smooth light. 3: every pixel. 4: and shadows that follow every block (what `start 3D game` uses). 5: and you see further, with stronger corners |
| `3D light like [day]` | ready-made light with its sky: day, morning, evening, night, cave, studio |
| `set 3D light: sun [65] ambient [40] shadows [55] corners [60]` | sun: how bright the sunny sides are. Ambient: the light everywhere. Shadows: how much darker a shadow on the ground is. Corners: how dark corners and the foot of walls get. All 0 to 100 |
| `3D sun from [220] ° at height [55] °` | where the sun is: direction like the player's (0 in front, 90 to the right) and height (low = long shadows) |
| `3D shadow darkness [55]` | only the darkness of shadows on the ground, 0 to 100 |
| `3D outline style [soft]` | soft: each outline is its face's colour, two shades darker, so borders look smooth. Sharp: one colour (black) |
| `3D pixel size [1]` | 1 draws every screen pixel, 2 draws 2x2, 4 draws 4x4: bigger is faster. Good with a big screen (640x480) |

Note: quality does not change the size of the screen. For the sharpest picture use a 320x240 screen (see "Make it sharper").

### More looks

`start 3D game` turns all of these on. Each has its own block in **Look** to change or switch off:

| Block | What it does |
|---|---|
| `3D colors [made for 3D]` | a palette made for 3D: real dark greens, browns, stone greys and a soft sky. Pick `classic Arcade` for the normal colours (this changes the colours of the whole game, sprites too) |
| `3D soft corner shadows [on] strength 5` | corners, the foot of walls and the places where things touch the ground get softly darker (strength 0 to 10) |
| `3D smooth light on round shapes [on]` | balls, domes, cylinders and cones fade smoothly from light to dark |
| `3D sky from [top] at the top to [colour] at the horizon` | a smooth sky gradient that moves as you look up and down |
| `3D fog [on] from 18 to 44 blocks` | far things fade into the horizon colour; nothing past the far distance is drawn |
| `3D outline edges [on] in colour [black]` | thin lines where faces meet and around everything |
| `smooth shading (dither)` (under More, Materials) | soft steps between light and shadow |

Shadows: blocks and smooth shapes cast shadows on the ground and on each other.

### Insane graphics (0.19)

| Block | What it does |
|---|---|
| `3D picture quality [6]` | 6 is "insane": everything below on at once (slowest, sharpest) |
| `3D shine [60]` | highlights where the sun shines back at you; they move as the camera moves. Metal, water and glass shine most |
| `add 3D light at x y z radius [5] brightness [80]` | a lamp: a soft pool of light on everything near it. Gives its number for `move 3D light`, `set 3D light brightness` and `remove 3D light` |
| `3D day and night every [120] seconds` | the sun goes round; the light, the sky and every shadow follow it. `3D time of day [10]` sets the hour (6 sunrise, 12 noon, 18 sunset) |
| `3D things cast shadows [on]` | enemies and things cast shadows shaped like themselves, which move with them and with the sun |
| `3D outline style [neon]` | glowing lines in each face's own colour (`3D neon colour` picks one colour for all) |
| `3D vector look [on]` | dark faces with neon lines, like an old vector arcade game |
| `3D crisp edges [on]` | with big 3D pixels, the outlines stay 1 screen pixel thin and sharp |
| `3D fine light [on]` | big faces are lit in small pieces, so lamps make round pools and highlights are spots |

Example: a lamp that follows the player

```typescript
let lamp = Arcade3D.addLight(0, 1.5, 0, 5, 90)
game.onUpdate(function () {
    Arcade3D.moveLight(lamp, Arcade3D.playerPosition(Axis3D.X), 1.5, Arcade3D.playerPosition(Axis3D.Z))
})
```

Things and enemies are now lit by the real sun (their sunny sides change when the sun moves).

---

## What's new in 0.19

- **Insane graphics**: picture quality 6, shine that follows the camera, lamps, a day and night
  cycle where every shadow follows the sun, shadows under things and enemies, neon outlines, the
  vector look and crisp edges. See "Insane graphics" above.
- **Shadows follow a moving sun smoothly**: a few parts of the world get new shadows each picture,
  so the sun can move all the time without the game stopping to redo the whole world.
- Things and enemies are lit by the sun you set, not by a fixed light.

## What's new in 0.18

- **A smooth HD sky**: the sky is drawn at the full screen resolution with a fine blend, also while
  the 3D picture uses bigger pixels. `3D sky from [top] to [horizon] || through [middle]` can fade
  through three colours; the day, morning and evening light presets use this.
- **Placing blocks looks calm**: the frame that rebuilds the world after you place or remove a block
  is no longer counted by the FPS goal, so the picture doesn't jump to big pixels.
- **Gentler movement**: the FPS goal changes the pixel size one step at a time, never makes the
  moving picture smaller than about 240 pixels wide, and starts with big pixels, so a 1080p game
  doesn't wait seconds for its first picture.

## What's new in 0.17

- **Faster**: the depth of each pixel is kept in a plain list that never has to be cleared, outlines
  read it directly, and with bigger pixels the 3D picture is scaled straight onto the screen. In the
  simulator a busy 1080p world draws about 15% faster, and the FPS goal reacts at once when a
  picture is far too slow.
- **3D HD preset** (speed, balanced, sharp): one block for a 1080p game (see Guide 6).
- **3D picture image**: with bigger pixels the 3D picture is no longer the background image.
  If your code reads `scene.backgroundImage()` to look at the 3D picture, use `3D picture image`
  instead (it is the picture at its own size: the screen size divided by the pixel size).

## 1080p HD (0.16)

`3D picture resolution` picks how sharp the picture is, from 1080p HD (1920x1080) down to 90p
(160x90). Pixel sizes go up to 12. See **Guide 6** for the screen lines and the presets.

## Graphics (new in 0.15)

Everything about how sharp and how fast the picture is, in its own **Graphics** section:
picture quality, graphics fast/sharp, pixel size, outlines, outline style, corner shadows
and smooth light, and these new FPS blocks:

| Block | What it does |
|---|---|
| `3D frames per second goal [30]` | Bigger 3D pixels **only when that really reaches the goal** (or makes it at least 1.4 times faster). It measures every pixel size it tries. If the rest of your game is the slow part, it stays sharp, because bigger pixels would only look worse. 0 = off (the default: always the size you set). Optional: the biggest pixels it may use. |
| `3D sharp picture when still [on]` | With a goal: as soon as nothing moves, one sharp picture |
| `3D most frames per second [30]` | A limit, to leave time for the rest of your game. 0 = no limit |
| `3D show FPS [on]` | Frames per second and the 3D picture size in the bottom corner |
| `3D FPS`, `3D time per picture (ms)`, `3D pixel size now` | To show or use in your own code |

In the simulator, a 320x240 world with 70 towers at quality 5 went from 7 to about 20 frames
per second with a goal of 30, and turned sharp again whenever the camera stopped.

## Speed and problems

| Block | What it does |
|---|---|
| `3D graphics sharp / fast` | fast draws 2×2 pixels: blockier, but about 4 times less work |
| `3D view distance 24 blocks` | only draws what is near: faster in big worlds |
| `3D problem message` | the last mistake the engine noticed, in plain words |
| `show 3D problems on screen` | problems pop up on screen (they always go to the console) |

A still scene is not drawn again until something moves, so the game stays light.

---

## Using your own camera

`start 3D game` does not take over the camera. The player only moves the camera
once you use a player block (put player, buttons move player, player looks…).
Without those, the camera blocks under **More → Camera** are yours.

---

## For experts (under More)

Camera position and rotation, field of view, ambient and sun light, material
colours, shade ramps and textures, the render box, the tilemap engine that
follows tile changes, moving blocks with gravity and collisions, and screen
helpers (`toScreen`, `screenRay`, `depthAt`) for your own drawing.
