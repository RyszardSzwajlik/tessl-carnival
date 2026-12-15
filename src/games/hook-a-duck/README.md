# Hook a Duck

Rubber ducks float round a stream in a loop. Lower the hook to catch one as it
passes.

## How to play

- Move the mouse to choose where the hook goes down. The ring shows where it
  will land.
- Click to cast: the hook drops into the stream, catches the duck it lands on,
  if any, and comes back up. You can't cast again until it is back up.
- You have 10 casts. The round ends when the last cast is back up.
- Click again on the game over screen to play another round.

## Scoring

Each duck has a number on its base, and catching it scores that number. The
eight ducks on the stream are numbered 1, 2, 3, 5, 1, 2, 3 and 10. A caught
duck goes back on the far side of the stream. A cast that lands in empty water
scores nothing.

Your final score is saved to the carnival's score board when the round ends.

## Files

- `game.ts`: the game logic (`createState`, `cast`, `step`, `duckPosition`,
  `duckUnderHook`) and the `hookADuck` entry, the default export the midway
  finds.
- `game.test.ts`: tests for the game logic.
