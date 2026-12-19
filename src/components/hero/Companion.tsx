"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { startGame } from "./bug-hop";

type Mode = "idle" | "ready" | "playing" | "over";

const actions = {
  idle: "Play Bug Hop on the computer",
  ready: "Start Bug Hop. Tap or press Space to jump over bugs.",
  playing: "Jump over the bug",
  over: "Play Bug Hop again",
};

export default function Companion({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("idle");
  const [score, setScore] = useState(0);
  const screen = useRef<HTMLCanvasElement>(null);
  const control = useRef<HTMLButtonElement>(null);
  const game = useRef<ReturnType<typeof startGame> | null>(null);

  useEffect(() => {
    const button = control.current!;
    const section = button.closest("section")!;
    const media = matchMedia("(prefers-reduced-motion: no-preference) and (pointer: fine)");
    const reset = () => {
      button.style.removeProperty("--look-x");
      button.style.removeProperty("--look-y");
    };
    function look(event: PointerEvent) {
      if (!media.matches || event.pointerType !== "mouse") return;
      const rect = button.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.43;
      const y = (event.clientY - rect.top) / rect.height - 0.33;
      button.style.setProperty("--look-x", Math.tanh(x * 2) * 8 + "%");
      button.style.setProperty("--look-y", Math.tanh(y * 2) * 8 + "%");
    }
    section.addEventListener("pointermove", look);
    section.addEventListener("pointerleave", reset);
    media.addEventListener("change", reset);
    return () => {
      section.removeEventListener("pointermove", look);
      section.removeEventListener("pointerleave", reset);
      media.removeEventListener("change", reset);
    };
  }, []);

  useEffect(() => {
    if (mode !== "playing") return;
    const el = screen.current!;
    const session = startGame(el, (points) => {
      setScore(points);
      setMode("over");
    });
    game.current = session;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.6) setMode("ready");
    }, { threshold: 0.6 });
    observer.observe(el);
    return () => {
      session.stop();
      game.current = null;
      observer.disconnect();
    };
  }, [mode]);

  function activate() {
    if (mode === "playing") game.current?.jump();
    else setMode(mode === "idle" ? "ready" : "playing");
  }

  function close() {
    setMode("idle");
    control.current?.focus({ preventScroll: true });
  }

  return (
    <div className="companion" onKeyDown={(e) => {
      if (e.key === "Escape" && mode !== "idle") close();
    }}>
      <button ref={control} type="button" className="computer" aria-label={actions[mode]}
        onClick={activate}
        onKeyDown={(e) => {
          if (e.key === " " || e.key === "ArrowUp") {
            e.preventDefault();
            if (!e.repeat) activate();
          }
        }}>
        <Image src="/img/companion.webp" width={1254} height={1254} alt="" loading="eager" fetchPriority="high" />
        <span className="crt" aria-hidden="true">
          {mode === "idle" && <span className="pixel-face"><i /><i /><b /></span>}
          {mode === "ready" && <span className="crt-copy"><strong>BUG HOP</strong>Jump over bugs<span>Tap / Space</span></span>}
          {mode === "playing" && <canvas width={192} height={160} ref={screen} />}
          {mode === "over" && <span className="crt-copy"><strong>GAME OVER</strong>Score {score}<span>Play again</span></span>}
        </span>
        {mode === "idle" && <span className="play-note">{children}</span>}
      </button>
      {mode !== "idle" && <button type="button" className="exit-game" onClick={close}>Exit game</button>}
      <span role="status" className="sr-only">
        {mode === "over" ? `Game over. Score ${score}.` : mode === "idle" ? "" : actions[mode]}
      </span>
    </div>
  );
}
