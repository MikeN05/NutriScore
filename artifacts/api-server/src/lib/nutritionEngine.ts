// NutriScore Nutrition Engine — rule-based analysis

interface CartItem {
  name: string;
  quantity: number;
  price?: number | null;
  productUrl?: string | null;
  imageUrl?: string | null;
  ingredients?: string | null;
  processingLevel?: string | null;
  calories?: number | null;
  protein?: number | null;
  carbohydrates?: number | null;
  sugar?: number | null;
  fiber?: number | null;
  totalFat?: number | null;
  saturatedFat?: number | null;
  transFat?: number | null;
  sodium?: number | null;
}

interface HealthProfile {
  healthConditions: string[];
  allergies: string[];
  dietaryPreferences: string[];
  healthGoals: string[];
  activityLevel: string;
  medicalRestrictions: string[];
  age: number;
  weight: number;
  height: number;
  gender: string;
}

interface NutritionSummary {
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalSugar: number;
  totalFiber: number;
  totalFat: number;
  totalSodium: number;
  itemCount: number;
}

interface Recommendation {
  originalItem: string;
  suggestedItem: string;
  reason: string;
  expectedScoreImprovement: number;
}

interface AnalysisResult {
  score: number;
  scoreLabel: "Excellent" | "Good" | "Fair" | "Poor" | "Critical";
  nutritionSummary: NutritionSummary;
  warnings: string[];
  positives: string[];
  deficiencies: string[];
  recommendations: Recommendation[];
}

// Heuristic nutrition data for common items when none provided
const NUTRITION_HINTS: Record<string, Partial<CartItem>> = {
  "white bread": { calories: 265, protein: 9, carbohydrates: 49, sugar: 5, fiber: 2.7, totalFat: 3.2, saturatedFat: 0.7, sodium: 490, processingLevel: "processed" },
  "whole wheat bread": { calories: 247, protein: 13, carbohydrates: 41, sugar: 5, fiber: 6, totalFat: 4, saturatedFat: 0.5, sodium: 400, processingLevel: "processed" },
  "sugary yogurt": { calories: 150, protein: 4, carbohydrates: 28, sugar: 24, fiber: 0, totalFat: 2.5, saturatedFat: 1.5, sodium: 80, processingLevel: "processed" },
  "plain greek yogurt": { calories: 100, protein: 17, carbohydrates: 6, sugar: 4, fiber: 0, totalFat: 0.7, saturatedFat: 0.4, sodium: 50, processingLevel: "minimally_processed" },
  "potato crisps": { calories: 536, protein: 7, carbohydrates: 53, sugar: 0.5, fiber: 5, totalFat: 35, saturatedFat: 3.1, transFat: 0, sodium: 500, processingLevel: "ultra_processed" },
  "chips": { calories: 536, protein: 7, carbohydrates: 53, sugar: 0.5, fiber: 5, totalFat: 35, saturatedFat: 3.1, transFat: 0, sodium: 500, processingLevel: "ultra_processed" },
  "soft drink": { calories: 140, protein: 0, carbohydrates: 39, sugar: 39, fiber: 0, totalFat: 0, saturatedFat: 0, sodium: 45, processingLevel: "ultra_processed" },
  "soda": { calories: 140, protein: 0, carbohydrates: 39, sugar: 39, fiber: 0, totalFat: 0, saturatedFat: 0, sodium: 45, processingLevel: "ultra_processed" },
  "cola": { calories: 140, protein: 0, carbohydrates: 39, sugar: 39, fiber: 0, totalFat: 0, saturatedFat: 0, sodium: 45, processingLevel: "ultra_processed" },
  "eggs": { calories: 155, protein: 13, carbohydrates: 1.1, sugar: 1.1, fiber: 0, totalFat: 11, saturatedFat: 3.3, sodium: 124, processingLevel: "unprocessed" },
  "whole milk": { calories: 61, protein: 3.2, carbohydrates: 4.8, sugar: 5, fiber: 0, totalFat: 3.3, saturatedFat: 1.9, sodium: 43, processingLevel: "minimally_processed" },
  "apple": { calories: 52, protein: 0.3, carbohydrates: 14, sugar: 10, fiber: 2.4, totalFat: 0.2, saturatedFat: 0, sodium: 1, processingLevel: "unprocessed" },
  "banana": { calories: 89, protein: 1.1, carbohydrates: 23, sugar: 12, fiber: 2.6, totalFat: 0.3, saturatedFat: 0.1, sodium: 1, processingLevel: "unprocessed" },
  "orange juice": { calories: 45, protein: 0.7, carbohydrates: 10, sugar: 8.4, fiber: 0.2, totalFat: 0.2, saturatedFat: 0, sodium: 1, processingLevel: "processed" },
  "instant noodles": { calories: 355, protein: 8, carbohydrates: 52, sugar: 2, fiber: 3, totalFat: 13, saturatedFat: 5, sodium: 1500, processingLevel: "ultra_processed" },
  "butter": { calories: 717, protein: 0.8, carbohydrates: 0.1, sugar: 0.1, fiber: 0, totalFat: 81, saturatedFat: 51, sodium: 11, processingLevel: "processed" },
  "margarine": { calories: 720, protein: 0.2, carbohydrates: 0.9, sugar: 0.1, fiber: 0, totalFat: 80, saturatedFat: 25, transFat: 5, sodium: 490, processingLevel: "ultra_processed" },
  "salmon": { calories: 208, protein: 20, carbohydrates: 0, sugar: 0, fiber: 0, totalFat: 13, saturatedFat: 3, sodium: 59, processingLevel: "unprocessed" },
  "chicken breast": { calories: 165, protein: 31, carbohydrates: 0, sugar: 0, fiber: 0, totalFat: 3.6, saturatedFat: 1, sodium: 74, processingLevel: "unprocessed" },
  "spinach": { calories: 23, protein: 2.9, carbohydrates: 3.6, sugar: 0.4, fiber: 2.2, totalFat: 0.4, saturatedFat: 0.1, sodium: 79, processingLevel: "unprocessed" },
  "broccoli": { calories: 34, protein: 2.8, carbohydrates: 7, sugar: 1.7, fiber: 2.6, totalFat: 0.4, saturatedFat: 0.1, sodium: 33, processingLevel: "unprocessed" },
  "oats": { calories: 389, protein: 17, carbohydrates: 66, sugar: 1.1, fiber: 10.6, totalFat: 7, saturatedFat: 1.2, sodium: 2, processingLevel: "minimally_processed" },
};

