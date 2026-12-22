"use client";

import { useState, type DragEvent, type FormEvent } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Button, buttonClasses, Spinner } from "@/components/ui/button";
import { Icon, type IconName } from "@/components/ui/icon";
import { format } from "@/i18n/format";
import type { Messages } from "@/i18n/types";
import { apiRequest } from "@/lib/api-client";
import { cn } from "@/lib/cn";
import type { MediaRole } from "@/lib/domain";
import { SINGLE_IMAGE_ROLES } from "@/lib/validation/media";
import type { MediaItem } from "@/server/media";
import type { WebsiteDetail } from "@/server/website-dto";
import { WIZARD_FORM } from "../step-button";
import { useWizardSave } from "../use-wizard-save";
import { PHOTO_TYPES, uploadPhoto } from "../upload-photo";
import { WithSketch, type Sketch } from "../site-sketch";
import { sketchPhotos } from "../sketch-photos";
import { WizardNav } from "../wizard-nav";

const GROUPS = ["cover", "interior", "product", "team", "gallery", "logo"] as const satisfies readonly MediaRole[];
type Group = (typeof GROUPS)[number];

const isSingle = (role: MediaRole) => (SINGLE_IMAGE_ROLES as readonly string[]).includes(role);

export function PhotosStep({
  website,
  initialMedia,
  maxUploadBytes,
  sketch,
  t,
}: {
  website: WebsiteDetail;
  initialMedia: MediaItem[];
  maxUploadBytes: number;
  sketch: Sketch;
  t: Messages;
}) {
  const { save, go, targetOf, isForward, pending, error } = useWizardSave(website.id, "photos", t);
  const tp = t.wizard.photos;
  const [media, setMedia] = useState(initialMedia);
  const [uploading, setUploading] = useState<Partial<Record<Group, number>>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const base = `/api/websites/${website.id}/media`;

  async function upload(role: Group, files: File[]) {
    setErrors([]);
    const batch = isSingle(role) ? files.slice(0, 1) : files;
    for (const file of batch) {
      setUploading((u) => ({ ...u, [role]: (u[role] ?? 0) + 1 }));
      try {
        const result = await uploadPhoto(website.id, role, file, maxUploadBytes, t);
        if ("error" in result) setErrors((e) => [...e, result.error]);
        else setMedia((all) => [...all.filter((m) => !(isSingle(role) && m.role === role)), result.item]);
      } finally {
        setUploading((u) => ({ ...u, [role]: (u[role] ?? 1) - 1 }));
      }
    }
  }

  async function remove(item: MediaItem) {
    setErrors([]);
    const result = await apiRequest(`${base}/${item.id}`, { method: "DELETE" });
    if (!result.ok) {
      setErrors([format(tp.errors.generic, { name: "" })]);
      return;
    }
    setMedia((all) => all.filter((m) => m.id !== item.id));
  }

  async function move(item: MediaItem, direction: -1 | 1) {
    const group = media.filter((m) => m.role === item.role).sort((a, b) => a.order - b.order);
    const from = group.findIndex((m) => m.id === item.id);
    const to = from + direction;
    if (to < 0 || to >= group.length) return;
    [group[from], group[to]] = [group[to], group[from]];
    const result = await apiRequest<MediaItem[]>(`${base}/order`, {
      method: "PUT",
      body: JSON.stringify({ role: item.role, ids: group.map((m) => m.id) }),
    });
    if (result.ok) setMedia(result.data);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Photos are stored as they are uploaded; only the progress is left to save.
    const target = targetOf(event);
    if (isForward(target)) void save({}, target);
    else go(target);
  }

  return (
    <form id={WIZARD_FORM} onSubmit={onSubmit} className="flex flex-1 flex-col gap-8">
      <WithSketch sketch={{ ...sketch, ...sketchPhotos(media) }} t={t}>
        {errors.length > 0 && (
          <div className="flex flex-col gap-2">
            {errors.map((message, i) => (
              <FormAlert key={i} tone="error">
                {message}
              </FormAlert>
            ))}
          </div>
        )}

        {GROUPS.map((role) => (
          <PhotoGroup
            key={role}
            role={role}
            items={media.filter((m) => m.role === role).sort((a, b) => a.order - b.order)}
            uploadingCount={uploading[role] ?? 0}
            onFiles={(files) => void upload(role, files)}
            onRemove={(item) => void remove(item)}
            onMove={(item, dir) => void move(item, dir)}
            t={t}
          />
        ))}

      </WithSketch>

      <WizardNav
        back={{ websiteId: website.id, step: "features" }}
        backLabel={t.wizard.back}
        submitLabel={t.wizard.continue}
        pending={pending || Object.values(uploading).some((n) => (n ?? 0) > 0)}
        error={error}
      />
    </form>
  );
}

