import { Badge } from "@/components/ui/badge";
import { scoreColor, gaugeArcProps } from "@/lib/score";

interface ScoreGaugeProps {
  score: number;
  label: string;
  size?: "sm" | "md";
}

export function ScoreGauge({ score, label, size = "md" }: ScoreGaugeProps) {
  const color = scoreColor(label);
  const { circumference, dashOffset } = gaugeArcProps(score);
  const scale = size === "sm" ? 0.7 : 1;
  const w = Math.round(180 * scale);
  const h = Math.round(100 * scale);

  return (
    <div
      className="flex flex-col items-center gap-2"
      role="img"
      aria-label={`Health score: ${score} out of 100 — ${label}`}
    >
      <svg width={w} height={h} viewBox="0 0 180 100" aria-hidden="true">
        <path
          d="M 10,90 A 70,70 0 0,1 170,90"
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d="M 10,90 A 70,70 0 0,1 170,90"
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
        <text
          x="90"
          y="82"
          textAnchor="middle"
          fontSize={size === "sm" ? "22" : "28"}
          fontWeight="bold"
          fill={color}
        >
          {score}
        </text>
      </svg>
      <Badge
        style={{ backgroundColor: color, color: "#fff", borderColor: color }}
        className="text-sm px-3 py-1"
      >
        {label}
      </Badge>
    </div>
  );
}
