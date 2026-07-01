import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, healthProfilesTable, cartAnalysesTable } from "@workspace/db";
import {
  AnalyzeCartBody,
  AnalyzeCartResponse,
  GetAnalysisParams,
  GetAnalysisResponse,
} from "@workspace/api-zod";
import { analyzeCart } from "../lib/nutritionEngine";
import { asyncHandler } from "../lib/asyncHandler";

const router: IRouter = Router();

router.post(
  "/analysis/analyze",
  asyncHandler(async (req, res): Promise<void> => {
    const parsed = AnalyzeCartBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid request body", details: parsed.error.flatten().fieldErrors });
      return;
    }

    if (parsed.data.items.length === 0) {
      res.status(400).json({ error: "Cart must contain at least one item" });
      return;
    }

    const [profile] = await db
      .select()
      .from(healthProfilesTable)
      .where(eq(healthProfilesTable.id, parsed.data.profileId));

    if (!profile) {
      res.status(404).json({ error: "Profile not found" });
      return;
    }

    const analysisResult = analyzeCart(
      parsed.data.items as Parameters<typeof analyzeCart>[0],
      {
        healthConditions: profile.healthConditions,
        allergies: profile.allergies,
        dietaryPreferences: profile.dietaryPreferences,
        healthGoals: profile.healthGoals,
        activityLevel: profile.activityLevel,
        medicalRestrictions: profile.medicalRestrictions,
        age: profile.age,
        weight: profile.weight,
        height: profile.height,
        gender: profile.gender,
      },
    );

    const [saved] = await db
      .insert(cartAnalysesTable)
      .values({
        profileId: parsed.data.profileId,
        supermarket: parsed.data.supermarket,
        score: analysisResult.score,
        scoreLabel: analysisResult.scoreLabel,
        nutritionSummary: analysisResult.nutritionSummary,
        warnings: analysisResult.warnings,
        positives: analysisResult.positives,
        deficiencies: analysisResult.deficiencies,
        recommendations: analysisResult.recommendations,
        items: parsed.data.items,
      })
      .returning();

    if (!saved) {
      res.status(500).json({ error: "Failed to save analysis" });
      return;
    }

    res.json(
      AnalyzeCartResponse.parse({
        ...saved,
        nutritionSummary: saved.nutritionSummary as object,
        recommendations: saved.recommendations as object[],
        items: saved.items as object[],
        createdAt: saved.createdAt.toISOString(),
      }),
    );
  }),
);

router.get(
  "/analysis/:id",
  asyncHandler(async (req, res): Promise<void> => {
    const params = GetAnalysisParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid analysis ID" });
      return;
    }

    const [analysis] = await db
      .select()
      .from(cartAnalysesTable)
      .where(eq(cartAnalysesTable.id, params.data.id));

    if (!analysis) {
      res.status(404).json({ error: "Analysis not found" });
      return;
    }

    res.json(
      GetAnalysisResponse.parse({
        ...analysis,
        nutritionSummary: analysis.nutritionSummary as object,
        recommendations: analysis.recommendations as object[],
        items: analysis.items as object[],
        createdAt: analysis.createdAt.toISOString(),
      }),
    );
  }),
);

export default router;