function PhotoGroup({
  role,
  items,
  uploadingCount,
  onFiles,
  onRemove,
  onMove,
  t,
}: {
  role: Group;
  items: MediaItem[];
  uploadingCount: number;
  onFiles: (files: File[]) => void;
  onRemove: (item: MediaItem) => void;
  onMove: (item: MediaItem, direction: -1 | 1) => void;
  t: Messages;
}) {
  const tp = t.wizard.photos;
  const single = isSingle(role);
  const [dragging, setDragging] = useState(false);

  function onDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    setDragging(false);
    const files = [...event.dataTransfer.files].filter((f) => f.type.startsWith("image/") || f.type === "");
    if (files.length) onFiles(files);
  }

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={onDrop}
      className={cn("flex flex-col gap-3 rounded-xl", dragging && "bg-accent-soft outline-2 outline-offset-8 outline-accent outline-dashed")}
    >
      <div>
        <h2 className="text-lg font-semibold">{tp.groups[role].title}</h2>
        <p className="text-muted">{tp.groups[role].hint}</p>
      </div>

      <div className={cn("grid gap-2.5 empty:hidden", role === "cover" ? "grid-cols-1" : "grid-cols-3 sm:grid-cols-4")}>
        {items.map((item, index) => (
          <figure key={item.id} className="relative overflow-hidden rounded-xl bg-subtle">
            {/* Already-optimized WebP sizes from our storage; next/image would re-process them. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={role === "cover" ? item.url : (item.sources[0]?.url ?? item.url)}
              srcSet={item.sources.map((s) => `${s.url} ${s.width}w`).join(", ")}
              sizes={role === "cover" ? "(max-width: 768px) 100vw, 768px" : "240px"}
              alt=""
              className={cn(
                "w-full",
                role === "cover" ? "aspect-[16/10] object-cover" : role === "logo" ? "aspect-square object-contain p-3" : "aspect-square object-cover",
              )}
            />
            <figcaption className="absolute inset-x-1 bottom-1 flex justify-end gap-0.5 sm:inset-x-1.5 sm:bottom-1.5 sm:gap-1">
              {!single && items.length > 1 && (
                <>
                  <PhotoButton icon="arrow-left" label={tp.moveEarlier} disabled={index === 0} onClick={() => onMove(item, -1)} />
                  <PhotoButton icon="arrow-right" label={tp.moveLater} disabled={index === items.length - 1} onClick={() => onMove(item, 1)} />
                </>
              )}
              <PhotoButton icon="trash" label={tp.remove} onClick={() => onRemove(item)} />
            </figcaption>
          </figure>
        ))}
        {Array.from({ length: uploadingCount }, (_, i) => (
          <div key={`uploading-${i}`} role="status" className={cn("flex flex-col items-center justify-center gap-2 rounded-xl bg-subtle text-sm text-muted", role === "cover" ? "aspect-[16/10]" : "aspect-square")}>
            <Spinner />
            {tp.uploading}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label
          className={cn(
            buttonClasses("secondary", "md"),
            "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent max-sm:w-full",
          )}
        >
          <input
            type="file"
            accept={PHOTO_TYPES}
            multiple={!single}
            className="sr-only"
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = "";
              if (files.length) onFiles(files);
            }}
          />
          <Icon name="plus" />
          {single ? (items.length ? tp.replace : tp.chooseOne) : tp.choose}
        </label>
        <span className="text-muted pointer-coarse:hidden">{tp.dropHint}</span>
      </div>
    </section>
  );
}

function PhotoButton({ icon, label, disabled, onClick }: { icon: IconName; label: string; disabled?: boolean; onClick: () => void }) {
  return (
    <Button variant="secondary" size="sm" aria-label={label} title={label} disabled={disabled} onClick={onClick} className="h-8 max-w-8 min-w-0 flex-1 shrink px-0">
      <Icon name={icon} />
    </Button>
  );
}
