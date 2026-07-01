import { useParams } from "wouter";
import { useGetAnalysis, getGetAnalysisQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from "recharts";
import { AlertTriangle, CheckCircle, TrendingDown, ArrowRight, ShoppingCart } from "lucide-react";

const SCORE_COLORS: Record<string, string> = {
  Excellent: "#2E7D32",
  Good: "#66BB6A",
  Fair: "#FFB300",
  Poor: "#F57C00",
  Critical: "#D32F2F",
};

function ScoreGauge({ score, label }: { score: number; label: string }) {
  const color = SCORE_COLORS[label] ?? "#666";
  const radius = 70;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - score / 100);

  return (
    <div className="flex flex-col items-center gap-2" data-testid="score-gauge">
      <svg width="180" height="100" viewBox="0 0 180 100">
        {/* Background arc */}
        <path
          d={`M 10,90 A ${radius},${radius} 0 0,1 170,90`}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth="14"
          strokeLinecap="round"
        />
        {/* Score arc */}
        <path
          d={`M 10,90 A ${radius},${radius} 0 0,1 170,90`}
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: "stroke-dashoffset 1s ease" }}
        />
        <text x="90" y="82" textAnchor="middle" fontSize="28" fontWeight="bold" fill={color}>
          {score}
        </text>
      </svg>
      <Badge
        style={{ backgroundColor: color, color: "#fff", borderColor: color }}
        className="text-sm px-3 py-1"
        data-testid="score-label"
      >
        {label}
      </Badge>
    </div>
  );
}

