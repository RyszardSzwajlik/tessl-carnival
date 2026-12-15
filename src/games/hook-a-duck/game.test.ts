import { describe, expect, it } from 'vitest';
import {
  CASTS,
  CATCH_RADIUS,
  DROP_TIME,
  DUCK_SPEED,
  DUCK_VALUES,
  cast,
  createState,
  duckPosition,
  duckUnderHook,
  step,
} from './game';

describe('hook a duck', () => {
  it('starts with every cast left, no score and a duck for each value', () => {
    const state = createState();
    expect(state.casts).toBe(CASTS);
    expect(state.score).toBe(0);
    expect(state.phase).toBe('playing');
    expect(state.ducks.map((d) => d.value)).toEqual([...DUCK_VALUES]);
  });

  it('uses one cast each time the hook goes down', () => {
    const state = createState();
    expect(cast(state, 400, 400)).toBe(true);
    expect(state.casts).toBe(CASTS - 1);
    expect(state.cast).not.toBeNull();
  });

  it('cannot cast again while the hook is still in the water', () => {
    const state = createState();
    cast(state, 400, 400);
    expect(cast(state, 400, 400)).toBe(false);
    expect(state.casts).toBe(CASTS - 1);
  });

  it('cannot cast once the casts run out', () => {
    const state = createState();
    state.casts = 0;
    expect(cast(state, 400, 400)).toBe(false);
  });

  it('floats the ducks round the stream in a loop', () => {
    const state = createState();
    const start = state.ducks[0].angle;
    step(state, 1);
    expect(state.ducks[0].angle).not.toBe(start);
    for (let i = 0; i < 100; i++) step(state, 1);
    for (const duck of state.ducks) {
      expect(duck.angle).toBeGreaterThanOrEqual(0);
      expect(duck.angle).toBeLessThan(Math.PI * 2);
    }
  });

  it('scores the number on the duck the hook lands on', () => {
    const state = createState();
    state.ducks = [{ angle: 1, value: 5 }];
    // Aim where the duck will be when the hook reaches the water.
    const landing = duckPosition({ angle: 1 + DUCK_SPEED * DROP_TIME, value: 5 });
    cast(state, landing.x, landing.y);
    step(state, DROP_TIME);
    expect(state.score).toBe(5);
    expect(state.cast?.caught).toBe(5);
  });

  it('scores nothing when the hook lands in empty water', () => {
    const state = createState();
    state.ducks = [{ angle: 0, value: 10 }];
    cast(state, 0, 0);
    step(state, DROP_TIME);
    expect(state.score).toBe(0);
    expect(state.cast?.caught).toBeNull();
  });

  it('catches only once per cast', () => {
    const state = createState();
    state.ducks = [{ angle: Math.PI / 2, value: 3 }];
    const { x, y } = duckPosition({ angle: Math.PI / 2 + DUCK_SPEED * DROP_TIME, value: 3 });
    cast(state, x, y);
    step(state, DROP_TIME);
    step(state, 0.01);
    expect(state.score).toBe(3);
  });

  it('picks the closest duck within reach of the hook', () => {
    const near = { angle: 0, value: 1 };
    const far = { angle: 0.05, value: 10 };
    const { x, y } = duckPosition(near);
    expect(duckUnderHook([far, near], x, y)).toBe(near);
    expect(duckUnderHook([near], x + CATCH_RADIUS + 1, y)).toBeUndefined();
  });

  it('ends the round when the last cast is back up', () => {
    const state = createState();
    state.casts = 1;
    cast(state, 0, 0);
    step(state, DROP_TIME);
    expect(state.phase).toBe('playing');
    step(state, DROP_TIME);
    expect(state.phase).toBe('over');
  });
});
