# Drawing the scenes

The drawings are half the feeling. Draw *their* year: the actual shop, their street, the bird that keeps coming back. Give 6 to 9 slides a drawing and leave the rest as type on colour.

`art` is the inside of an `<svg>`, with no `<svg>` tag. The canvas is **900×320** (500×170 in a `pair`, 900×400 in a `reveal`).

**Where things go**
- Phones crop the sides and show roughly x 290 to 610. Keep whatever the picture is about inside that.
- The page's buttons sit just below the canvas. Extend the ground well past the bottom so colour continues behind them, for example `M0 250H900V600H0z`.
- Leave the sky empty. The slide's `bg` is the sky.
- Wide screens show more than 900 units. Put `class="wide"` on ground, hills, sea, walls and star groups. They are mirrored past both edges, so a hill should end at the same kind of slope it starts with. Don't put it on single objects.

**Style**
- Flat shapes, 4 to 6 colours per scene, taken from the slide's own colours.
- Big, simple silhouettes. Layer them: far hills, near ground, then the subject, then one small detail that only they would notice (the chipped mug, the third chair).
- A person can be a circle and a curve, seen from far away. Don't try faces or portraits.
- Repeat the story's main object through the deck, and change its setting as the year moves on.
- No text inside drawings, no logos, no brand marks, no emoji.

**Movement** (it stops by itself for people who prefer less motion)
- `class="bob"` on a `<g>` makes it gently bounce. Put the position on an outer `<g transform>`.
- `class="dash"` on a stroked line makes a moving road. Draw it from x -1830 to 2700.

**In a `reveal`**, `class="off"` fades out and `class="onn"` fades in when they press the button. Curtain closed and then open, an empty field and then a full one, a blank wall and then the finished painting. Set `bgAfter` and `fgAfter` if the mood of the whole slide changes.

**Not allowed:** scripts, outside images or links, `foreignObject`, event attributes. `href="#id"` and `url(#id)` are fine. Gradients go in `defs`.

A small example, a lit window at night on `"bg": "#1d1a33"`:

```svg
<g class="wide" fill="#fff3df"><circle cx="120" cy="50" r="2"/><circle cx="420" cy="30" r="2"/><circle cx="760" cy="70" r="2"/></g>
<path class="wide" d="M0 250H900V600H0z" fill="#100e20"/>
<path d="M330 260V140l120-70 120 70v120z" fill="#3a3564"/>
<path d="M470 165h60v50h-60z" fill="#ffcf70"/>
```

Look at every drawing after building. If you can't tell what it is in a second, simplify it.
