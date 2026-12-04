import "server-only";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { z } from "zod";
import { chatModel } from "./model";

export interface RecipeIngredient {
  item: string;
  search_term: string;
  quantity_note: string;
  pantry_staple: boolean;
}

export interface RecipePlan {
  dish: string;
  servings: number;
  tip: string;
  ingredients: RecipeIngredient[];
}

const IngredientSchema = z.strictObject({
  item: z.string().trim().min(1).describe("Ingredient name for the shopper"),
  search_term: z
    .string()
    .trim()
    .regex(/^\S+(?:\s+\S+){0,2}$/, "Use one to three grocery search words, with no quantity or adjectives")
    .describe("One to three words a grocery store sells, such as paneer or basmati rice; no quantity or adjectives"),
  quantity_note: z.string().trim().min(1).describe("Amount needed for the requested servings, e.g. 400 g or 2 medium"),
  pantry_staple: z.boolean().describe("True for salt, oil, water, sugar, and basic spices most kitchens have"),
});

const RecipePlanSchema = z.strictObject({
  dish: z.string().trim().min(1),
  servings: z.number().int().min(1).max(30),
  tip: z.string().trim().min(1).describe("One short, practical cooking tip"),
  ingredients: z.array(IngredientSchema).min(1).max(40),
});

const recipePrompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    "You plan home-cooked food for a grocery shopping app in India. Return a complete ingredient list for the requested dish and scale quantities to the exact requested servings. " +
      "Use familiar Indian grocery names. Include every ingredient needed, including small amounts of pantry staples; mark salt, oil, water, sugar, and basic spices as pantry_staple when most kitchens have them. " +
      "Each search_term must be one to three words that can match a grocery product name. Do not put quantities or adjectives in search_term. Put amounts only in quantity_note. " +
      "Respect the diet request. If the request is not clearly a food dish or is too unclear to plan, do not guess; explain briefly that a food dish is needed.",
  ],
  ["human", "Dish: {dish}\nServings: {servings}\nDiet: {diet}"],
]);

export async function planRecipe(dish: string, servings: number, diet: string): Promise<RecipePlan> {
  const cleanDish = dish.trim();
  if (!cleanDish) throw new Error("Please name a dish to plan.");
  if (!Number.isInteger(servings) || servings < 1 || servings > 30) {
    throw new Error("Choose between 1 and 30 servings.");
  }

  const chain = recipePrompt.pipe(
    chatModel({ effort: "low", maxTokens: 3000 }).withStructuredOutput(RecipePlanSchema, {
      method: "jsonSchema",
      name: "recipe_plan",
    }),
  );

  let plan: RecipePlan;
  try {
    plan = await chain.invoke({ dish: cleanDish, servings, diet: diet.trim() || "none" });
  } catch (error) {
    if (error instanceof Error && /not food|unclear|dish/i.test(error.message)) {
      throw new Error("Please name a food dish so I can plan its ingredients.");
    }
    throw error;
  }

  if (!plan.dish || plan.servings !== servings || plan.ingredients.length === 0) {
    throw new Error("I couldn't make a clear ingredient plan for that dish. Try naming a specific food.");
  }
  return plan;
}
