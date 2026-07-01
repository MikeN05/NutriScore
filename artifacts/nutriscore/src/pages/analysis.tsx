import { useParams } from "wouter";
import { useGetAnalysis, getGetAnalysisQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ScoreGauge } from "@/components/score-gauge";
import { scoreColor } from "@/lib/score";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { AlertTriangle, CheckCircle, TrendingDown, ArrowRight, ShoppingCart } from "lucide-react";

const PIE_COLORS = ["#2E7D32", "#66BB6A", "#FFB300", "#F57C00", "#4FC3F7"];

function NutritionPieChart({ summary }: { summary: Record<string, number> }) {
  const data = [
    { name: "Protein", value: Math.round(summary.totalProtein ?? 0) },
    { name: "Carbs", value: Math.round(summary.totalCarbs ?? 0) },
    { name: "Fat", value: Math.round(summary.totalFat ?? 0) },
    { name: "Sugar", value: Math.round(summary.totalSugar ?? 0) },
    { name: "Fiber", value: Math.round(summary.totalFiber ?? 0) },
  ].filter((d) => d.value > 0);

  if (data.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        No macronutrient data available for this cart.
      </p>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={200}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          outerRadius={80}
          dataKey="value"
          label={({ name, value }) => `${name}: ${value}g`}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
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

  const { data: analysis, isLoading, error } = useGetAnalysis(id, {
    query: { enabled: !!id && !isNaN(id), queryKey: getGetAnalysisQueryKey(id) },
  });

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto" aria-busy="true" aria-label="Loading analysis">
        <Skeleton className="h-8 w-64" />
        <div className="grid md:grid-cols-2 gap-6">
          <Skeleton className="h-56" />
          <Skeleton className="h-56" />
        </div>
        <Skeleton className="h-48" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (error || !analysis) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center py-24 text-center"
      >
        <AlertTriangle className="h-12 w-12 text-muted-foreground mb-4" aria-hidden="true" />
        <h2 className="text-xl font-semibold mb-2">Analysis not found</h2>
        <p className="text-muted-foreground text-sm">
          This analysis may have been deleted or the ID is invalid.
        </p>
      </div>
    );
  }

  const color = scoreColor(analysis.scoreLabel);
  const summary = (analysis.nutritionSummary as unknown) as Record<string, number>;
  const recommendations = (analysis.recommendations as unknown) as Array<{
    originalItem: string;
    suggestedItem: string;
    reason: string;
    expectedScoreImprovement: number;
  }>;
  const items = (analysis.items as unknown) as Array<Record<string, unknown>>;

  const macroRows: Array<[string, string]> = [
    ["Calories", `${Math.round(summary.totalCalories ?? 0)} kcal`],
    ["Protein", `${Math.round(summary.totalProtein ?? 0)}g`],
    ["Carbs", `${Math.round(summary.totalCarbs ?? 0)}g`],
    ["Sugar", `${Math.round(summary.totalSugar ?? 0)}g`],
    ["Fiber", `${Math.round(summary.totalFiber ?? 0)}g`],
    ["Fat", `${Math.round(summary.totalFat ?? 0)}g`],
    ["Sodium", `${Math.round(summary.totalSodium ?? 0)}mg`],
  ];

  return (
    <main className="max-w-4xl mx-auto space-y-8" data-testid="analysis-page">
      {/* Page header */}
      <div>
        <div className="flex items-center gap-2 text-muted-foreground text-sm mb-1">
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          <span>{analysis.supermarket}</span>
          <span aria-hidden="true">—</span>
          <time dateTime={analysis.createdAt}>
            {new Date(analysis.createdAt).toLocaleDateString()}
          </time>
        </div>
        <h1 className="text-2xl font-bold">Cart Analysis</h1>
      </div>

      {/* Score + Nutrition */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Overall Health Score</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <ScoreGauge score={analysis.score} label={analysis.scoreLabel} />
            <p className="text-sm text-muted-foreground text-center max-w-xs">
              Based on {summary.itemCount} item{summary.itemCount !== 1 ? "s" : ""} and
              your personal health profile.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Nutrition Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <NutritionPieChart summary={summary} />
            <dl className="grid grid-cols-2 gap-2 mt-4 text-sm">
              {macroRows.map(([k, v]) => (
                <div key={k} className="flex justify-between px-2 py-1 rounded bg-muted/50">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>

      {/* Warnings */}
      {analysis.warnings.length > 0 && (
        <Card className="border-destructive/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" /> Warnings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2" role="list" aria-label="Health warnings">
            {analysis.warnings.map((w, i) => (
              <div
                key={i}
                role="listitem"
                className="flex gap-3 p-3 bg-destructive/5 rounded-lg border border-destructive/10"
              >
                <AlertTriangle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" aria-hidden="true" />
                <span className="text-sm">{w}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Positives */}
      {analysis.positives.length > 0 && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-primary">
              <CheckCircle className="h-4 w-4" aria-hidden="true" /> What's Working
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2" role="list" aria-label="Positive aspects">
            {analysis.positives.map((p, i) => (
              <div
                key={i}
                role="listitem"
                className="flex gap-3 p-3 bg-primary/5 rounded-lg border border-primary/10"
              >
                <CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" aria-hidden="true" />
                <span className="text-sm">{p}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Deficiencies */}
      {analysis.deficiencies.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-amber-500" aria-hidden="true" /> Nutritional Gaps
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2" role="list" aria-label="Nutritional gaps">
            {analysis.deficiencies.map((d, i) => (
              <div
                key={i}
                role="listitem"
                className="flex gap-3 p-3 bg-amber-50 dark:bg-amber-900/10 rounded-lg border border-amber-200 dark:border-amber-800"
              >
                <TrendingDown className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                <span className="text-sm">{d}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Smart Swaps</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3" aria-label="Recommended swaps">
              {recommendations.map((rec, i) => (
                <li key={i} className="p-4 bg-card border rounded-xl">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <span className="font-medium text-sm line-through text-muted-foreground">
                      {rec.originalItem}
                    </span>
                    <ArrowRight className="h-4 w-4 text-primary flex-shrink-0" aria-hidden="true" />
                    <span className="font-semibold text-sm text-primary">
                      {rec.suggestedItem}
                    </span>
                    <Badge
                      className="ml-auto text-xs"
                      style={{ backgroundColor: "#2E7D32", color: "#fff" }}
                      aria-label={`Expected score improvement: plus ${rec.expectedScoreImprovement} points`}
                    >
                      +{rec.expectedScoreImprovement} pts
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{rec.reason}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Cart Items */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Cart Items ({items.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y" aria-label="Cart items">
            {items.map((item, i) => (
              <li
                key={i}
                className="py-3 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-medium text-sm">{String(item.name)}</p>
                  {item.calories != null && (
                    <p className="text-xs text-muted-foreground">
                      {Math.round(Number(item.calories))} kcal per serving
                    </p>
                  )}
                </div>
                <div className="text-right flex-shrink-0">
                  <span className="text-sm text-muted-foreground">
                    Qty: {String(item.quantity)}
                  </span>
                  {item["processingLevel"] != null && String(item["processingLevel"]).trim() !== "" && (
                    <p className="mt-0.5">
                      <Badge variant="outline" className="text-xs">
                        {String(item["processingLevel"]).replace(/_/g, " ")}
                      </Badge>
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
