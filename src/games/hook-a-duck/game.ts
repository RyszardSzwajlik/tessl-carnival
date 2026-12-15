import { canvasFont, recordScore, theme, type CarnivalGame } from '../../carnival';

const { width: WIDTH, height: HEIGHT } = theme.canvas;

export const CASTS = 10;
/** The stream is an oval loop the ducks float round. */
export const STREAM = { x: WIDTH / 2, y: 280, rx: 300, ry: 140 } as const;
/** Radians per second round the loop. */
export const DUCK_SPEED = 0.5;
/** The number on each duck's base, in order round the loop. */
export const DUCK_VALUES = [1, 2, 3, 5, 1, 2, 3, 10] as const;
export const DUCK_RADIUS = 20;
/** How close the hook has to land to a duck to catch it. */
export const CATCH_RADIUS = 26;
/** Seconds for the hook to go down to the water, and again to come back up. */
export const DROP_TIME = 0.35;
const ROD_Y = 50;

export interface Duck {
  /** Where the duck is round the loop, in radians. */
  angle: number;
  value: number;
}

export interface Cast {
  x: number;
  y: number;
  /** Seconds since the cast started. */
  time: number;
  /** The value of the duck on the hook, once it has caught one. */
  caught: number | null;
}

export interface HookADuckState {
  ducks: Duck[];
  cast: Cast | null;
  casts: number;
  score: number;
  phase: 'playing' | 'over';
}

export function createState(): HookADuckState {
  const ducks = DUCK_VALUES.map((value, i) => ({
    angle: (Math.PI * 2 * i) / DUCK_VALUES.length,
    value,
  }));
  return { ducks, cast: null, casts: CASTS, score: 0, phase: 'playing' };
}

export function duckPosition(duck: Duck): { x: number; y: number } {
  return {
    x: STREAM.x + STREAM.rx * Math.cos(duck.angle),
    y: STREAM.y + STREAM.ry * Math.sin(duck.angle),
  };
}

/** The duck closest to the point, if one is within reach of the hook. */
export function duckUnderHook(ducks: readonly Duck[], x: number, y: number): Duck | undefined {
  let best: Duck | undefined;
  let bestDistance = CATCH_RADIUS;
  for (const duck of ducks) {
    const pos = duckPosition(duck);
    const distance = Math.hypot(pos.x - x, pos.y - y);
    if (distance <= bestDistance) {
      best = duck;
      bestDistance = distance;
    }
  }
  return best;
}

/** Lowers the hook at a point. Returns false if the hook can't be cast. */
export function cast(state: HookADuckState, x: number, y: number): boolean {
  if (state.phase !== 'playing' || state.casts === 0 || state.cast) return false;
  state.cast = { x, y, time: 0, caught: null };
  state.casts -= 1;
  return true;
}

/** Advances the game by `dt` seconds. */
export function step(state: HookADuckState, dt: number): void {
  for (const duck of state.ducks) {
    duck.angle = (duck.angle + DUCK_SPEED * dt) % (Math.PI * 2);
  }

  const current = state.cast;
  if (current) {
    const before = current.time;
    current.time += dt;
    // The hook reaches the water once per cast, and catches what is there.
    if (before < DROP_TIME && current.time >= DROP_TIME) {
      const duck = duckUnderHook(state.ducks, current.x, current.y);
      if (duck) {
        current.caught = duck.value;
        state.score += duck.value;
        // Put the caught duck back on the far side of the stream.
        duck.angle = (duck.angle + Math.PI) % (Math.PI * 2);
      }
    }
    if (current.time >= DROP_TIME * 2) state.cast = null;
  }

  if (state.casts === 0 && !state.cast) state.phase = 'over';
}

/** How far down the hook is, from 0 (up at the rod) to 1 (in the water). */
function hookDepth(current: Cast): number {
  const t = current.time / DROP_TIME;
  return t <= 1 ? t : Math.max(0, 2 - t);
}

function drawDuck(ctx: CanvasRenderingContext2D, x: number, y: number, value: number) {
  const { colors } = theme;
  ctx.fillStyle = colors.accent;
  ctx.beginPath();
  ctx.ellipse(x, y, DUCK_RADIUS, DUCK_RADIUS * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + DUCK_RADIUS * 0.6, y - DUCK_RADIUS * 0.7, DUCK_RADIUS * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.stripeA;
  ctx.beginPath();
  ctx.moveTo(x + DUCK_RADIUS, y - DUCK_RADIUS * 0.8);
  ctx.lineTo(x + DUCK_RADIUS * 1.4, y - DUCK_RADIUS * 0.65);
  ctx.lineTo(x + DUCK_RADIUS, y - DUCK_RADIUS * 0.5);
  ctx.fill();
  ctx.fillStyle = colors.background;
  ctx.font = canvasFont('small', 'bold');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(value), x - 2, y + 2);
  ctx.textBaseline = 'alphabetic';
}

