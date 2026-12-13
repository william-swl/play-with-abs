import {
  hhBonds,
  hinge,
  type Arms,
  type Isoform,
  type Part,
  type Subclass,
} from "../data/types";

type Point = [number, number];
type Rect = {
  type: "rect";
  x: number;
  y: number;
  w: number;
  h: number;
  transform?: string;
};
type Path = { type: "strand" | "glycan" | "loop" | "fucose-cut"; d: string };
export type Bond = { type: "bond"; from: Point; to: Point };
export type Shape = Rect | Path | Bond;

interface DiagramPart {
  id: Part;
  shapes: Shape[];
  className?: string;
}

export interface Diagram {
  groups: { offset: number; parts: DiagramPart[] }[];
  hingeExtent: number;
  cysteineRows: number[];
  hhCount: number;
}

const rect = (
  x: number,
  y: number,
  w: number,
  h: number,
  transform?: string,
): Rect => ({ type: "rect", x, y, w, h, transform });
const bond = (from: Point, to: Point): Bond => ({ type: "bond", from, to });
const loop = (x: number, start: number, end: number, bulge: number): Path => ({
  type: "loop",
  d: `M${x} ${start} C${bulge} ${start - 5} ${bulge} ${end + 5} ${x} ${end}`,
});

const fabSides = { A: [], AB: [-1], B: [-1, 1] };

export function diagram(
  sub: Subclass,
  iso: Isoform,
  arms: Arms,
  afucosylated = false,
): Diagram {
  const center = 150;
  const fc = 262;
  const sequence = hinge[sub];
  const hingeExtent = 14 + sequence.length * 1.7;
  const top = fc - hingeExtent;
  const cysteineRows = [...sequence].flatMap((aa, i) =>
    aa === "C" ? [top + ((i + 0.5) * hingeExtent) / sequence.length] : [],
  );

  const half = sub === "IgG4" && arms === "half";
  const swapped = sub === "IgG4" && arms === "swapped";
  const alternative = sub === "IgG2" ? fabSides[iso] : [];
  const hhRows = cysteineRows.slice(
    Number(sub === "IgG1") + alternative.length,
  );
  const groups: Diagram["groups"] = [-1, 1].map((side) => {
    const parts: DiagramPart[] = [];
    const other = swapped && side === 1 ? "is-other" : "";
    const part = (id: Part, shape: Shape, className = other) =>
      parts.push({ id, className, shapes: [shape] });
    const fx = center + (side < 0 ? -43 : 1);
    const x = center + side * 10;
    const origin = center + side * 18;
    part("CH2", rect(fx, fc + 6, 42, 60));
    part("CH3", rect(fx, fc + 70, 42, 60));
    part("hinge", {
      type: "strand",
      d: `M${center + side * 22} ${fc + 8} L${x} ${fc - 2} L${x} ${top} L${origin} ${top - 8}`,
    });

    // Arm coordinates in a local frame rotated 45 degrees outwards.
    const arm = (u: number, v: number): Point => [
      origin - side * Math.SQRT1_2 * (u + v),
      top - 8 + Math.SQRT1_2 * (v - u),
    ];
    function fab(id: Part, u: number, v: number, light = false) {
      const [px, py] = arm(u + 17, v + 29);
      part(
        id,
        rect(px - 17, py - 29, 34, 58, `rotate(${side * 45} ${px} ${py})`),
        light ? `is-light ${other}` : other,
      );
    }
    fab("CH1", -17, -62);
    fab("VH", -17, -124);
    fab("CL", -55, -62, true);
    fab("VL", -55, -124, true);
    const glyph = { x: center + side, y: fc + (side < 0 ? 24 : 40) };
    const glycan: Shape[] = [
      {
        type: "glycan",
        d: `M${glyph.x - 6} ${glyph.y}l3-5h6l3 5-3 5h-6z`,
      },
    ];
    if (afucosylated) {
      glycan.push({
        type: "fucose-cut",
        d: `M${glyph.x + 3} ${glyph.y - 7}l7 -7m-7 0l7 7`,
      });
    }
    parts.push({ id: "glycan", className: "is-sugar", shapes: glycan });

    const lightTail = arm(-38, -6);
    if (alternative.includes(side)) {
      // The light chain takes the first upper-hinge cysteine of its own heavy chain and
      // CH1 takes one on the opposite chain, so both arms of isoform B are drawn alike.
      parts.push({
        id: "ssB",
        shapes: [
          bond(arm(0, -40), [
            center - side * 10,
            cysteineRows[alternative.length - 1],
          ]),
          bond(lightTail, [x, cysteineRows[0]]),
        ],
      });
    } else {
      part(
        "ssHL",
        bond(lightTail, sub === "IgG1" ? [x, cysteineRows[0]] : arm(-4, -40)),
      );
    }
    if (half) part("ssHH", loop(x, hhRows[0], hhRows[1], x - side * 16));
    return { offset: half ? side * 20 : 0, parts };
  });
  if (!half) {
    groups.push({
      offset: 0,
      parts: [
        {
          id: "ssHH",
          shapes: hhRows.map((row) =>
            bond([center - 10, row], [center + 10, row]),
          ),
        },
      ],
    });
  }
  return {
    groups,
    hingeExtent,
    cysteineRows,
    hhCount: half ? 0 : hhBonds[sub] - alternative.length,
  };
}

export function armDetail(arms: Arms, locked = false) {
  const half = !locked && arms === "half";
  const xs = half ? [64, 184] : [96, 152];
  const bonds = half
    ? xs.map((x, i) => loop(x, 28, 84, x + (i ? -36 : 36)))
    : [28, 84].map((y) => bond([xs[0], y], [xs[1], y]));
  return {
    xs,
    bonds,
    exchanged: !locked && arms === "swapped",
    markY: locked ? 65 : null,
    labels: [
      ["C226", 28],
      [locked ? "P228" : "S228", 65],
      ["C229", 84],
    ] as const,
  };
}