function inferNutrition(item: CartItem): CartItem {
  const nameLower = item.name.toLowerCase();
  for (const [hint, data] of Object.entries(NUTRITION_HINTS)) {
    if (nameLower.includes(hint)) {
      return { ...data, ...item, name: item.name };
    }
  }
  return item;
}

function calcNutritionSummary(items: CartItem[]): NutritionSummary {
  const summary: NutritionSummary = {
    totalCalories: 0,
    totalProtein: 0,
    totalCarbs: 0,
    totalSugar: 0,
    totalFiber: 0,
    totalFat: 0,
    totalSodium: 0,
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
  };

  for (const item of items) {
    const enriched = inferNutrition(item);
    const q = item.quantity;
    summary.totalCalories += (enriched.calories ?? 0) * q;
    summary.totalProtein += (enriched.protein ?? 0) * q;
    summary.totalCarbs += (enriched.carbohydrates ?? 0) * q;
    summary.totalSugar += (enriched.sugar ?? 0) * q;
    summary.totalFiber += (enriched.fiber ?? 0) * q;
    summary.totalFat += (enriched.totalFat ?? 0) * q;
    summary.totalSodium += (enriched.sodium ?? 0) * q;
  }

  return summary;
}

const SWAP_RULES: Array<{ match: string[]; suggested: string; reason: string; points: number }> = [
  { match: ["white bread"], suggested: "Whole Wheat Bread", reason: "More fiber and nutrients with a lower glycemic index.", points: 8 },
  { match: ["sugary yogurt"], suggested: "Plain Greek Yogurt", reason: "Much higher protein and significantly less added sugar.", points: 10 },
  { match: ["potato crisps", "chips"], suggested: "Unsalted Mixed Nuts", reason: "Healthier fats, more protein, and far fewer additives.", points: 12 },
  { match: ["soft drink", "soda", "cola"], suggested: "Sparkling Water or Herbal Tea", reason: "Eliminates 39g of sugar per serving with no nutritional loss.", points: 15 },
  { match: ["margarine"], suggested: "Extra Virgin Olive Oil", reason: "Eliminates trans fats; provides beneficial monounsaturated fats.", points: 10 },
  { match: ["instant noodles"], suggested: "Whole Grain Pasta", reason: "Far less sodium, more fiber, and no ultra-processed additives.", points: 14 },
  { match: ["butter"], suggested: "Avocado or Olive Oil", reason: "Replaces saturated fat with heart-healthy unsaturated fats.", points: 6 },
];