function draw(ctx: CanvasRenderingContext2D, state: HookADuckState, aim: { x: number; y: number }) {
  const { colors } = theme;

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Booth awning.
  const stripe = WIDTH / 16;
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? colors.stripeA : colors.stripeB;
    ctx.fillRect(i * stripe, 0, stripe, 40);
  }

  // The stream, with wooden banks either side.
  ctx.lineWidth = 64;
  ctx.strokeStyle = colors.wood;
  ctx.beginPath();
  ctx.ellipse(STREAM.x, STREAM.y, STREAM.rx, STREAM.ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 52;
  ctx.strokeStyle = colors.water;
  ctx.stroke();

  for (const duck of state.ducks) {
    const pos = duckPosition(duck);
    drawDuck(ctx, pos.x, pos.y, duck.value);
  }

  // The rod hangs over the hook: over the aim, or over the cast in progress.
  const hookX = state.cast ? state.cast.x : aim.x;
  const targetY = state.cast ? state.cast.y : aim.y;
  const hookY = state.cast ? ROD_Y + (targetY - ROD_Y) * hookDepth(state.cast) : ROD_Y + 20;
  ctx.strokeStyle = colors.wood;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(WIDTH - 20, HEIGHT - 20);
  ctx.lineTo(hookX, ROD_Y);
  ctx.stroke();
  ctx.strokeStyle = colors.text;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(hookX, ROD_Y);
  ctx.lineTo(hookX, hookY);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(hookX, hookY - 6, 6, 0, Math.PI);
  ctx.stroke();
  if (state.cast?.caught != null) {
    drawDuck(ctx, hookX, hookY + DUCK_RADIUS, state.cast.caught);
  }

  // Where the hook will land.
  if (!state.cast && state.phase === 'playing') {
    ctx.strokeStyle = colors.muted;
    ctx.beginPath();
    ctx.arc(aim.x, aim.y, CATCH_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = colors.text;
  ctx.font = canvasFont('body', 'bold');
  ctx.textAlign = 'left';
  ctx.fillText(`Score ${state.score}`, 16, HEIGHT - 20);
  ctx.textAlign = 'center';
  ctx.fillText(`Casts ${state.casts}/${CASTS}`, WIDTH / 2, HEIGHT - 20);

  if (state.phase === 'over') {
    ctx.fillStyle = colors.background;
    ctx.globalAlpha = 0.8;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.fillStyle = colors.accent;
    ctx.font = canvasFont('title', 'bold');
    ctx.fillText(`Out of casts! You scored ${state.score}`, WIDTH / 2, HEIGHT / 2);
    ctx.fillStyle = colors.text;
    ctx.font = canvasFont('body');
    ctx.fillText('Click to play again', WIDTH / 2, HEIGHT / 2 + 40);
  }
}

export const hookADuck: CarnivalGame = {
  id: 'hook-a-duck',
  name: 'Hook a Duck',
  description: 'Hook the rubber ducks as they float by. The number on each duck is its score.',

  start(canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not available');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;

    let state = createState();
    let scoreRecorded = false;
    const aim = { x: STREAM.x, y: STREAM.y + STREAM.ry };

    const toCanvas = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * WIDTH,
        y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
      };
    };
    const onMove = (event: PointerEvent) => Object.assign(aim, toCanvas(event));
    const onDown = (event: PointerEvent) => {
      Object.assign(aim, toCanvas(event));
      if (state.phase === 'over') {
        state = createState();
        scoreRecorded = false;
      } else {
        cast(state, aim.x, aim.y);
      }
    };
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);

    let frame = 0;
    let last = performance.now();
    const loop = (time: number) => {
      // Cap the step so a background tab doesn't teleport everything.
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      step(state, dt);
      if (state.phase === 'over' && !scoreRecorded) {
        recordScore(hookADuck.id, state.score);
        scoreRecorded = true;
      }
      draw(ctx, state, aim);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
    };
  },
};

export default hookADuck;
