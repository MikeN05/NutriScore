import { useParams, Link } from "wouter";
import { useGetStatsSummary, getGetStatsSummaryQueryKey, useGetProfileAnalyses, getGetProfileAnalysesQueryKey, useGetProfile, getGetProfileQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { Activity, Award, TrendingUp, AlertTriangle, ArrowRight, Plus } from "lucide-react";

const SCORE_COLORS: Record<string, string> = {
  Excellent: "#2E7D32",
  Good: "#66BB6A",
  Fair: "#FFB300",
  Poor: "#F57C00",
  Critical: "#D32F2F",
};

export default function Dashboard() {
  const params = useParams<{ profileId: string }>();
  const profileId = parseInt(params.profileId ?? "0", 10);

  const { data: profile, isLoading: profileLoading } = useGetProfile(profileId, {
    query: { enabled: !!profileId, queryKey: getGetProfileQueryKey(profileId) },
  });

  const { data: stats, isLoading: statsLoading } = useGetStatsSummary(profileId, {
    query: { enabled: !!profileId, queryKey: getGetStatsSummaryQueryKey(profileId) },
  });

  const { data: analyses, isLoading: analysesLoading } = useGetProfileAnalyses(profileId, {
    query: { enabled: !!profileId, queryKey: getGetProfileAnalysesQueryKey(profileId) },
  });

  const isLoading = profileLoading || statsLoading || analysesLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  const trendData = stats?.recentTrend.map((t) => ({
    date: new Date(t.date).toLocaleDateString("en", { month: "short", day: "numeric" }),
    score: t.score,
  })) ?? [];

  return (
    <div className="space-y-8" data-testid="dashboard-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">
            {profile ? `${profile.firstName}'s Dashboard` : "Dashboard"}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Your nutrition health overview</p>
        </div>
        <Link href="/demo">
          <Button className="gap-2" data-testid="button-new-analysis">
            <Plus className="h-4 w-4" /> New Analysis
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card data-testid="stat-total-analyses">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Activity className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.totalAnalyses}</p>
                  <p className="text-xs text-muted-foreground">Total Analyses</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="stat-avg-score">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{Math.round(stats.averageScore)}</p>
                  <p className="text-xs text-muted-foreground">Average Score</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="stat-best-score">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Award className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.bestScore}</p>
                  <p className="text-xs text-muted-foreground">Best Score</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card data-testid="stat-warning">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-destructive/10 rounded-lg">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <div>
                  <p className="text-sm font-semibold leading-tight line-clamp-2">
                    {stats.mostCommonWarning ?? "No warnings yet"}
                  </p>
                  <p className="text-xs text-muted-foreground">Top Warning</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Score Trend Chart */}
      {trendData.length > 0 ? (
        <Card data-testid="card-trend">
          <CardHeader>
            <CardTitle className="text-base">Score Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="#2E7D32"
                  strokeWidth={2}
                  dot={{ fill: "#2E7D32", r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed" data-testid="card-no-data">
          <CardContent className="py-16 text-center">
            <Activity className="h-10 w-10 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold mb-2">No analyses yet</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Run your first cart analysis to start tracking your nutrition health score.
            </p>
            <Link href="/demo">
              <Button data-testid="button-run-first-analysis">Run Demo Analysis</Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Recent Analyses */}
      {analyses && analyses.length > 0 && (
        <Card data-testid="card-recent-analyses">
          <CardHeader>
            <CardTitle className="text-base">Recent Analyses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analyses.slice(0, 5).map((analysis, i) => {
                const color = SCORE_COLORS[analysis.scoreLabel] ?? "#666";
                return (
                  <Link key={analysis.id} href={`/analysis/${analysis.id}`}>
                    <div
                      className="flex items-center gap-4 p-3 rounded-xl border hover:bg-muted/50 cursor-pointer transition-colors"
                      data-testid={`analysis-row-${i}`}
                    >
                      <div
                        className="w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm text-white flex-shrink-0"
                        style={{ backgroundColor: color }}
                      >
                        {analysis.score}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{analysis.supermarket}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(analysis.createdAt).toLocaleDateString()} &middot; {(analysis.items as object[]).length} items
                        </p>
                      </div>
                      <Badge style={{ backgroundColor: color, color: "#fff", borderColor: color }} className="text-xs">
                        {analysis.scoreLabel}
                      </Badge>
                      <ArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
