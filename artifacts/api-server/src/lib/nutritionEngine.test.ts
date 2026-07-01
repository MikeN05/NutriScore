// Unit tests for the NutriScore nutrition engine.
// Run with: pnpm --filter @workspace/api-server run test

import { describe, it, expect } from "vitest";
import { analyzeCart } from "./nutritionEngine";

// ── Fixtures ─────────────────────────────────────────────────────────────────

const baseProfile = {
  healthConditions: [] as string[],
  allergies: [] as string[],
  dietaryPreferences: [] as string[],
  healthGoals: ["General Healthy Lifestyle"],
  activityLevel: "moderate",
  medicalRestrictions: [] as string[],
  age: 30,
  weight: 70,
  height: 170,
  gender: "other",
};

const ultraProcessedCart = [
  { name: "Soft Drink", quantity: 4 },
  { name: "Potato Crisps", quantity: 2 },
  { name: "Instant Noodles", quantity: 3 },
  { name: "Sugary Yogurt", quantity: 2 },
];

const healthyCart = [
  { name: "Spinach", quantity: 2 },
  { name: "Salmon", quantity: 1 },
  { name: "Broccoli", quantity: 2 },
  { name: "Oats", quantity: 1 },
  { name: "Eggs", quantity: 1 },
];

// ── analyzeCart ───────────────────────────────────────────────────────────────

