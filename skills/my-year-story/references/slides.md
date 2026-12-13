# Writing story.json

```json
{
  "title": "Browser tab title",
  "lang": "en",
  "music": "lofi",
  "theme": { "ink": "#2a1a14", "paper": "#fff3df", "accent": "#ffb54a", "display": "Gabarito", "body": "Figtree" },
  "defs": "<g id=\"loaf\">…</g>",
  "tidied": [{ "shown": "every day", "original": "ever day" }],
  "slides": [ { "type": "cover", "…": "…" } ]
}
```

- `ink` is a very dark colour and `paper` a very light one. They make the buttons, chat bubbles, letter and share card. `accent` colours the card's numbers.
- `display` and `body` are Google Fonts with weights 600 and 800 (display) and 400, 600 and 800 (body). Pick a pair that suits the person, for example Fredoka, Baloo 2, Outfit, Sora, Unbounded, Young Serif or Rubik. Don't default to the pair above.
- `music`: `amapiano`, `afrobeats`, `house`, `hiphop`, `lofi`, `piano` or `none`. It is generated in the page and starts only when they press Start.
- `defs`: drawings used more than once, then placed with `<use href="#loaf">`.
- `tidied`: quotes where you fixed a typo. `shown` is the part between any `…` exactly as it appears on the slide; `original` is what they typed.

## On every slide

| Field | What it is |
|---|---|
| `type` | one of the types below |
| `bg`, `fg` | background and text colour. Contrast must be at least 4.5. Let the colours follow the story, and don't repeat a background on neighbouring slides |
| `music` | 0 = soft pads only, 1 = light (the default), 2 = full beat. Use 0 for quiet scenes |
| `when` | a short date line, such as `Tuesday 21 April` |
| `title` | up to about 70 characters |
| `quote` | their exact words, without quote marks (the page adds them). Use `…` for a cut. One message per quote |
| `text` | your line. Keep it short |
| `foot` | small print |
| `art`, `alt` | a drawing and a description of it. See art.md |

Anything inside curly quotes “like this”, in any text field, is also checked against their messages. Use curly quotes only for their words.

## Types

| Type | Extra fields | Use it for |
|---|---|---|
| `cover` | `button`; needs `art` | The title image. Must be first |
| `scene` | `big: true` for a huge title | Most story beats. `art` is optional |
| `dates` | `rows: [{label, result, done}]` | Deadlines that came and went, attempts. `done: true` crosses it out |
| `chat` | `bubbles: [{quote, note}]`, `typed: false` | Their first message (it types itself out), or how they broke big news |
| `pair` | `left` and `right`, each `{bg, fg, when, title, quote, text, art, alt}` | Two lives or two moments that rhyme. Art here is 500×170 |
| `morning` | `cells: [{big, text}]`, four of them | One day, hour by hour |
| `days` | `stats: [{big, text}]`, three of them | A calendar of their active days, filled in for you. Needs an export |
| `quiz` | `options`, `answer`, `right`, `wrong`, `reveal`, `after`, `bars: [{label, count, value}]` | Guess how often you said X. `count` is what `story.mjs count` searches for, such as `okay\|ok`. Needs an export |
| `quotes` | `items: [{quote, note}]`, three to five | Everything they called beautiful, crazy or funny |
| `steps` | `items: ["…"]`, three | Their best story, beat by beat |
| `cards` | `items: [{title, text}]`, four or six | Small days, or the roast |
| `reveal` | `before: {when, title, text, quote}`, `button`, `after: {quote, title}`, `bgAfter`, `fgAfter`; needs `art` | The payoff. They press the button and the scene changes. Art here is 900×400 |
| `letter` | `to`, `paragraphs: ["…"]`, `from` | Four to six short paragraphs |
| `todo` | `items: ["…"]`, five to seven | Things they said they want. Ticks are saved on their device |
| `share` | `heading`, `line`, `stats: [{big, text}]` (up to six), `quote`, `sign`, `text` | Must be last. Only things safe for strangers to read. Uses the cover drawing unless you give `art` |

For `quiz`, `answer` must match one of the `options` exactly. `reveal` is the line after "right" or "wrong", such as `1,204 times.`

Phones show about 60 words on a slide that has a drawing and 110 on one without.
