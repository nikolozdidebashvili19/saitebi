/** Timeline of the landing page's editing demo: circle an area, write a request, see the change. */

export type DemoPhase = "draw" | "write" | "done";

export interface DemoState {
  example: number;
  phase: DemoPhase;
  /** Characters of the request shown so far. */
  typed: number;
  startedAt: number;
  running: boolean;
  /** Plays on to the next example by itself. */
  auto: boolean;
}

export type DemoAction =
  | { type: "play"; example: number; auto: boolean }
  /** Jump straight to the result, for visitors who prefer reduced motion. */
  | { type: "show"; example: number }
  | { type: "tick"; now: number; lengths: readonly number[] }
  | { type: "stop" }
  | { type: "undo" };

const MS_PER_CHARACTER = 55;
const ALL = Number.MAX_SAFE_INTEGER;

/** Still frame shown before anything plays: the area is circled and the request is written. */
export const INITIAL_DEMO: DemoState = { example: 0, phase: "write", typed: ALL, startedAt: 0, running: false, auto: false };

const start = (example: number, auto: boolean): DemoState => ({
  example,
  phase: "draw",
  typed: 0,
  startedAt: 0,
  running: true,
  auto,
});

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  const still = { ...state, typed: ALL, running: false, auto: false };
  switch (action.type) {
    case "play":
      return start(action.example, action.auto);
    case "show":
      return { ...still, example: action.example, phase: "done" };
    case "stop":
      return { ...still, phase: state.phase === "done" ? "done" : "write" };
    case "undo":
      return { ...still, phase: "write" };
    case "tick":
      return tick(state, action.now, action.lengths);
  }
}

function tick(state: DemoState, now: number, lengths: readonly number[]): DemoState {
  if (!state.running) return state;
  const length = lengths[state.example];
  switch (state.phase) {
    case "draw":
      return { ...state, phase: "write", typed: 1, startedAt: now };
    case "write":
      if (state.typed >= length) return { ...state, phase: "done", running: state.auto };
      // Based on elapsed time, so slow devices and throttled tabs do not stretch the typing.
      return { ...state, typed: Math.min(length, 1 + Math.floor((now - state.startedAt) / MS_PER_CHARACTER)) };
    case "done":
      return state.example + 1 < lengths.length ? start(state.example + 1, true) : { ...state, running: false, auto: false };
  }
}

/** Time until the next tick. */
export function demoDelay(state: DemoState, length: number): number {
  if (state.phase === "draw") return 1200;
  if (state.phase === "done") return 3000;
  return state.typed < length ? MS_PER_CHARACTER : 700;
}
