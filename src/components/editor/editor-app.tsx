"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from "react";
import type { BillingOffer } from "@/components/billing/subscribe-form";
import { PublishPanel } from "@/components/dashboard/publish-panel";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Icon, type IconName } from "@/components/ui/icon";
import { Segmented } from "@/components/ui/segmented";
import { messagesFor } from "@/i18n/dictionaries";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import type { SiteLocale } from "@/lib/domain";
import { websiteContentSchema, type SectionType, type WebsiteContent } from "@/lib/site/content-schema";
import { themeContrastIssues } from "@/lib/site/contrast";
import { addSection, canMove, canRemove, locate, moveNode, parentNodeId, removeNode } from "@/lib/site/nodes";
import type { ApiErrorBody } from "@/server/api";
import type { MediaItem } from "@/server/media";
import type { PublishingInfo } from "@/server/publishing";
import { AiPanel, INSTRUCTION_ID, nodeLabel, type AiProposal } from "./ai-panel";
import { BlocksPanel } from "./blocks-panel";
import { EditorHeader, type Device, type PickMode } from "./editor-header";
import { HistoryPanel } from "./history-panel";
import { historyShortcut, isTrusted, type FromCanvas, type NodeAction, type NodeToolbar, type ToCanvas } from "./messages";
import { DesignPanel, errorFor, PagePanel, SelectionPanel, type ErrorMap } from "./panels";
import { PublishedScreen } from "./published-screen";
import { LARGE_SCREEN, SiteFrame } from "./site-frame";

type SaveState = "saved" | "pending" | "saving" | "error" | "conflict" | "generating";
type Tab = "ai" | "selection" | "design" | "page" | "history";
const TABS: { key: Tab; icon: IconName }[] = [
  { key: "ai", icon: "assistant" },
  { key: "selection", icon: "edit" },
  { key: "design", icon: "palette" },
  { key: "page", icon: "page" },
  { key: "history", icon: "history" },
];

const AUTOSAVE_MS = 1200;
const HISTORY_LIMIT = 100;

/** Validation problems keyed by content path, with a translated message. */
function validate(content: WebsiteContent, t: Messages): ErrorMap {
  const errors: ErrorMap = new Map();
  const parsed = websiteContentSchema.safeParse(content);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const path = issue.path.join(".");
      if (!errors.has(path)) errors.set(path, issue.message === "empty_text" ? t.editor.required : t.editor.invalid);
    }
  }
  if (themeContrastIssues(content.theme.colors).length) errors.set("theme.colors", t.editor.lowContrast);
  return errors;
}

