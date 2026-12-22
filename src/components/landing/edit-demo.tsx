"use client";

import { useEffect, useReducer, useRef } from "react";
import { Icon } from "@/components/ui/icon";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import { demoDelay, demoReducer, INITIAL_DEMO, type DemoPhase } from "./edit-demo-state";
import { SampleRestaurant, type RestaurantArea, type RestaurantLook } from "./sample-restaurant";

type DemoMessages = Messages["home"]["demo"];

const EXAMPLES = [
  { request: "background", area: "text", look: { green: true } },
  { request: "photo", area: "photo", look: { otherPhoto: true } },
  { request: "heading", area: "heading", look: { smallHeading: true } },
] as const satisfies readonly { request: keyof DemoMessages; area: RestaurantArea; look: RestaurantLook }[];

const PHASES: readonly DemoPhase[] = ["draw", "write", "done"];
const FOCUS = "focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white";
const TEXT_BUTTON = cn("min-h-11 cursor-pointer rounded-sm font-medium underline underline-offset-4", FOCUS);

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Shows what editing feels like. A scripted sample: it does not call the AI. */
export function EditDemo({ t, site }: { t: DemoMessages; site: Messages["home"]["samples"]["restaurantSite"] }) {
  const [state, dispatch] = useReducer(demoReducer, INITIAL_DEMO);
  const stage = useRef<HTMLDivElement>(null);
  const touched = useRef(false);

  const requests = EXAMPLES.map((example) => t[example.request]);
  const lengths = requests.map((request) => request.length);
  const example = EXAMPLES[state.example];
  const done = state.phase === "done";
  const delay = demoDelay(state, lengths[state.example]);

  // No dependency list on purpose: every state change schedules the next step.
  useEffect(() => {
    if (!state.running) return;
    const timer = setTimeout(() => dispatch({ type: "tick", now: Date.now(), lengths }), delay);
    return () => clearTimeout(timer);
  });

  // Plays once by itself, the first time it is seen.
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        timer = setTimeout(() => {
          if (!touched.current) dispatch({ type: "play", example: 0, auto: true });
        }, 900);
      },
      { threshold: 0.35 },
    );
    observer.observe(stage.current!);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, []);

  function play(index: number, auto: boolean) {
    touched.current = true;
    dispatch(prefersReducedMotion() ? { type: "show", example: index } : { type: "play", example: index, auto });
  }

  return (
    <div className="@container">
      <div className="flex flex-col gap-4.5 rounded-2xl bg-accent px-3.5 pt-5.5 pb-4.5 text-white @min-[860px]:grid @min-[860px]:grid-cols-[minmax(0,340px)_minmax(0,1fr)] @min-[860px]:grid-rows-[auto_1fr] @min-[860px]:gap-x-9 @min-[860px]:gap-y-7 @min-[860px]:p-9">
        <div>
          <h2 className="text-[clamp(25px,2.4vw,32px)] leading-[1.3] font-bold text-balance">{t.title}</h2>
          <ol className="mt-5 grid grid-cols-3 gap-1 @min-[860px]:grid-cols-1 @min-[860px]:gap-2">
            {PHASES.map((phase, i) => (
              <li
                key={phase}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-xl px-0.5 py-2.5 text-center text-[clamp(13px,4.4cqw,18px)] font-bold transition-colors duration-300 @min-[860px]:flex-row @min-[860px]:gap-3.5 @min-[860px]:px-3.5 @min-[860px]:text-[22px]",
                  state.phase === phase && "bg-white text-[#2b1466]",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "grid size-8.5 shrink-0 place-items-center rounded-full text-lg text-white",
                    state.phase === phase ? "bg-accent" : "bg-black/20",
                  )}
                >
                  {phase === "done" ? <Icon name="check" className="size-5" /> : i + 1}
                </span>
                {t[phase]}
              </li>
            ))}
          </ol>
        </div>

        <div ref={stage} aria-hidden className="relative pb-8.5 @min-[860px]:col-start-2 @min-[860px]:row-span-2 @min-[860px]:row-start-1 @min-[860px]:self-center">
          <div className="isolate overflow-hidden rounded-xl shadow-[0_18px_44px_rgb(30_8_84/0.38)]">
            <SampleRestaurant
              t={site}
              look={done ? example.look : undefined}
              selected={done ? undefined : example.area}
              adaptive
              sizes="(max-width: 960px) 100vw, 400px"
            />
          </div>
          <div className="absolute inset-x-[4%] bottom-0 flex min-h-17 items-center gap-3 rounded-xl bg-white py-2.5 pr-2.5 pl-4.5 text-foreground shadow-[0_14px_34px_rgb(30_8_84/0.4)] ring-3 ring-accent">
            <span className="min-w-0 flex-1 text-[clamp(17px,1.7vw,22px)] leading-[1.35] font-semibold">
              {requests[state.example].slice(0, state.typed)}
              {!done && <span className="ml-0.5 inline-block h-[1.15em] w-0.5 animate-caret bg-accent align-[-0.2em] motion-reduce:animate-none" />}
            </span>
            <span className={cn("grid size-12 shrink-0 place-items-center rounded-lg text-white", done ? "bg-success" : "bg-accent")}>
              <Icon name={done ? "check" : "arrow-right"} className="size-6" />
            </span>
          </div>
        </div>

        <div className="@min-[860px]:self-end">
          <p className="mb-2.5 text-[17px] font-semibold">{t.tryIt}</p>
          <div className="flex flex-col gap-2">
            {requests.map((request, i) => (
              <button
                key={request}
                type="button"
                aria-pressed={state.example === i}
                onClick={() => play(i, false)}
                className={cn(
                  "min-h-12 cursor-pointer rounded-lg px-4 py-2.5 text-left font-medium transition-colors duration-150",
                  FOCUS,
                  state.example === i ? "bg-white text-[#2b1466]" : "bg-black/20 hover:bg-black/30",
                )}
              >
                {request}
              </button>
            ))}
          </div>
          <div className="mt-1.5 flex min-h-11 gap-6">
            {state.auto ? (
              <button type="button" onClick={() => dispatch({ type: "stop" })} className={TEXT_BUTTON}>
                {t.stop}
              </button>
            ) : (
              <button type="button" onClick={() => play(0, true)} className={TEXT_BUTTON}>
                {t.replay}
              </button>
            )}
            {done && !state.running && (
              <button type="button" onClick={() => dispatch({ type: "undo" })} className={TEXT_BUTTON}>
                {t.undo}
              </button>
            )}
          </div>
          <p role="status" className="sr-only">
            {done && !state.running ? `${t.done}: ${requests[state.example]}` : ""}
          </p>
        </div>
      </div>
    </div>
  );
}
