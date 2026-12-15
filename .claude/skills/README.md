# Project skills

Skills that Claude Code loads for this repository. Each one is a folder with a `SKILL.md`.

| Skill         | Use it to                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------- |
| `learn-taste` | Turn the design corrections from a session into rules in `docs/design-system.md`, or checks |
| `break-ui`    | Load worst-case history data into a fresh profile, screenshot the pages, report what broke  |
| `animate`     | Build one animation: decide whether it should move at all, then purpose, curve, duration     |
| `find-animation-opportunities` | Audit the UI for places that should animate and reject the ones that should not (read-only) |
| `review-animations` | Review motion code against a strict craft bar                                          |
| `interrupt-ui` | Interrupt every animation halfway and fix the ones that jump, restart or block            |

All are adapted from [emilkowalski/skills](https://github.com/emilkowalski/skills) under the MIT
license in `LICENSE.emilkowalski`: `learn-taste` and `break-ui` at commit
`8191efe18fc813cc77854c0b7dc10960d18130fa`, the four animation skills at
`8660acef2380863cd8a6f40febd208e4f396d0d2`. Each
`SKILL.md` notes what was changed. To pick up upstream changes, diff the upstream folder at a newer
commit against that commit and apply what still fits.
