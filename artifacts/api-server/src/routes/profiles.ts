import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import { db, healthProfilesTable, cartAnalysesTable } from "@workspace/db";
import {
  CreateProfileBody,
  CreateProfileResponse,
  GetProfileParams,
  GetProfileResponse,
  UpdateProfileParams,
  UpdateProfileBody,
  UpdateProfileResponse,
  GetProfileAnalysesParams,
  GetProfileAnalysesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/profiles", async (req, res): Promise<void> => {
  const parsed = CreateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [profile] = await db
    .insert(healthProfilesTable)
    .values({
      firstName: parsed.data.firstName,
      age: parsed.data.age,
      gender: parsed.data.gender,
      height: parsed.data.height,
      weight: parsed.data.weight,
      healthConditions: parsed.data.healthConditions ?? [],
      allergies: parsed.data.allergies ?? [],
      dietaryPreferences: parsed.data.dietaryPreferences ?? [],
      healthGoals: parsed.data.healthGoals,
      activityLevel: parsed.data.activityLevel,
      medicalRestrictions: parsed.data.medicalRestrictions ?? [],
    })
    .returning();

  res.status(201).json(
    CreateProfileResponse.parse({
      ...profile,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
    }),
  );
});

router.get("/profiles/:id", async (req, res): Promise<void> => {
  const params = GetProfileParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [profile] = await db
    .select()
    .from(healthProfilesTable)
    .where(eq(healthProfilesTable.id, params.data.id));

  if (!profile) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }

  res.json(
    GetProfileResponse.parse({
      ...profile,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
    }),
  );
});

router.put("/profiles/:id", async (req, res): Promise<void> => {
  const params = UpdateProfileParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Partial<typeof healthProfilesTable.$inferInsert> = {};
  if (parsed.data.firstName !== undefined) updateData.firstName = parsed.data.firstName;
  if (parsed.data.age !== undefined) updateData.age = parsed.data.age;
  if (parsed.data.gender !== undefined) updateData.gender = parsed.data.gender;
  if (parsed.data.height !== undefined) updateData.height = parsed.data.height;
  if (parsed.data.weight !== undefined) updateData.weight = parsed.data.weight;
  if (parsed.data.healthConditions !== undefined) updateData.healthConditions = parsed.data.healthConditions;
  if (parsed.data.allergies !== undefined) updateData.allergies = parsed.data.allergies;
  if (parsed.data.dietaryPreferences !== undefined) updateData.dietaryPreferences = parsed.data.dietaryPreferences;
  if (parsed.data.healthGoals !== undefined) updateData.healthGoals = parsed.data.healthGoals;
  if (parsed.data.activityLevel !== undefined) updateData.activityLevel = parsed.data.activityLevel;
  if (parsed.data.medicalRestrictions !== undefined) updateData.medicalRestrictions = parsed.data.medicalRestrictions;

  const [profile] = await db
    .update(healthProfilesTable)
    .set(updateData)
    .where(eq(healthProfilesTable.id, params.data.id))
    .returning();

  if (!profile) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }

  res.json(
    UpdateProfileResponse.parse({
      ...profile,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
    }),
  );
});

router.get("/profiles/:id/analyses", async (req, res): Promise<void> => {
  const params = GetProfileAnalysesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const analyses = await db
    .select()
    .from(cartAnalysesTable)
    .where(eq(cartAnalysesTable.profileId, params.data.id))
    .orderBy(desc(cartAnalysesTable.createdAt))
    .limit(20);

  const parsed = GetProfileAnalysesResponse.parse(
    analyses.map((a) => ({
      ...a,
      nutritionSummary: a.nutritionSummary as object,
      recommendations: a.recommendations as object[],
      items: a.items as object[],
      createdAt: a.createdAt.toISOString(),
    })),
  );

  res.json(parsed);
});

export default router;
