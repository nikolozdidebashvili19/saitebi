"use client";

import { useEffect, useRef, useState } from "react";
import { BlockArt } from "@/components/ui/block-art";
import { cn } from "@/lib/cn";

/** The desktop width the site is laid out at before it is scaled down. */
const WIDTH = 1280;

/** The real website, scaled to fit its box. Decoration only: it takes no clicks or focus. */
export function SiteThumbnail({ websiteId, className = "aspect-[16/10]" }: { websiteId: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [loaded, setLoaded] = useState(false);
  const scale = size.width / WIDTH;

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} aria-hidden inert className={cn("relative overflow-hidden bg-accent-soft", className)}>
      {!loaded && <BlockArt className="absolute inset-0 m-auto max-w-1/2 animate-pulse" />}
      {scale > 0 && (
        <iframe
          src={`/preview/${websiteId}?view=thumbnail`}
          title=""
          loading="lazy"
          scrolling="no"
          tabIndex={-1}
          onLoad={() => setLoaded(true)}
          style={{ width: WIDTH, height: size.height / scale, transform: `scale(${scale})` }}
          className={cn("absolute top-0 left-0 max-w-none origin-top-left border-0 transition-opacity duration-200", loaded ? "opacity-100" : "opacity-0")}
        />
      )}
    </div>
  );
}
