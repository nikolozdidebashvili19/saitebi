import { describe, expect, it } from "vitest";
import { demoDelay, demoReducer, INITIAL_DEMO, type DemoState } from "./edit-demo-state";

const lengths = [5, 8, 3];

function playToEnd(state: DemoState): { state: DemoState; steps: string[]; ms: number } {
  const steps: string[] = [];
  let now = 1000;
  for (let i = 0; state.running && i < 1000; i++) {
    const step = `${state.example}:${state.phase}`;
    if (steps.at(-1) !== step) steps.push(step);
    now += demoDelay(state, lengths[state.example]);
    state = demoReducer(state, { type: "tick", now, lengths });
  }
  return { state, steps, ms: now - 1000 };
}

describe("editing demo", () => {
  it("plays every example once, then stops on the last result", () => {
    const { state, steps, ms } = playToEnd(demoReducer(INITIAL_DEMO, { type: "play", example: 0, auto: true }));
    expect(steps).toEqual(["0:draw", "0:write", "0:done", "1:draw", "1:write", "1:done", "2:draw", "2:write", "2:done"]);
    expect(state).toMatchObject({ example: 2, phase: "done", running: false, auto: false });
    expect(ms).toBeLessThan(20_000);
  });

  it("plays only the chosen example and keeps its result", () => {
    const { state, steps } = playToEnd(demoReducer(INITIAL_DEMO, { type: "play", example: 1, auto: false }));
    expect(steps).toEqual(["1:draw", "1:write"]);
    expect(state).toMatchObject({ example: 1, phase: "done", running: false });
  });

  it("types by elapsed time when ticks arrive late", () => {
    let state = demoReducer(INITIAL_DEMO, { type: "play", example: 1, auto: false });
    state = demoReducer(state, { type: "tick", now: 1000, lengths });
    state = demoReducer(state, { type: "tick", now: 2000, lengths });
    expect(state.typed).toBe(lengths[1]);
  });

  it("stops, undoes and ignores later ticks", () => {
    const playing = demoReducer(INITIAL_DEMO, { type: "play", example: 2, auto: true });
    const stopped = demoReducer(playing, { type: "stop" });
    expect(stopped).toMatchObject({ phase: "write", running: false });
    expect(demoReducer(stopped, { type: "tick", now: 9000, lengths })).toBe(stopped);

    const shown = demoReducer(INITIAL_DEMO, { type: "show", example: 2 });
    expect(shown).toMatchObject({ example: 2, phase: "done", running: false });
    expect(demoReducer(shown, { type: "undo" })).toMatchObject({ example: 2, phase: "write" });
  });
});
