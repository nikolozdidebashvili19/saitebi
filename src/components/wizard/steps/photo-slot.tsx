"use client";

import { useId, useState } from "react";
import { FormAlert } from "@/components/auth/form-alert";
import { Button, buttonClasses, Spinner } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";
import type { Messages } from "@/i18n/types";
import { cn } from "@/lib/cn";
import type { MediaItem } from "@/server/media";
import { PHOTO_TYPES } from "../upload-photo";

/** Uploads a photo; gives its id, or a message for the owner. */
export type AddPhoto = (file: File) => Promise<{ id: string } | { error: string }>;

/** The photo of one item: choose an uploaded photo or add a new one. Submits its id. */
export function PhotoSlot({
  name,
  defaultValue,
  photos,
  onAdd,
  t,
}: {
  name: string;
  defaultValue: string;
  photos: MediaItem[];
  onAdd: AddPhoto;
  t: Messages;
}) {
  const titleId = useId();
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tf = t.wizard.details.fields;
  const chosen = photos.find((p) => p.id === value);

  function choose(id: string) {
    setValue(id);
    setOpen(false);
  }

  async function add(file: File) {
    setUploading(true);
    setError(null);
    const result = await onAdd(file);
    setUploading(false);
    if ("error" in result) setError(result.error);
    else choose(result.id);
  }

  return (
    <>
      <input type="hidden" name={name} value={chosen ? value : ""} />
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={chosen ? t.wizard.photos.replace : t.wizard.photos.chooseOne}
        className={cn(
          "flex size-24 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg text-muted transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          !chosen && "border border-dashed border-border-strong bg-subtle hover:border-accent hover:text-accent",
        )}
      >
        {chosen ? <Thumbnail photo={chosen} /> : tf.photo}
      </button>

      <Dialog open={open} onClose={() => setOpen(false)} labelledBy={titleId}>
        <div className="p-6">
          <h3 id={titleId} className="text-lg font-semibold">
            {tf.photo}
          </h3>
          {photos.length > 0 && (
            <div className="mt-4 grid max-h-72 grid-cols-4 gap-2 overflow-y-auto p-1">
              {photos.map((photo, i) => (
                <button
                  key={photo.id}
                  type="button"
                  aria-label={`${tf.photo} ${i + 1}`}
                  aria-pressed={photo.id === value}
                  onClick={() => choose(photo.id)}
                  className="aspect-square cursor-pointer overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-pressed:ring-3 aria-pressed:ring-accent"
                >
                  <Thumbnail photo={photo} />
                </button>
              ))}
            </div>
          )}
          {error && (
            <div className="mt-4">
              <FormAlert tone="error">{error}</FormAlert>
            </div>
          )}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            {chosen && (
              <Button variant="ghost" onClick={() => choose("")}>
                {tf.noPhoto}
              </Button>
            )}
            <label
              className={cn(
                buttonClasses("primary", "md"),
                "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent",
                uploading && "pointer-events-none opacity-50",
              )}
            >
              <input
                type="file"
                accept={PHOTO_TYPES}
                disabled={uploading}
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void add(file);
                }}
              />
              {uploading ? <Spinner /> : <Icon name="plus" />}
              {t.wizard.photos.chooseOne}
            </label>
          </div>
        </div>
      </Dialog>
    </>
  );
}

function Thumbnail({ photo }: { photo: MediaItem }) {
  // eslint-disable-next-line @next/next/no-img-element -- already-optimized storage image
  return <img src={photo.sources[0]?.url ?? photo.url} alt="" className="size-full object-cover" />;
}
