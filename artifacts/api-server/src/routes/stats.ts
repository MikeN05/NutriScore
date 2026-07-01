import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, cartAnalysesTable } from "@workspace/db";
import { GetStatsSummaryParams, GetStatsSummaryResponse } from "@workspace/api-zod";
import { asyncHandler } from "../lib/asyncHandler";

const router: IRouter = Router();

router.get(
  "/stats/summary/:profileId",
  asyncHandler(async (req, res): Promise<void> => {
    const params = GetStatsSummaryParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid profile ID" });
      return;
    }

    const analyses = await db
      .select()
      .from(cartAnalysesTable)
      .where(eq(cartAnalysesTable.profileId, params.data.profileId))
      .orderBy(desc(cartAnalysesTable.createdAt))
      .limit(30);

    const totalAnalyses = analyses.length;
    const averageScore =
      totalAnalyses > 0
        ? analyses.reduce((sum, a) => sum + a.score, 0) / totalAnalyses
        : 0;
    const bestScore =
      totalAnalyses > 0 ? Math.max(...analyses.map((a) => a.score)) : 0;

    const recentTrend = analyses
      .slice(0, 10)
      .reverse()
      .map((a) => ({
        date: a.createdAt.toISOString().split("T")[0] as string,
        score: a.score,
        scoreLabel: a.scoreLabel,
      }));

    // Find most common warning
    const warningCounts: Record<string, number> = {};
    for (const analysis of analyses) {
      for (const warning of analysis.warnings) {
        const key = warning.slice(0, 60);
        warningCounts[key] = (warningCounts[key] ?? 0) + 1;
      }
    }
    const mostCommonWarning =
      Object.keys(warningCounts).length > 0
        ? Object.entries(warningCounts).sort((a, b) => b[1] - a[1])[0]![0]
        : null;

    res.json(
      GetStatsSummaryResponse.parse({
        totalAnalyses,
        averageScore,
        bestScore,
        recentTrend,
        mostCommonWarning,
      }),
    );
  }),
);

export default router;