function generateRecommendations(items: CartItem[], profile: HealthProfile): Recommendation[] {
  const recs: Recommendation[] = [];

  for (const item of items) {
    const enriched = inferNutrition(item);
    const nameLower = item.name.toLowerCase();

    for (const rule of SWAP_RULES) {
      if (rule.match.some((m) => nameLower.includes(m))) {
        recs.push({
          originalItem: item.name,
          suggestedItem: rule.suggested,
          reason: rule.reason,
          expectedScoreImprovement: rule.points,
        });
        break;
      }
    }

    // Disease-specific swaps
    if (profile.healthConditions.includes("Diabetes") || profile.healthConditions.includes("diabetes")) {
      if ((enriched.sugar ?? 0) > 15) {
        const exists = recs.some((r) => r.originalItem === item.name);
        if (!exists) {
          recs.push({
            originalItem: item.name,
            suggestedItem: `Low-Sugar Alternative to ${item.name}`,
            reason: `High sugar content (${Math.round(enriched.sugar ?? 0)}g) is particularly risky for managing blood glucose.`,
            expectedScoreImprovement: 8,
          });
        }
      }
    }

    if (profile.healthConditions.includes("Hypertension") || profile.healthConditions.includes("hypertension")) {
      if ((enriched.sodium ?? 0) > 400) {
        const exists = recs.some((r) => r.originalItem === item.name);
        if (!exists) {
          recs.push({
            originalItem: item.name,
            suggestedItem: `Low-Sodium Alternative to ${item.name}`,
            reason: `Sodium level (${Math.round(enriched.sodium ?? 0)}mg) can elevate blood pressure significantly.`,
            expectedScoreImprovement: 7,
          });
        }
      }
    }
  }

  return recs.slice(0, 5);
}

