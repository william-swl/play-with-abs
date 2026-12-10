import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import type { ImageSource } from "../logic/export";
import { useWalk } from "../WalkProvider";
import "./ExportMenu.css";

export function ExportMenu({
  source,
  scope,
}: {
  source: ImageSource | null;
  scope: RefObject<HTMLDivElement | null>;
}) {
  const { t } = useTranslation();
  const { state } = useWalk();
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [caption, setCaption] = useState(true);
  const [dimensions, setDimensions] = useState("");
  const [status, setStatus] = useState<
    "saving" | "saved" | "error" | "svgError" | null
  >(null);
  const [preview, setPreview] = useState<{
    url: string;
    save: () => void;
  } | null>(null);
  const variant = [
    state.sub,
    state.sub === "IgG2" && (state.iso === "AB" ? "A/B" : state.iso),
    state.sub === "IgG4" && t(state.arms),
    state.eng && t(`engineering.presets.${state.eng}.label`),
  ]
    .filter(Boolean)
    .join(" · ");

  useEffect(() => {
    if (!source) return;
    const observer = new ResizeObserver(() => {
      setDimensions(source.size().join(" × ") + " px");
    });
    observer.observe(source.stage);
    return () => observer.disconnect();
  }, [source]);

  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview.url);
  }, [preview]);

  async function savePng() {
    if (!source || status === "saving") return;
    setStatus("saving");
    try {
      const { download, figureCaption } = await import("../logic/export");
      const blob = await source.capture(
        caption ? (partner) => figureCaption(t, state, partner) : undefined,
      );
      download(blob, `${state.sub}-1HZH-${state.rep}-2x.png`);
      setStatus("saved");
    } catch (error) {
      if (import.meta.env.DEV) console.error(error);
      setStatus("error");
    }
  }

  async function openPreview() {
    const diagram = scope.current?.querySelector<SVGSVGElement>(
      ".col[data-current=true] > svg",
    );
    if (!diagram || !dialog.current) return;
    const hinge =
      scope.current?.querySelector<SVGSVGElement>(".closeup svg") ?? null;
    try {
      const { serializeSchematic, download } = await import("../logic/export");
      const content = await serializeSchematic(diagram, hinge, variant);
      if (!dialog.current || !menu.current?.matches(":popover-open")) return;
      const blob = new Blob([content], { type: "image/svg+xml" });
      const name = `${state.sub}${state.sub === "IgG2" ? `-${state.iso}` : state.sub === "IgG4" ? `-${state.arms}` : ""}${state.eng ? `-${state.eng}` : ""}.svg`;
      setPreview({
        url: URL.createObjectURL(blob),
        save: () => download(blob, name),
      });
      menu.current.hidePopover();
      dialog.current.showModal();
    } catch (error) {
      if (import.meta.env.DEV) console.error(error);
      setStatus("svgError");
    }
  }

  return (
    <div className="export">
      <button
        className="btn"
        type="button"
        ref={button}
        popoverTarget={id}
        aria-expanded={expanded}
      >
        {t("export.menu")}
      </button>
      <div
        className="panel export-panel export-menu"
        ref={menu}
        id={id}
        popover="auto"
        onToggle={(event) => setExpanded(event.newState === "open")}
      >
        <label>
          <input
            type="checkbox"
            checked={caption}
            onChange={(event) => setCaption(event.currentTarget.checked)}
          />
          {t("export.caption")}
        </label>
        <button
          className="btn export-command"
          type="button"
          disabled={!source || status === "saving"}
          onClick={() => void savePng()}
        >
          <span>{t("export.png")}</span>
          <small>{source ? dimensions : t("export.unavailable")}</small>
        </button>
        <button
          className="btn export-command"
          type="button"
          onClick={() => void openPreview()}
        >
          <span>{t("export.svg")}</span>
          <small>{variant}</small>
        </button>
        {status && (
          <p className="export-status" role="status">
            {t(`export.${status}`)}
          </p>
        )}
      </div>
      <dialog
        className="panel export-preview"
        ref={dialog}
        aria-labelledby={id + "-title"}
        onClose={() => {
          setPreview(null);
          button.current?.focus();
        }}
      >
        <div className="export-panel">
          <header className="export-heading">
            <h2 id={id + "-title"}>{t("export.preview")}</h2>
            <button
              className="btn"
              type="button"
              onClick={() => dialog.current?.close()}
            >
              {t("export.close")}
            </button>
          </header>
          <p>{variant}</p>
          {preview && <img src={preview.url} alt={variant} />}
          <div className="export-footer">
            <button
              className="btn"
              type="button"
              disabled={!preview}
              onClick={() => preview?.save()}
            >
              {t("export.saveSvg")}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
