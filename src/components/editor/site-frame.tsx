"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { Device } from "./editor-header";

const MOBILE_WIDTH = 390;
/** Wide enough for the website's desktop layout; scaled down when there is less room. */
const DESKTOP_WIDTH = 1100;
/** Below this the editor has no device switch and shows the site at the screen's own width. */
export const LARGE_SCREEN = 1024;

/** The live website, laid out for the chosen device whatever room there is. */
export function SiteFrame({
  frame,
  src,
  title,
  device,
  onScale,
}: {
  frame: RefObject<HTMLIFrameElement | null>;
  src: string;
  title: string;
  device: Device;
  onScale: (scale: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ width: 0, height: 0, large: true });
  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) =>
      setRoom({ width: contentRect.width, height: contentRect.height, large: window.innerWidth >= LARGE_SCREEN }),
    );
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  const width = !room.large ? room.width : device === "mobile" ? MOBILE_WIDTH : Math.max(room.width, DESKTOP_WIDTH);
  const scale = Math.min(1, room.width / width) || 1;
  useEffect(() => onScale(scale), [scale, onScale]);

  return (
    <div ref={box} className="relative size-full overflow-hidden">
      <iframe
        ref={frame}
        src={src}
        title={title}
        style={{
          width: width || "100%",
          height: room.height / scale || "100%",
          left: Math.max(0, (room.width - width * scale) / 2),
          transform: `scale(${scale})`,
        }}
        className="absolute top-0 origin-top-left bg-white lg:rounded-xl lg:shadow-floating"
      />
    </div>
  );
}
