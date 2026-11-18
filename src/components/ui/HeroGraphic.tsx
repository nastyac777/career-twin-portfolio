/**
 * The hero network graphic, built from the owner's recipe: links drawn first in one group so they sit
 * behind everything, then nine irregularly placed nodes. Exactly two nodes are picked out in berry.
 * Colors come from CSS classes (tokens), never from values here.
 */
const LINKS = [
  "M60 80 L150 40",
  "M150 40 L260 70",
  "M260 70 L320 150",
  "M150 40 L230 180",
  "M60 80 L100 200",
  "M230 180 L320 150",
  "M230 180 L180 260",
  "M100 200 L180 260",
  "M180 260 L280 290",
  "M100 200 L70 310",
  "M180 260 L70 310",
];

const NODES: { cx: number; cy: number; r: number; kind: "filled" | "berry" | "outline" }[] = [
  { cx: 60, cy: 80, r: 5, kind: "filled" },
  { cx: 150, cy: 40, r: 7, kind: "berry" },
  { cx: 260, cy: 70, r: 5, kind: "outline" },
  { cx: 320, cy: 150, r: 4, kind: "outline" },
  { cx: 230, cy: 180, r: 7, kind: "berry" },
  { cx: 100, cy: 200, r: 5, kind: "outline" },
  { cx: 180, cy: 260, r: 6, kind: "filled" },
  { cx: 280, cy: 290, r: 4, kind: "outline" },
  { cx: 70, cy: 310, r: 5, kind: "outline" },
];

export default function HeroGraphic({ size = 360 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 360 360"
      aria-hidden="true"
      role="img"
      style={{ maxWidth: "100%", height: "auto" }}
    >
      <g className="graphic__links">
        {LINKS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {NODES.map((n) => (
        <circle key={`${n.cx}-${n.cy}`} className={`node--${n.kind}`} cx={n.cx} cy={n.cy} r={n.r} />
      ))}
    </svg>
  );
}
