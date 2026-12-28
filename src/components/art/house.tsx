import { cn } from "@/lib/utils";

export type HouseWindow = { key: string; label?: string; lit: boolean };

type Props = {
  windows: HouseWindow[];
  smoke?: boolean;
  /** Draws itself, then the windows light up one by one. */
  entrance?: boolean;
  className?: string;
};

const PER_ROW = 3;
const MID = 130;

/** The flat as a house. Decoration only: say in words what the windows and smoke mean. */
export function House({ windows, smoke, entrance, className }: Props) {
  const rows = Math.max(1, Math.ceil(windows.length / PER_ROW));
  const ground = 100 + rows * 46 + 44;
  const outline = `M${MID} 26 236 92h-22V${ground}H46V92H24Z`;

  return (
    <svg
      viewBox={`0 0 260 ${ground + 6}`}
      aria-hidden
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("text-primary", entrance && "house-entrance", className)}
    >
      {smoke && (
        <g fill="none" stroke="currentColor" strokeWidth="3">
          <path className="house-smoke" d="M190 32c-6-6 6-9 0-16" />
          <path className="house-smoke [animation-delay:1.2s]" d="M200 30c-6-6 6-9 0-16" />
        </g>
      )}
      <path d="M185 40h20v36h-20Z" fill="currentColor" className="house-body" />
      <path d={outline} fill="currentColor" className="house-body" />
      <path d={outline} pathLength={1} fill="none" stroke="currentColor" strokeWidth="4" className="house-outline" />
      <path d={`M6 ${ground}H254`} pathLength={1} fill="none" stroke="currentColor" strokeWidth="4" className="house-outline" />
      <path d={`M116 ${ground}v-32h28v32`} className="house-body fill-background" />
      {windows.map(({ key, label, lit }, i) => {
        const row = Math.floor(i / PER_ROW);
        const inRow = Math.min(PER_ROW, windows.length - row * PER_ROW);
        const x = MID + ((i % PER_ROW) - (inRow - 1) / 2) * 52 - 20;
        const y = 98 + row * 46;
        return (
          <g key={key} className="house-window" style={{ animationDelay: `${1.7 + i * 0.35}s` }}>
            <rect
              x={x}
              y={y}
              width="40"
              height="36"
              rx="5"
              strokeWidth="2"
              className={cn(
                "transition-colors duration-500",
                lit ? "fill-background stroke-background" : "fill-transparent stroke-muted-foreground [stroke-dasharray:4_5]",
              )}
            />
            {label && (
              <text
                x={x + 20}
                y={y + 24}
                textAnchor="middle"
                className={cn("text-[16px] font-semibold", lit ? "fill-foreground" : "fill-muted-foreground")}
              >
                {label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
