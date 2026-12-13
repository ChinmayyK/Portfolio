"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { scrollToTarget } from "@/lib/scroll";
import { reducedMotion } from "@/lib/motion";

declare global {
  interface Window {
    mountCorridor?: (root: HTMLElement) => () => void;
  }
}

export default function Corridor() {
  const root = useRef<HTMLElement>(null);
  const [renderer, setRenderer] = useState(false);
  const [controller, setController] = useState(false);

  useEffect(() => {
    if (renderer && controller && root.current) return window.mountCorridor?.(root.current);
  }, [renderer, controller]);

  return (
    <section className="corridor" ref={root} aria-label="Entrance">
      <div className="corridor-stage">
        <canvas aria-hidden="true" />
        <div className="corridor-title">
          <h1>Step<br />inside<span aria-hidden="true">.</span></h1>
        </div>
        <a
          className="corridor-enter"
          href="#work"
          aria-label="Enter portfolio"
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
            event.preventDefault();
            scrollToTarget("#work", reducedMotion());
          }}
        >
          Scroll to explore
          <span aria-hidden="true" />
        </a>
      </div>
      <Script src="/corridor.js" onReady={() => setRenderer(true)} />
      <Script src="/walk.js" onReady={() => setController(true)} />
    </section>
  );
}
