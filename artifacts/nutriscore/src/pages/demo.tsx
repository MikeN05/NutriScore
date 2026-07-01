import { useState } from "react";
import { Link } from "wouter";
import { useAnalyzeCart } from "@workspace/api-client-react";
import { useLocalProfile } from "@/hooks/use-local-profile";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScoreGauge } from "@/components/score-gauge";
import { useToast } from "@/hooks/use-toast";
import { ShoppingCart, Play, AlertTriangle, CheckCircle, TrendingDown, ArrowRight } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

const DEMO_ITEMS = [
  { name: "White Bread", quantity: 2, price: 1.5 },
  { name: "Sugary Yogurt", quantity: 3, price: 1.2 },
  { name: "Potato Crisps", quantity: 2, price: 2.0 },
  { name: "Soft Drink", quantity: 4, price: 1.0 },
  { name: "Eggs", quantity: 1, price: 3.5 },
  { name: "Whole Milk", quantity: 2, price: 1.8 },
  { name: "Chicken Breast", quantity: 1, price: 5.0 },
  { name: "Spinach", quantity: 1, price: 1.5 },
] as const;

const PIE_COLORS = ["#2E7D32", "#66BB6A", "#FFB300", "#F57C00", "#4FC3F7"];

type AnalysisResult = NonNullable<ReturnType<typeof useAnalyzeCart>["data"]>;

