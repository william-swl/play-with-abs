import type { TFunction } from "i18next";
import type { PartnerId } from "../data/types";
import type { SharedView } from "./url";

const svgNS = "http://www.w3.org/2000/svg";

export interface ImageSource {
  stage: HTMLElement;
  size: () => readonly [number, number];
  capture: (caption?: (partner: PartnerId | null) => string) => Promise<Blob>;
}

export function figureCaption(
  t: TFunction,
  { sub, rep, eng }: Pick<SharedView, "sub" | "rep" | "eng">,
  partner: PartnerId | null,
) {
  return [
    sub,
    t(rep),
    eng && t(`engineering.presets.${eng}.label`),
    partner && t(`partners.${partner}.name`),
    "PDB 1HZH",
  ]
    .filter(Boolean)
    .join(" · ");
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  // Keep the link connected for browsers that open the download asynchronously.
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
}

export function encodePng(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("PNG encoding failed"));
    }, "image/png");
  });
}

function token(style: CSSStyleDeclaration, key: string) {
  return style.getPropertyValue(`--${key}`).trim();
}

export function paintCaption(
  ctx: CanvasRenderingContext2D,
  caption: string,
  width: number,
  height: number,
  style: CSSStyleDeclaration,
) {
  const inset = 12;
  const padding = 10;
  ctx.font = `500 ${token(style, "text-xs")} ${token(style, "font-outlier")}`;
  const available = width - 2 * (inset + padding);
  const textWidth = Math.min(ctx.measureText(caption).width, available);
  const box = {
    x: width - inset - textWidth - 2 * padding,
    y: height - inset - 28,
  };
  ctx.fillStyle = token(style, "color-paper-2");
  ctx.beginPath();
  ctx.roundRect(box.x, box.y, textWidth + 2 * padding, 28, 6);
  ctx.fill();
  ctx.fillStyle = token(style, "color-ink");
  ctx.textBaseline = "middle";
  ctx.fillText(caption, box.x + padding, box.y + 14, available);
}

export function paintMarks(ctx: CanvasRenderingContext2D, layer: HTMLElement) {
  const origin = layer.getBoundingClientRect();
  const bridge = layer.querySelector(".fold-bridge:not([hidden]) line");
  if (bridge) {
    const style = getComputedStyle(bridge);
    const value = (name: string) => Number(bridge.getAttribute(name));
    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = Number.parseFloat(style.strokeWidth);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(value("x1"), value("y1"));
    ctx.lineTo(value("x2"), value("y2"));
    ctx.stroke();
  }
  for (const node of layer.querySelectorAll<HTMLElement>(
    ".mark:not([hidden]) > *",
  )) {
    const { left, top, width, height } = node.getBoundingClientRect();
    if (!width || !height) continue;
    const x = left - origin.left;
    const y = top - origin.top;
    const style = getComputedStyle(node);
    const border = Number.parseFloat(style.borderTopWidth);
    const label = node.tagName === "SPAN";
    const offset = border / 2;
    ctx.beginPath();
    ctx.roundRect(
      x + offset,
      y + offset,
      width - border,
      height - border,
      Math.min(height / 2, Number.parseFloat(style.borderTopLeftRadius)),
    );
    ctx.fillStyle = style.backgroundColor;
    ctx.fill();
    if (border > 0 && style.borderTopStyle !== "none") {
      ctx.strokeStyle = style.borderTopColor;
      ctx.lineWidth = border;
      ctx.stroke();
    }
    if (!label) continue;
    ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    ctx.textBaseline = "middle";
    ctx.fillStyle = style.color;
    ctx.shadowColor =
      style.textShadow === "none"
        ? "transparent"
        : token(getComputedStyle(layer), "color-paper");
    ctx.shadowBlur = style.textShadow === "none" ? 0 : 3;
    ctx.fillText(
      node.textContent,
      x + Number.parseFloat(style.paddingLeft) + border,
      y + height / 2,
    );
    ctx.shadowBlur = 0;
    ctx.shadowColor = "transparent";
  }
}

const presentationAttrs = [
  "fill",
  "fill-opacity",
  "stroke",
  "stroke-opacity",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "opacity",
] as const;

function exportGroup(
  source: SVGSVGElement,
  toColor: (value: string) => string,
) {
  const root = document.createElementNS(svgNS, "g");
  const walker = (original: Element, target: Element) => {
    for (const child of original.children) {
      if (child.classList.contains("hit")) continue;
      const copy = child.cloneNode(false) as Element;
      for (const attribute of [
        "class",
        "style",
        "role",
        "tabindex",
        "aria-label",
        "aria-pressed",
        "aria-hidden",
      ]) {
        copy.removeAttribute(attribute);
      }
      if (child.localName !== "g") {
        const computed = getComputedStyle(child);
        for (const prop of presentationAttrs) {
          const raw = computed.getPropertyValue(prop).trim();
          if (raw && (prop === "fill" || prop === "stroke")) {
            copy.setAttribute(prop, toColor(raw));
          } else if (raw) {
            copy.setAttribute(prop, raw);
          }
        }
        if (child.localName === "text") {
          copy.textContent = child.textContent;
          copy.setAttribute("font-family", computed.fontFamily || "monospace");
          for (const prop of ["font-size", "font-weight"]) {
            const raw = computed.getPropertyValue(prop);
            if (raw) copy.setAttribute(prop, raw);
          }
        }
      }
      target.appendChild(copy);
      walker(child, copy);
    }
  };
  walker(source, root);
  return root;
}

function viewBox(svg: SVGSVGElement) {
  return svg.getAttribute("viewBox")!.trim().split(/[ ,]+/).map(Number);
}

export async function serializeSchematic(
  diagram: SVGSVGElement,
  hinge: SVGSVGElement | null,
  title: string,
) {
  const { formatHex } = await import("culori");
  const toColor = (value: string) => formatHex(value) ?? value;
  const svg = document.createElementNS(svgNS, "svg");
  const [x, y, width, height] = viewBox(diagram);
  const [, , hingeWidth, hingeHeight] = hinge ? viewBox(hinge) : [0, 0, 1, 0];
  const inset = 12;
  const scale = width / hingeWidth;
  const gap = hinge ? inset : 0;
  const totalHeight = height + gap + hingeHeight * scale;
  svg.setAttribute("viewBox", `0 0 ${width} ${totalHeight}`);
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(Math.ceil(totalHeight)));
  svg.setAttribute("role", "img");
  const name = document.createElementNS(svgNS, "title");
  name.textContent = title;
  svg.appendChild(name);
  const content = exportGroup(diagram, toColor);
  content.setAttribute("transform", `translate(${-x} ${-y})`);
  svg.appendChild(content);
  if (hinge) {
    const detail = exportGroup(hinge, toColor);
    const [hingeX, hingeY] = viewBox(hinge);
    detail.setAttribute(
      "transform",
      `translate(0 ${height + gap}) scale(${scale}) translate(${-hingeX} ${-hingeY})`,
    );
    svg.appendChild(detail);
  }
  return new XMLSerializer().serializeToString(svg);
}