export function EditorApp({
  websiteId,
  businessName,
  initialContent,
  initialRevision,
  languages,
  media,
  publish,
  freeUntil,
  booking,
  uiLocale,
  t,
}: {
  websiteId: string;
  businessName: string;
  initialContent: WebsiteContent;
  initialRevision: number;
  languages: SiteLocale[];
  media: MediaItem[];
  /** For the publish dialog; read again from the server whenever it opens. */
  publish: { publishing: PublishingInfo; url: string | null; addressSuffix: string; emailVerified: boolean; offer: BillingOffer; publishedOn: string | null };
  /** "Free month until …", while the trial runs. */
  freeUntil: string | null;
  /** What guests of this kind of business book. */
  booking: "appointment" | "table";
  /** The owner's interface language (dates in the history). */
  uiLocale: string;
  t: Messages;
}) {
  const te = t.editor;
  const router = useRouter();
  const [content, setContent] = useState(initialContent);
  const [past, setPast] = useState<WebsiteContent[]>([]);
  const [future, setFuture] = useState<WebsiteContent[]>([]);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("ai");
  /** Small screens only: the panel covers half of the website, so it opens on demand. */
  const [panelOpen, setPanelOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  /** The website went online while the dialog was open. */
  const [wentOnline, setWentOnline] = useState(false);
  const [device, setDevice] = useState<Device>("desktop");
  const [scale, setScale] = useState(1);
  const [locale, setLocale] = useState<SiteLocale>(languages[0]);
  const [canvasReady, setCanvasReady] = useState(false);
  /** Parts chosen by drawing an area; otherwise the AI works on the clicked part. */
  const [area, setArea] = useState<string[] | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [proposal, setProposal] = useState<AiProposal | null>(null);
  const [aiWorking, setAiWorking] = useState(false);
  /** Mirrors the revision ref for rendering (history reloads when it changes). */
  const [savedRevision, setSavedRevision] = useState(initialRevision);

  const iframe = useRef<HTMLIFrameElement>(null);
  const revision = useRef(initialRevision);
  /** Latest content for callbacks; updated where content changes, synced after each render as a backstop. */
  const latest = useRef(content);
  useLayoutEffect(() => {
    latest.current = content;
  }, [content]);

  const errors = useMemo(() => validate(content, t), [content, t]);
  const valid = errors.size === 0;
  const blocked = saveState === "conflict" || saveState === "generating";
  /** Hand edits wait while the AI prepares a proposal or one is previewed. */
  const locked = blocked || aiWorking || proposal !== null;

  const toCanvas = useCallback((message: ToCanvas) => {
    iframe.current?.contentWindow?.postMessage(message, window.location.origin);
  }, []);

  /** Every edit goes through here: it records undo history and schedules a save. */
  const commit = useCallback(
    (next: WebsiteContent, options: { saved?: boolean } = {}) => {
      const previous = latest.current;
      if (next === previous) return;
      // Captured now: the updater runs later, after latest.current already points at next.
      setPast((p) => [...p.slice(-(HISTORY_LIMIT - 1)), previous]);
      setFuture([]);
      latest.current = next;
      setContent(next);
      // Content already stored on the server (a restore) needs no save of its own.
      setSaveState((s) => (s === "conflict" || s === "generating" ? s : options.saved ? "saved" : "pending"));
    },
    [],
  );

  // Undo/redo read history from this render and update each piece of state once
  // (no side effects inside state updaters, which React may run twice).
  const undo = useCallback(() => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast(past.slice(0, -1));
    setFuture([latest.current, ...future]);
    latest.current = previous;
    setContent(previous);
    setSaveState((s) => (s === "conflict" || s === "generating" ? s : "pending"));
  }, [past, future]);

  const redo = useCallback(() => {
    if (future.length === 0) return;
    const next = future[0];
    setPast([...past, latest.current]);
    setFuture(future.slice(1));
    latest.current = next;
    setContent(next);
    setSaveState((s) => (s === "conflict" || s === "generating" ? s : "pending"));
  }, [past, future]);

  const save = useCallback(async (meta?: { source: "ai_edit"; note: string }) => {
    const snapshot = latest.current;
    setSaveState("saving");
    const res = await fetch(`/api/websites/${websiteId}/content`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ content: snapshot, baseRevision: revision.current, ...meta }),
    }).catch(() => null);
    if (res?.ok) {
      const next = ((await res.json().catch(() => null)) as { data?: { revision?: unknown } } | null)?.data?.revision;
      if (typeof next !== "number") {
        // Never continue with an unknown revision: the next save would be rejected or unsafe.
        console.error("Save response had no revision");
        setSaveState("error");
        return;
      }
      revision.current = next;
      setSavedRevision(next);
      // Edits made while saving are saved next.
      setSaveState(latest.current === snapshot ? "saved" : "pending");
      return;
    }
    const body = (await res?.json().catch(() => null)) as ApiErrorBody | null;
    const reason = (body?.error.details as { reason?: string } | undefined)?.reason;
    setSaveState(reason === "stale_revision" ? "conflict" : reason === "generating" ? "generating" : "error");
  }, [websiteId]);

  // Autosave after a pause, only when the content is valid.
  useEffect(() => {
    if (saveState !== "pending" || !valid) return;
    const timer = setTimeout(save, AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [saveState, valid, content, save]);

  // Warn before leaving with unsaved edits.
  useEffect(() => {
    const unsaved = saveState === "pending" || saveState === "saving" || saveState === "error";
    if (!unsaved) return;
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, [saveState]);

  // In-app links skip that warning, so with unsaved edits they load the page in full instead.
  const leave = (event: MouseEvent<HTMLAnchorElement>) => {
    if (saveState === "saved") return;
    event.preventDefault();
    window.location.assign(event.currentTarget.href);
  };

  const show = useCallback((next: Tab) => {
    setTab(next);
    setPanelOpen(true);
  }, []);

  const askAi = useCallback(() => {
    setArea(null);
    setDrawing(false);
    show("ai");
    // After the panel has appeared.
    requestAnimationFrame(() => document.getElementById(INSTRUCTION_ID)?.focus());
  }, [show]);

  /** A button of the toolbar beside the selected part. */
  const act = useCallback(
    (action: NodeAction, nodeId: string) => {
      const current = latest.current;
      const loc = locate(current, nodeId);
      if (locked || !loc) return;
      if (action === "ask") askAi();
      else if (action === "edit") show("selection");
      else if (action === "remove") {
        commit(removeNode(current, loc));
        setSelected(parentNodeId(current, loc));
      } else commit(moveNode(current, loc, action === "up" ? -1 : 1));
    },
    [locked, askAi, show, commit],
  );

  // Canvas → editor.
  useEffect(() => {
    function onMessage(event: MessageEvent<FromCanvas>) {
      if (!isTrusted(event, iframe.current?.contentWindow ?? null)) return;
      if (event.data.type === "saiti:ready") setCanvasReady(true);
      if (event.data.type === "saiti:select") {
        setSelected(event.data.nodeId);
        setArea(null);
        // In the AI tab a click chooses what the request is about.
        setTab((current) => (current === "ai" ? "ai" : "selection"));
      }
      if (event.data.type === "saiti:area") {
        // On a small screen the drawing layer would keep the page from scrolling.
        if (!event.data.nodeIds || window.innerWidth < LARGE_SCREEN) setDrawing(false);
        if (event.data.nodeIds) {
          setArea(event.data.nodeIds);
          show("ai");
        }
      }
      if (event.data.type === "saiti:action") act(event.data.action, event.data.nodeId);
      if (event.data.type === "saiti:history" && !locked) (event.data.direction === "undo" ? undo : redo)();
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [act, show, undo, redo, locked]);

  const drawActive = drawing && tab === "ai" && !locked;
  const aiScope = useMemo(() => area ?? (selected ? [selected] : []), [area, selected]);

  // Editor → canvas. A proposal is shown in place of the content until applied or discarded.
  const shown = proposal?.content ?? content;
  useEffect(() => {
    if (canvasReady) toCanvas({ type: "saiti:content", content: shown });
  }, [canvasReady, shown, toCanvas]);
  useEffect(() => {
    if (!canvasReady) return;
    const marked = proposal ? [] : tab === "ai" ? aiScope : selected ? [selected] : [];
    toCanvas({ type: "saiti:marks", selected: marked, changed: proposal?.changed.filter((id) => id !== "theme") ?? [] });
  }, [canvasReady, selected, aiScope, tab, proposal, toCanvas]);
  const toolbar = useMemo<NodeToolbar | null>(() => {
    const loc = selected ? locate(content, selected) : null;
    if (!selected || !loc || locked || (tab === "ai" && area)) return null;
    return {
      nodeId: selected,
      label: nodeLabel(content, selected, t, languages),
      actions: [
        { action: "ask", label: te.ai.ask },
        { action: "edit", label: te.edit },
        { action: "up", label: te.moveUp, disabled: !canMove(content, loc, -1) },
        { action: "down", label: te.moveDown, disabled: !canMove(content, loc, 1) },
        ...(canRemove(content, loc) ? [{ action: "remove" as const, label: te.remove }] : []),
      ],
      scale,
    };
  }, [selected, content, locked, tab, area, scale, languages, t, te]);
  useEffect(() => {
    if (canvasReady) toCanvas({ type: "saiti:toolbar", toolbar });
  }, [canvasReady, toolbar, toCanvas]);
  useEffect(() => {
    if (canvasReady) toCanvas({ type: "saiti:draw", active: drawActive });
  }, [canvasReady, drawActive, toCanvas]);
  useEffect(() => {
    if (canvasReady) toCanvas({ type: "saiti:locale", locale });
  }, [canvasReady, locale, toCanvas]);

  // Undo/redo shortcuts; inside text fields the browser's own undo applies.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      if (locked || target.closest("input, textarea, select")) return;
      const direction = historyShortcut(e);
      if (!direction) return;
      e.preventDefault();
      if (direction === "undo") undo();
      else redo();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, locked]);

  // While the publish dialog is open, what it says follows what is saved.
  useEffect(() => {
    if (publishOpen) router.refresh();
  }, [publishOpen, savedRevision, router]);

  function openPublish() {
    if (saveState === "pending" && valid) void save();
    setPublishOpen(true);
  }

  /** Something the owner must act on before edits are saved again. */
  const problem = !valid && saveState === "pending" ? te.save.invalid : saveState === "error" || blocked ? te.save[saveState] : null;

  function changeMode(mode: PickMode) {
    setDrawing(mode === "draw");
    if (mode === "draw") setTab("ai");
  }

  /** From the list of blocks: the AI keeps its tab, otherwise the block opens for editing by hand. */
  function selectBlock(id: string) {
    setSelected(id);
    setArea(null);
    setDrawing(false);
    setTab((current) => (current === "ai" ? "ai" : "selection"));
  }

  function addBlock(type: SectionType) {
    const heading = Object.fromEntries(languages.map((l) => [l, messagesFor(l).generation.sectionNames[type]]));
    const added = addSection(latest.current, type, heading, booking);
    commit(added.content);
    selectBlock(added.id);
    // A new block is empty, so it opens for filling in.
    show("selection");
  }

  function closePublish() {
    setPublishOpen(false);
    setWentOnline(false);
  }

  function applyProposal() {
    if (!proposal) return;
    commit(proposal.content);
    setProposal(null);
    void save({ source: "ai_edit", note: proposal.instruction.slice(0, 500) });
  }

  function restored(next: WebsiteContent, nextRevision: number) {
    revision.current = nextRevision;
    setSavedRevision(nextRevision);
    commit(next, { saved: true });
  }
  const ctx = { websiteId, languages, media, t };
  const panelProps = { content, onChange: commit, errors, ctx, onSelect: setSelected };
  const activeBlocks = (tab === "ai" ? aiScope : selected ? [selected] : []).flatMap((id) => {
    const loc = locate(content, id);
    return loc ? [content.sections[loc.sectionIndex].id] : [];
  });
  const blocksProps = {
    content,
    active: activeBlocks,
    hasError: (i: number) => errorFor(errors, `sections.${i}`) !== undefined,
    disabled: locked,
    onSelect: selectBlock,
    onChange: commit,
    onAdd: addBlock,
    t,
  };
  /** The two ways to change a part share the panel's switch; the other tabs have a title. */
  const asking = tab === "ai" || tab === "selection";
  const online = wentOnline && publish.url;

  return (
    <div className="flex h-dvh flex-col">
      <EditorHeader
        websiteId={websiteId}
        businessName={businessName}
        status={problem ? te.save.pending : te.save[saveState]}
        saved={saveState === "saved"}
        mode={drawActive ? "draw" : "select"}
        onMode={locked ? null : changeMode}
        languages={languages}
        locale={locale}
        onLocale={setLocale}
        device={device}
        onDevice={setDevice}
        onUndo={past.length > 0 && !locked ? undo : null}
        onRedo={future.length > 0 && !locked ? redo : null}
        onLeave={leave}
        onPublish={openPublish}
        t={t}
      />
      {problem && (
        <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 bg-danger/8 px-4 py-2 text-sm text-danger">
          <Icon name="alert" />
          <span className="min-w-0 flex-1">{problem}</span>
          {saveState === "error" && (
            <Button variant="secondary" size="sm" onClick={() => save()} disabled={!valid}>
              {te.save.retry}
            </Button>
          )}
          {blocked && (
            <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
              {te.save.reload}
            </Button>
          )}
        </div>
      )}

      {/* Reversed on small screens: the website on top, the tabs within thumb reach. */}
      <div className="flex min-h-0 flex-1 flex-col-reverse lg:flex-row">
        <div
          role="tablist"
          aria-label={te.title}
          className="flex shrink-0 border-t border-border bg-surface px-1 pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          {TABS.map(({ key, icon }) => {
            const current = tab === key;
            return (
              <button
                key={key}
                id={`tab-${key}`}
                role="tab"
                type="button"
                aria-selected={current}
                aria-controls="editor-panel"
                onClick={() => {
                  setPanelOpen(!(panelOpen && current));
                  setTab(key);
                }}
                className={cn(
                  "flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-1 rounded-lg px-1 py-2 text-xs font-medium transition-colors duration-150",
                  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
                  current && panelOpen ? "text-accent" : "text-muted",
                )}
              >
                <Icon name={icon} className="size-5" />
                <span className="max-w-full truncate">{te.tabs[key]}</span>
              </button>
            );
          })}
        </div>

        <section
          id="editor-panel"
          role="tabpanel"
          aria-labelledby={`tab-${tab}`}
          className={cn(
            "relative z-10 -mt-4 max-h-[60dvh] shrink-0 flex-col rounded-t-2xl bg-surface shadow-floating lg:order-3 lg:mt-0 lg:flex lg:max-h-none lg:w-82.5 lg:rounded-none lg:border-l lg:border-border lg:shadow-none",
            panelOpen ? "flex" : "hidden",
          )}
        >
          <div className="flex h-12 shrink-0 items-center justify-between pr-2 pl-4 lg:h-auto lg:px-5 lg:pt-4 lg:pb-1">
            {asking ? (
              <div className="max-lg:hidden">
                <Segmented<Tab> label={te.edit} value={tab} options={[{ value: "ai", label: te.tabs.ai }, { value: "selection", label: te.tabs.selection }]} onChange={setTab} />
              </div>
            ) : null}
            <h2 className={cn("font-semibold", asking && "lg:hidden")}>{te.tabs[tab]}</h2>
            <span className={cn(asking && "lg:hidden")}>
              <IconButton
                icon="close"
                label={te.closePanel}
                onClick={() => {
                  setPanelOpen(false);
                  // On a large screen the panel is always there; closing leads back to the AI.
                  if (!asking) setTab("ai");
                }}
              />
            </span>
          </div>
          {/* Stays mounted, so a request that is being written or answered survives a look at another tab. */}
          <div className={cn("min-h-0 flex-1 overflow-y-auto", tab !== "ai" && "hidden")}>
            <AiPanel
              websiteId={websiteId}
              content={content}
              scope={aiScope}
              drawn={area !== null}
              languages={languages}
              revision={savedRevision}
              canRequest={saveState === "saved"}
              drawing={drawActive}
              proposal={proposal}
              working={aiWorking}
              onWorking={setAiWorking}
              onDraw={() => {
                setDrawing(true);
                setPanelOpen(false);
              }}
              onClearScope={() => {
                setArea(null);
                setSelected(null);
              }}
              onProposal={(next) => {
                setProposal(next);
                show("ai");
              }}
              onApply={applyProposal}
              onDiscard={() => setProposal(null)}
              onConflict={() => setSaveState("conflict")}
              t={t}
            />
          </div>
          {tab === "history" && (
            <div className="min-h-0 flex-1 overflow-y-auto p-4 lg:px-5">
              <HistoryPanel
                websiteId={websiteId}
                revision={savedRevision}
                canRestore={saveState === "saved" && !locked}
                locale={uiLocale}
                onRestored={restored}
                onConflict={() => setSaveState("conflict")}
                t={t}
              />
            </div>
          )}
          {(tab === "selection" || tab === "design" || tab === "page") && (
            <div className="min-h-0 flex-1 overflow-y-auto">
            <fieldset disabled={locked} className="min-w-0 p-4 disabled:opacity-60 lg:px-5">
              {tab === "selection" && <SelectionPanel nodeId={selected} onAsk={askAi} {...panelProps} />}
              {tab === "design" && <DesignPanel content={content} onChange={commit} ctx={ctx} />}
              {tab === "page" && (
                <div className="flex flex-col gap-8">
                  <div className="lg:hidden">
                    <BlocksPanel {...blocksProps} />
                  </div>
                  <PagePanel content={content} onChange={commit} errors={errors} ctx={ctx} />
                </div>
              )}
            </fieldset>
            </div>
          )}
        </section>

        <aside className="flex w-54 shrink-0 flex-col gap-6 overflow-y-auto border-r border-border bg-surface p-4 max-lg:hidden lg:order-1">
          <BlocksPanel {...blocksProps} />
          <div className="mt-auto flex flex-col gap-0.5 border-t border-border pt-3">
            {TABS.filter(({ key }) => key !== "ai" && key !== "selection").map(({ key, icon }) => (
              <button
                key={key}
                type="button"
                aria-pressed={tab === key}
                onClick={() => setTab(tab === key ? "ai" : key)}
                className={cn(
                  "flex h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-[15px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-accent",
                  tab === key ? "bg-accent-soft text-accent" : "text-muted hover:bg-subtle hover:text-foreground",
                )}
              >
                <Icon name={icon} className="size-4.5" />
                {te.tabs[key]}
              </button>
            ))}
          </div>
        </aside>

        <main className="relative min-h-0 min-w-0 flex-1 bg-subtle-strong lg:order-2 lg:p-5">
          {drawActive && (
            <div className="absolute inset-x-3 top-3 z-10 flex items-center gap-2 rounded-lg bg-foreground py-1.5 pr-1.5 pl-3 text-sm text-white shadow-floating lg:hidden">
              <Icon name="lasso" />
              <span className="min-w-0 flex-1">{te.ai.drawing}</span>
              <button
                type="button"
                onClick={() => setDrawing(false)}
                className="min-h-9 cursor-pointer rounded-md px-3 font-medium hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
              >
                {t.common.cancel}
              </button>
            </div>
          )}
          <SiteFrame frame={iframe} src={`/editor/${websiteId}/canvas`} title={te.title} device={device} onScale={setScale} />
        </main>
      </div>

      <Dialog
        open={publishOpen}
        onClose={closePublish}
        labelledBy="publish-title"
        className={
          online
            ? "m-auto w-full max-w-md max-sm:m-0 max-sm:h-dvh max-sm:max-h-none max-sm:max-w-none max-sm:border-0 sm:rounded-2xl"
            : "mx-auto mt-16 mb-4 w-[calc(100%-2rem)] max-w-md rounded-xl sm:mr-3"
        }
      >
        {online ? (
          <PublishedScreen websiteId={websiteId} businessName={businessName} url={online} freeUntil={freeUntil} onClose={closePublish} titleId="publish-title" t={t} />
        ) : (
        <div className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="publish-title" className="font-semibold">
              {t.publishing.title}
            </h2>
            <IconButton icon="close" label={te.closePanel} onClick={closePublish} className="-my-2 -mr-2" />
          </div>
          <PublishPanel
            websiteId={websiteId}
            {...publish}
            ready
            waiting={proposal ? te.ai.previewHint : saveState === "saved" ? null : (problem ?? te.save[saveState])}
            onPublished={() => setWentOnline(true)}
            t={t}
          />
        </div>
        )}
      </Dialog>
    </div>
  );
}