function calcScore(items: CartItem[], summary: NutritionSummary, profile: HealthProfile): number {
  let score = 60; // Start at neutral

  const itemCount = Math.max(items.length, 1);
  const enrichedItems = items.map(inferNutrition);

  // Fiber bonus (high fiber = healthy)
  const avgFiber = summary.totalFiber / itemCount;
  score += Math.min(avgFiber * 1.5, 10);

  // Protein bonus
  const avgProtein = summary.totalProtein / itemCount;
  score += Math.min(avgProtein * 0.3, 8);

  // Sugar penalty
  const avgSugar = summary.totalSugar / itemCount;
  score -= Math.min(avgSugar * 0.8, 15);

  // Sodium penalty
  const avgSodium = summary.totalSodium / itemCount;
  score -= Math.min(avgSodium / 100, 10);

  // Saturated fat penalty
  const avgSatFat = enrichedItems.reduce((s, i) => s + ((i.saturatedFat ?? 0) * i.quantity), 0) / itemCount;
  score -= Math.min(avgSatFat * 0.5, 8);

  // Trans fat — heavy penalty
  const totalTransFat = enrichedItems.reduce((s, i) => s + ((i.transFat ?? 0) * i.quantity), 0);
  score -= Math.min(totalTransFat * 5, 15);

  // Ultra-processed penalty
  const ultraProcessedCount = enrichedItems.filter((i) => i.processingLevel === "ultra_processed").length;
  score -= ultraProcessedCount * 4;

  // Unprocessed bonus
  const naturalCount = enrichedItems.filter((i) => i.processingLevel === "unprocessed" || i.processingLevel === "minimally_processed").length;
  score += naturalCount * 3;

  // Disease-specific penalties
  if (profile.healthConditions.includes("Diabetes") || profile.healthConditions.includes("diabetes")) {
    if (avgSugar > 10) score -= 10;
  }
  if (profile.healthConditions.includes("Hypertension") || profile.healthConditions.includes("hypertension")) {
    if (avgSodium > 500) score -= 10;
  }
  if (profile.healthConditions.includes("Heart Disease") || profile.healthConditions.includes("heart disease")) {
    if (avgSatFat > 5) score -= 8;
    score -= totalTransFat * 3;
  }
  if (profile.healthConditions.includes("High Cholesterol") || profile.healthConditions.includes("high cholesterol")) {
    if (avgSatFat > 4) score -= 6;
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}

function getScoreLabel(score: number): "Excellent" | "Good" | "Fair" | "Poor" | "Critical" {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Good";
  if (score >= 50) return "Fair";
  if (score >= 30) return "Poor";
  return "Critical";
}

function generateWarnings(items: CartItem[], summary: NutritionSummary, profile: HealthProfile): string[] {
  const warnings: string[] = [];
  const enrichedItems = items.map(inferNutrition);
  const itemCount = Math.max(items.length, 1);

  if (summary.totalSugar / itemCount > 20) {
    warnings.push(`High average sugar content (${Math.round(summary.totalSugar / itemCount)}g per item). Aim for less than 10g added sugar per item.`);
  }
  if (summary.totalSodium / itemCount > 600) {
    warnings.push(`Elevated sodium levels (${Math.round(summary.totalSodium / itemCount)}mg average). Target less than 400mg per item.`);
  }
  const transTotal = enrichedItems.reduce((s, i) => s + ((i.transFat ?? 0) * i.quantity), 0);
  if (transTotal > 1) {
    warnings.push("Trans fats detected in your cart. These are strongly linked to cardiovascular disease and have no safe consumption level.");
  }
  const ultraCount = enrichedItems.filter((i) => i.processingLevel === "ultra_processed").length;
  if (ultraCount > items.length * 0.4) {
    warnings.push(`${ultraCount} ultra-processed items in your cart. These products are associated with higher risk of obesity, diabetes, and cardiovascular disease.`);
  }

  // Condition-specific warnings
  if (profile.healthConditions.includes("Diabetes") || profile.healthConditions.includes("diabetes")) {
    const highSugarItems = enrichedItems.filter((i) => (i.sugar ?? 0) > 15).map((i) => i.name);
    if (highSugarItems.length > 0) {
      warnings.push(`Diabetes alert: High-glycemic items detected (${highSugarItems.slice(0, 2).join(", ")}). These can cause blood sugar spikes.`);
    }
  }
  if (profile.healthConditions.includes("Hypertension") || profile.healthConditions.includes("hypertension")) {
    const highSodiumItems = enrichedItems.filter((i) => (i.sodium ?? 0) > 500).map((i) => i.name);
    if (highSodiumItems.length > 0) {
      warnings.push(`Hypertension alert: High-sodium items detected (${highSodiumItems.slice(0, 2).join(", ")}). Excess sodium raises blood pressure.`);
    }
  }
  if (profile.healthConditions.includes("Heart Disease") || profile.healthConditions.includes("heart disease") ||
      profile.healthConditions.includes("High Cholesterol") || profile.healthConditions.includes("high cholesterol")) {
    const satFatItems = enrichedItems.filter((i) => (i.saturatedFat ?? 0) > 5).map((i) => i.name);
    if (satFatItems.length > 0) {
      warnings.push(`Cardiovascular alert: Items high in saturated fat (${satFatItems.slice(0, 2).join(", ")}) can raise LDL cholesterol.`);
    }
  }

  return warnings.slice(0, 5);
}

function generatePositives(items: CartItem[], summary: NutritionSummary, profile: HealthProfile): string[] {
  const positives: string[] = [];
  const enrichedItems = items.map(inferNutrition);
  const itemCount = Math.max(items.length, 1);

  if (summary.totalFiber / itemCount > 3) {
    positives.push("Good fiber intake — supports digestive health and satiety.");
  }
  if (summary.totalProtein / itemCount > 10) {
    positives.push("Strong protein content — aids muscle maintenance and keeps you full longer.");
  }
  const naturalCount = enrichedItems.filter((i) => i.processingLevel === "unprocessed").length;
  if (naturalCount > 0) {
    positives.push(`${naturalCount} whole, unprocessed items — excellent foundation for a healthy diet.`);
  }
  if (summary.totalCalories / itemCount < 200) {
    positives.push("Low-calorie cart composition — supports healthy weight management.");
  }
  const lowSodiumItems = enrichedItems.filter((i) => (i.sodium ?? 0) < 150);
  if (lowSodiumItems.length > items.length * 0.5) {
    positives.push("More than half your items are low in sodium — great for blood pressure.");
  }

  if (positives.length === 0) {
    positives.push("Cart submitted for analysis. Review recommendations to improve your health score.");
  }

  return positives;
}

function generateDeficiencies(items: CartItem[], summary: NutritionSummary, profile: HealthProfile): string[] {
  const deficiencies: string[] = [];
  const itemCount = Math.max(items.length, 1);

  if (summary.totalFiber / itemCount < 2) {
    deficiencies.push("Low fiber — consider adding whole grains, legumes, or vegetables.");
  }
  if (summary.totalProtein / itemCount < 5) {
    deficiencies.push("Limited protein sources — add lean meats, fish, eggs, legumes, or dairy.");
  }

  // Check for fruit/vegetable presence
  const fruitVegKeywords = ["apple", "banana", "orange", "spinach", "broccoli", "carrot", "tomato", "pepper", "kale", "berry", "mango", "pineapple", "grape"];
  const hasFruitVeg = items.some((i) => fruitVegKeywords.some((k) => i.name.toLowerCase().includes(k)));
  if (!hasFruitVeg) {
    deficiencies.push("No fruits or vegetables detected — these are essential for vitamins, minerals, and antioxidants.");
  }

  // Check for whole grains
  const wholeGrainKeywords = ["whole wheat", "whole grain", "oat", "quinoa", "brown rice", "barley"];
  const hasWholeGrains = items.some((i) => wholeGrainKeywords.some((k) => i.name.toLowerCase().includes(k)));
  if (!hasWholeGrains) {
    deficiencies.push("Whole grains appear to be missing — they provide sustained energy and important B vitamins.");
  }

  if (profile.healthConditions.includes("Pregnancy") || profile.healthConditions.includes("pregnancy")) {
    deficiencies.push("For pregnancy: ensure adequate folate (leafy greens), iron (lean meats, legumes), and calcium (dairy/fortified foods).");
  }
  if (profile.healthConditions.includes("Weak Immunity") || profile.healthConditions.includes("weak immunity")) {
    deficiencies.push("For immune support: add Vitamin C-rich foods (citrus, bell peppers) and zinc sources (pumpkin seeds, legumes).");
  }

  return deficiencies.slice(0, 4);
}

export function analyzeCart(items: CartItem[], profile: HealthProfile): AnalysisResult {
  const enrichedItems = items.map(inferNutrition);
  const summary = calcNutritionSummary(enrichedItems);
  const score = calcScore(enrichedItems, summary, profile);
  const scoreLabel = getScoreLabel(score);
  const warnings = generateWarnings(enrichedItems, summary, profile);
  const positives = generatePositives(enrichedItems, summary, profile);
  const deficiencies = generateDeficiencies(enrichedItems, summary, profile);
  const recommendations = generateRecommendations(enrichedItems, profile);

  return { score, scoreLabel, nutritionSummary: summary, warnings, positives, deficiencies, recommendations };
}
