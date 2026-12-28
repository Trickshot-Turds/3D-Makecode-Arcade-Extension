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
| `3D pixel size [1]` (in Speed and problems) | 1 draws every screen pixel, 2 draws 2x2, 4 draws 4x4: bigger is faster. Good with a big screen (640x480) |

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

---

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
