import { useEffect, useId, useRef, useState } from "react";
import { glossaryParts, type TermKey } from "../logic/glossary";
import { GlossaryPopover } from "./GlossaryPopover";
import "./Term.css";

export function GlossaryText({ text }: { text: string }) {
  return glossaryParts(text).map(({ text, term }, index) =>
    term ? (
      <Term key={index} term={term}>
        {text}
      </Term>
    ) : (
      text
    ),
  );
}

export function Term({ term, children }: { term: TermKey; children: string }) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);

  function cancelClose() {
    window.clearTimeout(hoverTimer.current);
  }

  function hide(restoreFocus: boolean) {
    cancelClose();
    panel.current?.hidePopover();
    if (restoreFocus) trigger.current?.focus();
  }

  function delayClose() {
    if (panel.current?.hasAttribute("data-pinned")) return;
    cancelClose();
    hoverTimer.current = window.setTimeout(() => hide(false), 180);
  }

  function place() {
    const box = panel.current;
    const anchor = trigger.current;
    if (!box || !anchor || !box.matches(":popover-open")) return;
    const bounds = anchor.getBoundingClientRect();
    if (bounds.bottom <= 0 || bounds.top >= innerHeight) {
      box.hidePopover();
      return;
    }
    const margin = 12;
    const gap = 8;
    const below = bounds.bottom + gap;
    const above = bounds.top - box.offsetHeight - gap;
    const top =
      below + box.offsetHeight <= innerHeight - margin ? below : above;
    box.style.top = Math.max(margin, top) + "px";
    box.style.left =
      Math.max(
        margin,
        Math.min(bounds.left, innerWidth - box.offsetWidth - margin),
      ) + "px";
  }

  function show(pinned: boolean, keyboard = false) {
    const box = panel.current;
    if (!box) return;
    cancelClose();
    box.toggleAttribute("data-pinned", pinned);
    box.showPopover();
    place();
    if (keyboard) close.current?.focus();
  }

  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);
  useEffect(() => {
    if (!open) return;
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="term"
        ref={trigger}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-controls={id}
        popoverTarget={id}
        onPointerEnter={(event) => {
          if (
            event.pointerType === "touch" ||
            document.querySelector(".term-card[data-pinned]:popover-open")
          )
            return;
          show(false);
        }}
        onPointerLeave={delayClose}
        onClick={(event) => {
          event.preventDefault();
          if (panel.current?.hasAttribute("data-pinned")) hide(false);
          else show(true, event.detail === 0);
        }}
      >
        {children}
      </button>
      <GlossaryPopover
        id={id}
        term={term}
        panel={panel}
        close={close}
        onClose={() => hide(true)}
        onHover={cancelClose}
        onLeave={delayClose}
        onToggle={() => {
          const current = panel.current?.matches(":popover-open") ?? false;
          if (!current) panel.current?.removeAttribute("data-pinned");
          setOpen(current);
        }}
      />
    </>
  );
}
