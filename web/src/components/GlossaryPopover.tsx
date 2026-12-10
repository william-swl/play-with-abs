import type { RefObject } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { glossarySources, type TermKey } from "../logic/glossary";

export function GlossaryPopover({
  id,
  term,
  panel,
  close,
  onClose,
  onHover,
  onLeave,
  onToggle,
}: {
  id: string;
  term: TermKey;
  panel: RefObject<HTMLDivElement | null>;
  close: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onHover: () => void;
  onLeave: () => void;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const [name, url] = glossarySources[term];
  return createPortal(
    <div
      className="panel term-card"
      id={id}
      popover="auto"
      role="dialog"
      aria-labelledby={id + "-title"}
      ref={panel}
      onToggle={onToggle}
      onPointerEnter={onHover}
      onPointerLeave={onLeave}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
    >
      <header>
        <h2 id={id + "-title"}>{t(`glossary.terms.${term}.name`)}</h2>
        <button
          className="btn term-close"
          type="button"
          ref={close}
          aria-label={t("glossary.close")}
          onClick={onClose}
        >
          ×
        </button>
      </header>
      <p>{t(`glossary.terms.${term}.body`)}</p>
      <a href={url}>{name}</a>
    </div>,
    document.body,
  );
}