function NutritionMini({ summary }: { summary: Record<string, number> }) {
  const data = [
    { name: "Protein", value: Math.round(summary.totalProtein ?? 0) },
    { name: "Carbs", value: Math.round(summary.totalCarbs ?? 0) },
    { name: "Fat", value: Math.round(summary.totalFat ?? 0) },
    { name: "Sugar", value: Math.round(summary.totalSugar ?? 0) },
    { name: "Fiber", value: Math.round(summary.totalFiber ?? 0) },
  ].filter((d) => d.value > 0);

  return (
    <>
      <ResponsiveContainer width="100%" height={160}>
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name }) => name}>
            {data.map((_, i) => (
              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(v: number) => [`${v}g`, ""]} />
        </PieChart>
      </ResponsiveContainer>
      <dl className="grid grid-cols-2 gap-1.5 mt-2 text-xs">
        {[
          ["Calories", `${Math.round(summary.totalCalories ?? 0)} kcal`],
          ["Sodium", `${Math.round(summary.totalSodium ?? 0)}mg`],
          ["Sugar", `${Math.round(summary.totalSugar ?? 0)}g`],
          ["Fiber", `${Math.round(summary.totalFiber ?? 0)}g`],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between px-2 py-1 rounded bg-muted/50">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function AnalysisResults({ result }: { result: AnalysisResult }) {
  const summary = (result.nutritionSummary as unknown) as Record<string, number>;
  const recommendations = result.recommendations as Array<{
    originalItem: string;
    suggestedItem: string;
    reason: string;
    expectedScoreImprovement: number;
  }>;

  return (
    <section aria-label="Analysis results" className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Health Score</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            <ScoreGauge score={result.score} label={result.scoreLabel} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Nutrition Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <NutritionMini summary={summary} />
          </CardContent>
        </Card>
      </div>

      {result.warnings.length > 0 && (
        <Card className="border-destructive/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" /> Warnings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2" role="list">
            {result.warnings.map((w, i) => (
              <div
                key={i}
                role="listitem"
                className="flex gap-3 p-3 bg-destructive/5 rounded-lg border border-destructive/10 text-sm"
              >
                <AlertTriangle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" aria-hidden="true" />
                {w}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {result.positives.length > 0 && (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-primary">
              <CheckCircle className="h-4 w-4" aria-hidden="true" /> What's Working
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2" role="list">
            {result.positives.map((p, i) => (
              <div
                key={i}
                role="listitem"
                className="flex gap-3 p-3 bg-primary/5 rounded-lg border border-primary/10 text-sm"
              >
                <CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" aria-hidden="true" />
                {p}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {result.deficiencies.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-amber-500" aria-hidden="true" /> Nutritional Gaps
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2" role="list">
            {result.deficiencies.map((d, i) => (
              <div
                key={i}
                role="listitem"
                className="flex gap-3 p-3 bg-amber-50 dark:bg-amber-900/10 rounded-lg border border-amber-200 dark:border-amber-800 text-sm"
              >
                <TrendingDown className="h-4 w-4 text-amber-500 flex-shrink-0 mt-0.5" aria-hidden="true" />
                {d}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Smart Swaps</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <ul aria-label="Recommended swaps">
              {recommendations.map((rec, i) => (
                <li key={i} className="p-4 bg-card border rounded-xl mb-3 last:mb-0">
                  <div className="flex items-center gap-3 mb-1.5 flex-wrap">
                    <span className="text-sm line-through text-muted-foreground">
                      {rec.originalItem}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-primary flex-shrink-0" aria-hidden="true" />
                    <span className="text-sm font-semibold text-primary">
                      {rec.suggestedItem}
                    </span>
                    <Badge
                      className="ml-auto text-xs"
                      style={{ backgroundColor: "#2E7D32", color: "#fff" }}
                      aria-label={`Expected improvement: plus ${rec.expectedScoreImprovement} points`}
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
    </section>
  );
}

export default function Demo() {
  const { profileId } = useLocalProfile();
  const { toast } = useToast();
  const analyzeCart = useAnalyzeCart();
  const [result, setResult] = useState<AnalysisResult | null>(null);

  function handleAnalyze() {
    if (!profileId) {
      toast({
        title: "No profile found",
        description: "Create a health profile first for personalized results.",
        variant: "destructive",
      });
      return;
    }

    analyzeCart.mutate(
      {
        data: {
          profileId,
          supermarket: "Demo Supermarket",
          items: DEMO_ITEMS.map((i) => ({ ...i })),
        },
      },
      {
        onSuccess: (data) => {
          setResult(data);
          toast({
            title: "Analysis complete",
            description: `Your cart scored ${data.score}/100 — ${data.scoreLabel}.`,
          });
        },
        onError: () => {
          toast({
            title: "Analysis failed",
            description: "Make sure your profile exists and the server is running.",
            variant: "destructive",
          });
        },
      },
    );
  }

  return (
    <main className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Demo Cart Analysis</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Try NutriScore with a sample grocery cart. Results are personalized to your
          health profile.
        </p>
      </div>

      {/* Cart preview */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" aria-hidden="true" /> Sample Cart (
            {DEMO_ITEMS.length} items)
          </CardTitle>
          <CardDescription>
            A typical mixed cart — some healthy choices, some not so much.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid sm:grid-cols-2 gap-2 mb-6" aria-label="Demo cart items">
            {DEMO_ITEMS.map((item) => (
              <li
                key={item.name}
                className="flex items-center justify-between p-2.5 bg-muted/50 rounded-lg text-sm"
              >
                <span className="font-medium">{item.name}</span>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <span aria-label={`Quantity: ${item.quantity}`}>×{item.quantity}</span>
                  <span>${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              </li>
            ))}
          </ul>

          {!profileId && (
            <div
              role="alert"
              className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800 text-sm text-amber-800 dark:text-amber-200 flex items-start gap-2"
            >
              <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                You need a health profile for personalized results.{" "}
                <Link href="/profile/setup" className="underline font-medium">
                  Create one now
                </Link>
                .
              </span>
            </div>
          )}

          <Button
            className="w-full gap-2"
            onClick={handleAnalyze}
            disabled={analyzeCart.isPending || !profileId}
            aria-busy={analyzeCart.isPending}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            {analyzeCart.isPending ? "Analyzing..." : "Analyze This Cart"}
          </Button>
        </CardContent>
      </Card>

      {result && <AnalysisResults result={result} />}
    </main>
  );
}
