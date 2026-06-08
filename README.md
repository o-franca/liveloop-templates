# Liveloop Templates

Open-source **templates** that power the **Create → "fill in the blanks"** flow
on [Liveloop](https://www.liveloop.space) — quizzes, games, polls, photo
booths, and more. Pick a template, fill in a few fields, publish a loop.

> The Liveloop **app** is proprietary. These **templates** are MIT-licensed and
> we welcome contributions — new templates, improvements, and ideas.

## What a template is

A template is a small TypeScript module that turns a few **fields** (the
"blanks" the author fills in) into a self-contained **HTML/JS artifact** that
runs inside Liveloop's sandboxed iframe.

```ts
export interface SeedTemplate {
  id: string;
  title: string;
  description: string;
  icon: string;                 // emoji
  fields: ReadonlyArray<SeedField>;   // text / number / color / select / list / image / quiz / choices …
  build: (values: Record<string, unknown>) => string;  // → the artifact HTML
}
```

See [`lib/templates/seed/types.ts`](./lib/templates/seed/types.ts) for the full
field contract, and the existing templates for reference:

| Template | File |
|---|---|
| Snake (arcade) | [`snake.ts`](./lib/templates/seed/snake.ts) |
| Quick quiz | [`quiz.ts`](./lib/templates/seed/quiz.ts) |
| Memory cards | [`memory.ts`](./lib/templates/seed/memory.ts) |
| Recipe card | [`recipe.ts`](./lib/templates/seed/recipe.ts) |
| Choose one (personality) | [`choose-four.ts`](./lib/templates/seed/choose-four.ts) |
| Spotlight reveal | [`spotlight.ts`](./lib/templates/seed/spotlight.ts) |
| Random pick (wheel) | [`wheel.ts`](./lib/templates/seed/wheel.ts) |
| Group chat (realtime) | [`group-chat.ts`](./lib/templates/seed/group-chat.ts) |
| Lead capture | [`lead-capture.ts`](./lib/templates/seed/lead-capture.ts) |

## The rules that keep loops safe + consistent

- **Self-contained.** No external scripts/fonts/network. Emoji + CSS + Canvas +
  inline JS only. The sandbox CSP blocks the rest.
- **9:16, fixed 360×640 design viewport.** No horizontal overflow.
- **Escape user input.** Every author-supplied text/color is escaped before it
  lands in HTML/CSS/JS (see how the existing templates do it).
- **Media controls.** If a template plays video/audio, it must be controllable
  by the platform chrome (pause/sound) — handled for you by
  [`media-controls.ts`](./lib/templates/media-controls.ts), which the registry
  appends to every build automatically. Don't hand-roll play/pause/mute UI.
- **The `window.liveloop` SDK** is available inside the loop: visibility
  pausing, per-viewer `storage`, shared `data` (polls/scoreboards), `realtime`.

## Contributing

We'd love new templates and improvements! Two ways:

1. **Have an idea?** Open a
   [**template idea**](../../issues/new?template=new_template.md) issue.
2. **Built one?** Open a PR adding `lib/templates/seed/<your-template>.ts`
   following the existing pattern. Keep it self-contained, escape inputs, and
   stay within the 9:16 design viewport.

See [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

MIT — see [LICENSE](./LICENSE). (The Liveloop app itself is proprietary.)
