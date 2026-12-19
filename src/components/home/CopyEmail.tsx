"use client";

import { useEffect, useRef, useState } from "react";
import { CopyIcon } from "@phosphor-icons/react/dist/ssr/Copy";
import { CheckIcon } from "@phosphor-icons/react/dist/ssr/Check";

export default function CopyEmail({ email }: { email: string }) {
  const [status, setStatus] = useState("Copy email");
  const timer = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setStatus("Copied");
    } catch {
      // Clipboard access needs HTTPS on a phone previewed over the local network.
      const address = document.querySelector(".contact-mail a");
      if (address) {
        const range = document.createRange();
        range.selectNodeContents(address);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
      setStatus("Copy selected text");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStatus("Copy email"), 2600);
  }
  return (
    <button type="button" className="copy-email" onClick={copy}>
      {status === "Copied" ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
      <span aria-live="polite">{status}</span>
    </button>
  );
}
