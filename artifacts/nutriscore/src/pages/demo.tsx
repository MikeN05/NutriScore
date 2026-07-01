import { useState } from "react";
import { useAnalyzeCart } from "@workspace/api-client-react";
import { useLocalProfile } from "@/hooks/use-local-profile";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
];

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
    <div className="flex flex-col items-center gap-2">
      <svg width="180" height="100" viewBox="0 0 180 100">
        <path
          d={`M 10,90 A ${radius},${radius} 0 0,1 170,90`}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth="14"
          strokeLinecap="round"
        />
        <path
          d={`M 10,90 A ${radius},${radius} 0 0,1 170,90`}
          fill="none"
          stroke={color}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
        <text x="90" y="82" textAnchor="middle" fontSize="28" fontWeight="bold" fill={color}>
          {score}
        </text>
      </svg>
      <Badge style={{ backgroundColor: color, color: "#fff", borderColor: color }} className="text-sm px-3 py-1">
        {label}
      </Badge>
    </div>
  );
}

export default function Demo() {
  const { profileId } = useLocalProfile();
  const { toast } = useToast();
  const analyzeCart = useAnalyzeCart();
  const [result, setResult] = useState<(typeof analyzeCart)["data"] | null>(null);

  function handleAnalyze() {
    if (!profileId) {
      toast({
        title: "No profile found",
        description: "Please create a health profile first to get personalized results.",
        variant: "destructive",
      });
      return;
    }

    analyzeCart.mutate(
      {
        data: {
          profileId,
          supermarket: "Demo Supermarket",
          items: DEMO_ITEMS,
        },
      },
      {
        onSuccess: (data) => {
          setResult(data);
          toast({ title: "Analysis complete!", description: `Your cart scored ${data.score}/100.` });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to analyze cart. Make sure your profile exists.", variant: "destructive" });
        },
      },
    );
  }

  const summary = result?.nutritionSummary as Record<string, number> | undefined;
  const pieData = summary
    ? [
        { name: "Protein", value: Math.round(summary.totalProtein ?? 0) },
        { name: "Carbs", value: Math.round(summary.totalCarbs ?? 0) },
        { name: "Fat", value: Math.round(summary.totalFat ?? 0) },
        { name: "Sugar", value: Math.round(summary.totalSugar ?? 0) },
        { name: "Fiber", value: Math.round(summary.totalFiber ?? 0) },
      ].filter((d) => d.value > 0)
    : [];
  const PIE_COLORS = ["#2E7D32", "#66BB6A", "#FFB300", "#F57C00", "#4FC3F7"];

  return (
    <div className="max-w-4xl mx-auto space-y-8" data-testid="demo-page">
      <div>
        <h1 className="text-2xl font-bold">Demo Cart Analysis</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Try NutriScore with a sample grocery cart. Your health profile personalizes the results.
        </p>
      </div>

      {/* Cart preview */}
      <Card data-testid="card-demo-cart">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" /> Sample Cart ({DEMO_ITEMS.length} items)
          </CardTitle>
          <CardDescription>A typical mixed cart — some healthy choices, some not so much.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 gap-2 mb-6">
            {DEMO_ITEMS.map((item, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-2.5 bg-muted/50 rounded-lg text-sm"
                data-testid={`demo-item-${i}`}
              >
                <span className="font-medium">{item.name}</span>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <span>×{item.quantity}</span>
                  <span>${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>

          {!profileId && (
            <div className="mb-4 p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800 text-sm text-amber-800 dark:text-amber-200">
              <AlertTriangle className="inline h-4 w-4 mr-1" />
              Create a health profile first to get personalized results.
            </div>
          )}

          <Button
            className="w-full gap-2"
            onClick={handleAnalyze}
            disabled={analyzeCart.isPending || !profileId}
            data-testid="button-analyze-demo"
          >
            <Play className="h-4 w-4" />
            {analyzeCart.isPending ? "Analyzing..." : "Analyze This Cart"}
          </Button>
        </CardContent>
      </Card>

      {/* Results */}
      {result && (
        <div className="space-y-6" data-testid="demo-results">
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
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name }) => name}>
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: number) => [`${v}g`, ""]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="grid grid-cols-2 gap-1.5 mt-2 text-xs">
                  {[
                    ["Calories", `${Math.round(summary?.totalCalories ?? 0)} kcal`],
                    ["Sodium", `${Math.round(summary?.totalSodium ?? 0)}mg`],
                    ["Sugar", `${Math.round(summary?.totalSugar ?? 0)}g`],
                    ["Fiber", `${Math.round(summary?.totalFiber ?? 0)}g`],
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

          {result.warnings.length > 0 && (
            <Card className="border-destructive/20">
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-4 w-4" /> Warnings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {result.warnings.map((w, i) => (
                  <div key={i} className="flex gap-3 p-3 bg-destructive/5 rounded-lg border border-destructive/10 text-sm">
                    <AlertTriangle className="h-4 w-4 text-destructive flex-shrink-0 mt-0.5" />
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
                  <CheckCircle className="h-4 w-4" /> What's Working
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {result.positives.map((p, i) => (
                  <div key={i} className="flex gap-3 p-3 bg-primary/5 rounded-lg border border-primary/10 text-sm">
                    <CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                    {p}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {result.recommendations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Smart Swaps</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(result.recommendations as Array<{ originalItem: string; suggestedItem: string; reason: string; expectedScoreImprovement: number }>).map((rec, i) => (
                  <div key={i} className="p-4 bg-card border rounded-xl">
                    <div className="flex items-center gap-3 mb-1.5">
                      <span className="text-sm line-through text-muted-foreground">{rec.originalItem}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                      <span className="text-sm font-semibold text-primary">{rec.suggestedItem}</span>
                      <Badge className="ml-auto text-xs" style={{ backgroundColor: "#2E7D32", color: "#fff" }}>
                        +{rec.expectedScoreImprovement} pts
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{rec.reason}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
