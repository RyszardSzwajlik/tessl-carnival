---
name: review-carnival-house-rules
description: Review a change to a carnival game for the house rules in AGENTS.md that tooling does not enforce. Every game registers on the midway, reports scores through the shared scores module, and draws with the carnival's theme. Use as one lens in a code review run on changes under src/games/.
---

# Review lens: Carnival House Rules

Review the games under `src/games/` for house rules 1 to 3 in the root `AGENTS.md`. Each one keeps a game working with the rest of the carnival.

## Scope

- **Registration** Whether a game reaches the midway the way every game does: a folder `src/games/<game-id>/` whose `game.ts` default-exports its `CarnivalGame`, with an `id` matching the folder name. Watch for a change that registers a game by hand, in `src/games/index.ts` or `src/midway/`, when the folder alone is enough.
- **Scores** Whether a game reports each round's score with `recordScore(game.id, score)` from `src/carnival`, called once when a round ends. Look for a game that never reports, reports on every frame or more than once a round, reads or writes local storage itself, or keeps its own high score table.
- **Theme** Whether a game takes its colours, fonts and sizes from `theme` and `canvasFont` in `src/carnival/theme.ts`, not from hex colours, `rgb()` or named colours, or font strings of its own.

## Method

Read the house rules in the root `AGENTS.md` first. They define this lens, and they may have changed since it was written.

For each game folder the change touches, start at `game.ts`. Find where a round ends and follow the score from there to `recordScore`. For every value assigned to `fillStyle`, `strokeStyle`, `shadowColor`, `font` or a gradient stop, and every colour or font set on a DOM element, trace it back to `theme` or `canvasFont`.

Know what the code already enforces. `src/games/index.ts` throws when a `game.ts` has no default export or exports an `id` that is not its folder name. The midway then fails to load for every game, and `src/games/index.test.ts` fails in `npm run check`. `createRegistry` in `src/carnival/registry.ts` rejects ids that are not kebab-case and ids two games share.

## Threshold

Report a game that breaks rule 1, 2 or 3 in a way `npm run check` does not catch: a score that is never recorded, recorded more than once a round or kept outside the scores module, a colour or font that does not come from the theme, or registration done outside the game's own folder.

Do not report:

- Code outside the game folders. `src/carnival/` defines the theme and the scores module, `src/midway/palette.ts` has its own scenery colours, and `src/games/index.ts` is the registry, not a game.
- Values derived from the theme, such as `theme.canvas.width / 2`, a size scaled from `theme.font.body`, or a gradient built from `theme.colors`.
- Test data in `game.test.ts`, including scores and colours a test passes in.
- Anything lint, the type-checker or the tests already enforce, including the default export and id checks above. CI stops those before merge.
- The other house rules: testable logic, cleanup in `start`, the README, and one game per change. The default lenses cover what goes wrong there.

## Reporting

- Name the rule, the file and line, and the value or call that breaks it.
- State what the player or the carnival loses, and no more than that. A score kept outside `recordScore` never shows as the game's best score on its booth card. A colour or font of the game's own stops the booth matching the rest of the midway when the theme changes. Registering a game by hand works, but makes the next game's change touch shared code.
- State the fix: the `theme` key or `canvasFont` size to use, or where in the round's end to call `recordScore`.
