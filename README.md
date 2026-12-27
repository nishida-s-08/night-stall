# Night Stall

A to-do list. Each task you finish lights a lamp at a small ramen and oden stall by a river in Japan. When the list is done, the red curtain comes out and it opens for the night.

**[Open it](https://nishida-s-08.github.io/night-stall/)**. No sign-up. Your list stays in your browser. Install it from the browser menu and it opens like an app, also without a connection. [日本語](README.ja.md)

![Four tasks are ticked off one by one. Lamps come on at the stall and the red curtain slides out](stall.webp)

## How the light works

The stall is a Blender scene, and nothing is rendered live in 3D. Light adds up, so the scene was rendered once per lamp with every other lamp off: the city, two paper lanterns, the front light, two bulbs and a fluorescent tube. A fragment shader sums those pictures with a weight for each lamp, then applies the tone mapping.

- Turning a lamp on is one number going from 0 to 1, and the reflections in the wet road are correct because they were rendered.
- Bulbs come on at once, the tube flickers first, paper lanterns warm up slowly.
- There are two sets, without and with the curtain, wiped from left to right when the stall opens.
- Each picture is stored as `(x / max)^(1/3)` in 8-bit WebP so the dark areas survive. Wide and tall versions together are under 1 MB.
- Steam and river ripples are noise in the same shader.

No framework and no build step. `app.js` is the whole thing.

## Run it

```bash
python3 -m http.server
```

## Credits

Textures and night sky lighting in the Blender scene come from [Poly Haven](https://polyhaven.com) (CC0). The scene and the code were written with Claude Code.

MIT

## More places

- [Yokocho](https://github.com/nishida-s-08/yokocho): type your name and every shop in a back alley is named after you
- [Seaside Local](https://github.com/nishida-s-08/seaside-local): a focus timer that is one stop on a train by the sea

The hosted page counts visits with [GoatCounter](https://www.goatcounter.com/): page path, title, referring site and screen width, without cookies. Copies you host yourself are not counted.