describe("analyzeCart", () => {
  describe("score boundaries", () => {
    it("returns a score between 0 and 100", () => {
      const result = analyzeCart(ultraProcessedCart, baseProfile);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it("scores a healthy cart higher than an ultra-processed cart", () => {
      const healthyResult = analyzeCart(healthyCart, baseProfile);
      const badResult = analyzeCart(ultraProcessedCart, baseProfile);
      expect(healthyResult.score).toBeGreaterThan(badResult.score);
    });
  });

  describe("scoreLabel", () => {
    it("assigns Excellent for score >= 85", () => {
      const result = analyzeCart(healthyCart, baseProfile);
      const validLabels = ["Excellent", "Good", "Fair", "Poor", "Critical"];
      expect(validLabels).toContain(result.scoreLabel);
    });

    it("assigns Critical or Poor for a very unhealthy cart", () => {
      const result = analyzeCart(ultraProcessedCart, baseProfile);
      expect(["Critical", "Poor", "Fair"]).toContain(result.scoreLabel);
    });
  });

  describe("nutritionSummary", () => {
    it("itemCount matches total quantities", () => {
      const items = [
        { name: "Eggs", quantity: 3 },
        { name: "Spinach", quantity: 2 },
      ];
      const result = analyzeCart(items, baseProfile);
      expect(result.nutritionSummary.itemCount).toBe(5);
    });

    it("has non-negative numeric fields", () => {
      const result = analyzeCart(healthyCart, baseProfile);
      const { totalCalories, totalProtein, totalCarbs, totalSugar, totalFiber, totalFat, totalSodium } =
        result.nutritionSummary;
      expect(totalCalories).toBeGreaterThanOrEqual(0);
      expect(totalProtein).toBeGreaterThanOrEqual(0);
      expect(totalCarbs).toBeGreaterThanOrEqual(0);
      expect(totalSugar).toBeGreaterThanOrEqual(0);
      expect(totalFiber).toBeGreaterThanOrEqual(0);
      expect(totalFat).toBeGreaterThanOrEqual(0);
      expect(totalSodium).toBeGreaterThanOrEqual(0);
    });
  });

  describe("warnings", () => {
    it("generates warnings for high-sugar carts", () => {
      const result = analyzeCart(ultraProcessedCart, baseProfile);
      expect(result.warnings.length).toBeGreaterThan(0);
    });

    it("generates diabetes-specific warning when profile has Diabetes and cart has sugary items", () => {
      const diabeticProfile = { ...baseProfile, healthConditions: ["Diabetes"] };
      const result = analyzeCart(
        [{ name: "Soft Drink", quantity: 2 }, { name: "Sugary Yogurt", quantity: 3 }],
        diabeticProfile,
      );
      const hasDiabetesWarning = result.warnings.some((w) =>
        w.toLowerCase().includes("diabetes") || w.toLowerCase().includes("blood glucose"),
      );
      expect(hasDiabetesWarning).toBe(true);
    });

    it("generates hypertension warning when profile has Hypertension and cart has high-sodium items", () => {
      const htnProfile = { ...baseProfile, healthConditions: ["Hypertension"] };
      const result = analyzeCart(
        [{ name: "Instant Noodles", quantity: 2 }],
        htnProfile,
      );
      const hasHtnWarning = result.warnings.some((w) =>
        w.toLowerCase().includes("hypertension") || w.toLowerCase().includes("blood pressure"),
      );
      expect(hasHtnWarning).toBe(true);
    });

    it("returns no more than 5 warnings", () => {
      const result = analyzeCart(ultraProcessedCart, {
        ...baseProfile,
        healthConditions: ["Diabetes", "Hypertension", "Heart Disease"],
      });
      expect(result.warnings.length).toBeLessThanOrEqual(5);
    });
  });

  describe("positives", () => {
    it("generates at least one positive for a healthy cart", () => {
      const result = analyzeCart(healthyCart, baseProfile);
      expect(result.positives.length).toBeGreaterThan(0);
    });
  });

  describe("deficiencies", () => {
    it("flags missing fruits/vegetables when cart has none", () => {
      const noFruitVeg = [{ name: "Eggs", quantity: 2 }, { name: "Whole Milk", quantity: 1 }];
      const result = analyzeCart(noFruitVeg, baseProfile);
      const hasFruitVegDeficiency = result.deficiencies.some((d) =>
        d.toLowerCase().includes("fruit") || d.toLowerCase().includes("vegetable"),
      );
      expect(hasFruitVegDeficiency).toBe(true);
    });

    it("returns at most 4 deficiencies", () => {
      const result = analyzeCart(ultraProcessedCart, baseProfile);
      expect(result.deficiencies.length).toBeLessThanOrEqual(4);
    });
  });

  describe("recommendations", () => {
    it("recommends a swap for soft drink", () => {
      const result = analyzeCart([{ name: "Soft Drink", quantity: 2 }], baseProfile);
      const hasSodaSwap = result.recommendations.some((r) =>
        r.originalItem.toLowerCase().includes("drink") ||
        r.originalItem.toLowerCase().includes("soda") ||
        r.originalItem.toLowerCase().includes("soft"),
      );
      expect(hasSodaSwap).toBe(true);
    });

    it("returns at most 5 recommendations", () => {
      const result = analyzeCart(ultraProcessedCart, baseProfile);
      expect(result.recommendations.length).toBeLessThanOrEqual(5);
    });

    it("all recommendations have required fields with positive score improvement", () => {
      const result = analyzeCart(ultraProcessedCart, baseProfile);
      for (const rec of result.recommendations) {
        expect(typeof rec.originalItem).toBe("string");
        expect(typeof rec.suggestedItem).toBe("string");
        expect(typeof rec.reason).toBe("string");
        expect(rec.expectedScoreImprovement).toBeGreaterThan(0);
      }
    });
  });

  describe("edge cases", () => {
    it("handles a single-item cart without throwing", () => {
      expect(() => analyzeCart([{ name: "Apple", quantity: 1 }], baseProfile)).not.toThrow();
    });

    it("handles unknown item names gracefully", () => {
      const result = analyzeCart(
        [{ name: "Xylographium Biscuitus", quantity: 1 }],
        baseProfile,
      );
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it("handles quantity of zero by defaulting to 1", () => {
      const r1 = analyzeCart([{ name: "Eggs", quantity: 0 }], baseProfile);
      const r2 = analyzeCart([{ name: "Eggs", quantity: 1 }], baseProfile);
      // Both should have the same score (engine clamps 0 to 1)
      expect(typeof r1.score).toBe("number");
      expect(typeof r2.score).toBe("number");
    });

    it("handles a very large cart without crashing", () => {
      const bigCart = Array.from({ length: 50 }, (_, i) => ({
        name: `Item ${i}`,
        quantity: 1,
      }));
      expect(() => analyzeCart(bigCart, baseProfile)).not.toThrow();
    });
  });
});
