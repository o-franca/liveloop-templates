# Contributing templates

Thanks for helping grow Liveloop's template library!

## Propose an idea
Open a **template idea** issue describing the template, its fields (the blanks
the author fills), and what the finished loop does. Sketches/screenshots help.

## Submit a template (PR)
1. Add `lib/templates/seed/<id>.ts` exporting a `SeedTemplate` (see
   `lib/templates/seed/types.ts` and the existing templates).
2. Follow the rules in the README: self-contained, inputs escaped, 9:16 design
   viewport, no external network, media wired through the platform (don't draw
   your own pause/sound).
3. Keep `build(values)` returning a single HTML string. Vary by the fields.
4. Be kind to the sandbox: lazy-create one AudioContext for SFX, use
   `requestAnimationFrame`, pause on `window.liveloop.onVisibility(false)`.

A maintainer reviews and integrates accepted templates into the Liveloop app.

## Note on rights
By contributing you agree your contribution is licensed under this repo's MIT
license. (The Liveloop application is a separate, proprietary project.)
