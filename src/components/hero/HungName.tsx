"use client";

import { useEffect, useRef, type ReactNode } from "react";

type Words = { name: string; role: string; place: string };

/**
 * The name, printed on a cloth nailed to the page. `children` is the same text as plain HTML: it is what
 * search engines and screen readers get, and what everyone sees if WebGL isn't there.
 */
export default function HungName({ name, role, place, children }: Words & { children: ReactNode }) {
  const slot = useRef<HTMLDivElement>(null);
  const holder = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = slot.current!, section = el.closest("section")!;
    // a fresh canvas each time: a canvas whose WebGL context was given back can't draw again
    const canvas = document.createElement("canvas");
    let stop = () => {}, gone = false;
    const plain = () => { section.dataset.name = "plain"; };
    holder.current!.append(canvas);
    const family = getComputedStyle(section).fontFamily;
    Promise.all([import("./scene"), document.fonts.load(`560 100px ${family}`)])
      .then(([{ hangCloth }]) => {
        if (gone) return;
        stop = hangCloth(section, el, canvas, { name, role, place }, plain);
        section.dataset.name = "hung";
      })
      .catch(plain);
    return () => {
      gone = true; stop();
      canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
      delete section.dataset.name;
    };
  }, [name, role, place]);

  return (
    <>
      <div ref={holder} className="hung-canvas" aria-hidden="true" />
      <div ref={slot} className="hung-slot">{children}</div>
    </>
  );
}