function NutritionPieChart({ summary }: { summary: Record<string, number> }) {
  const data = [
    { name: "Protein", value: Math.round(summary.totalProtein ?? 0) },
    { name: "Carbs", value: Math.round(summary.totalCarbs ?? 0) },
    { name: "Fat", value: Math.round(summary.totalFat ?? 0) },
    { name: "Sugar", value: Math.round(summary.totalSugar ?? 0) },
    { name: "Fiber", value: Math.round(summary.totalFiber ?? 0) },
  ].filter((d) => d.value > 0);

  const COLORS = ["#2E7D32", "#66BB6A", "#FFB300", "#F57C00", "#4FC3F7"];

  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie data={data} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}g`}>
          {data.map((_, i) => (
            <Cell key={i} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip formatter={(v: number) => [`${v}g`, ""]} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export default function AnalysisPage() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id ?? "0", 10);

  const { data: analysis, isLoading } = useGetAnalysis(id, {
    query: { enabled: !!id, queryKey: getGetAnalysisQueryKey(id) },
  });

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-64" />
        <div className="grid md:grid-cols-2 gap-6">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <AlertTriangle className="h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold mb-2">Analysis not found</h2>
        <p className="text-muted-foreground">This analysis may have been deleted or the ID is invalid.</p>
      </div>
    );
  }

  const scoreColor = SCORE_COLORS[analysis.scoreLabel] ?? "#666";
  const summary = analysis.nutritionSummary as Record<string, number>;

  return (
    <div className="max-w-4xl mx-auto space-y-8" data-testid="analysis-page">
      <div>
        <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
          <ShoppingCart className="h-4 w-4" />
          <span>{analysis.supermarket}</span>
          <span>—</span>
          <span>{new Date(analysis.createdAt).toLocaleDateString()}</span>
        </div>
        <h1 className="text-2xl font-bold">Cart Analysis</h1>
      </div>

      {/* Score + Nutrition Summary */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card data-testid="card-score">
          <CardHeader>
            <CardTitle className="text-base">Overall Health Score</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            <ScoreGauge score={analysis.score} label={analysis.scoreLabel} />
            <p className="text-sm text-muted-foreground mt-4 text-center max-w-xs">
              Based on {summary.itemCount} item{summary.itemCount !== 1 ? "s" : ""} and your personal health profile.
            </p>
          </CardContent>
        </Card>

        <Card data-testid="card-nutrition">
          <CardHeader>
            <CardTitle className="text-base">Nutrition Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <NutritionPieChart summary={summary} />
            <div className="grid grid-cols-2 gap-2 mt-4 text-sm">
              {[
                ["Calories", `${Math.round(summary.totalCalories ?? 0)} kcal`],
                ["Protein", `${Math.round(summary.totalProtein ?? 0)}g`],
                ["Carbs", `${Math.round(summary.totalCarbs ?? 0)}g`],
                ["Sugar", `${Math.round(summary.totalSugar ?? 0)}g`],
                ["Fiber", `${Math.round(summary.totalFiber ?? 0)}g`],
                ["Fat", `${Math.round(summary.totalFat ?? 0)}g`],
                ["Sodium", `${Math.round(summary.totalSodium ?? 0)}mg`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between px-2 py-1 rounded bg-muted/50">
                  <span className="text-muted-foreground">{k}</span>
                  <span className="font-medium">{v}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Warnings */}
      {analysis.warnings.length > 0 && (
        <Card className="border-destructive/20" data-testid="card-warnings">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4" /> Warnings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {analysis.warnings.map((w, i) => (
              <div key={i} className="flex gap-3 p-3 bg-destructive/5 rounded-lg border border-destructive/10">
                <AlertTriangle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
                <span className="text-sm" data-testid={`warning-item-${i}`}>{w}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Positives */}
      {analysis.positives.length > 0 && (
        <Card className="border-primary/20" data-testid="card-positives">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-primary">
              <CheckCircle className="h-4 w-4" /> What's Working
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {analysis.positives.map((p, i) => (
              <div key={i} className="flex gap-3 p-3 bg-primary/5 rounded-lg border border-primary/10">
                <CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                <span className="text-sm" data-testid={`positive-item-${i}`}>{p}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Deficiencies */}
      {analysis.deficiencies.length > 0 && (
        <Card data-testid="card-deficiencies">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-amber-500" /> Nutritional Gaps
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {analysis.deficiencies.map((d, i) => (
              <div key={i} className="flex gap-3 p-3 bg-amber-50 dark:bg-amber-900/10 rounded-lg border border-amber-200 dark:border-amber-800">
                <TrendingDown className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" />
                <span className="text-sm" data-testid={`deficiency-item-${i}`}>{d}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {analysis.recommendations.length > 0 && (
        <Card data-testid="card-recommendations">
          <CardHeader>
            <CardTitle className="text-base">Smart Swaps</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(analysis.recommendations as Array<{ originalItem: string; suggestedItem: string; reason: string; expectedScoreImprovement: number }>).map((rec, i) => (
                <div key={i} className="p-4 bg-card border rounded-xl" data-testid={`recommendation-item-${i}`}>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-medium text-sm line-through text-muted-foreground">{rec.originalItem}</span>
                    <ArrowRight className="h-4 w-4 text-primary flex-shrink-0" />
                    <span className="font-semibold text-sm text-primary">{rec.suggestedItem}</span>
                    <Badge
                      className="ml-auto text-xs"
                      style={{ backgroundColor: "#2E7D32", color: "#fff" }}
                    >
                      +{rec.expectedScoreImprovement} pts
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{rec.reason}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cart Items */}
      <Card data-testid="card-items">
        <CardHeader>
          <CardTitle className="text-base">Cart Items ({(analysis.items as object[]).length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y">
            {(analysis.items as Array<Record<string, unknown>>).map((item, i) => (
              <div key={i} className="py-3 flex items-center justify-between" data-testid={`cart-item-${i}`}>
                <div>
                  <p className="font-medium text-sm">{String(item.name)}</p>
                  {item.calories != null && (
                    <p className="text-xs text-muted-foreground">{Math.round(Number(item.calories))} kcal per serving</p>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-sm text-muted-foreground">Qty: {String(item.quantity)}</span>
                  {item.processingLevel && (
                    <p className="text-xs mt-0.5">
                      <Badge variant="outline" className="text-xs">
                        {String(item.processingLevel).replace("_", " ")}
                      </Badge>
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
