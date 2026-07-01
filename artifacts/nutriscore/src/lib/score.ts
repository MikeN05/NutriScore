/** Shared score utilities — used by Analysis, Demo, and Dashboard pages. */

export const SCORE_COLORS: Record<string, string> = {
  Excellent: "#2E7D32",
  Good: "#66BB6A",
  Fair: "#FFB300",
  Poor: "#F57C00",
  Critical: "#D32F2F",
};

export function scoreColor(label: string): string {
  return SCORE_COLORS[label] ?? "#888";
}

export interface ScoreGaugeProps {
  score: number;
  label: string;
}

/** Returns the SVG arc path for a half-circle gauge. */
export function gaugeArcProps(score: number) {
  const radius = 70;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - score / 100);
  return { radius, circumference, dashOffset };
}
