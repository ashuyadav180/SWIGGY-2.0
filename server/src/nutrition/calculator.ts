import type {
  CalculatedNutrition,
  DietaryType,
  Ingredient,
  IngredientNutritionContribution,
  Nutrients,
  QuantityUnit,
  RecipeIngredientInput,
} from '@nutrilens/shared';
import { ValidationError } from '../utils/errors.js';

export const CALCULATION_VERSION = '1.0.0';

const SUPPORTED_UNITS: ReadonlySet<QuantityUnit> = new Set(['g', 'kg', 'ml', 'pieces']);

export function emptyNutrients(): Nutrients {
  return {
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    fibre: 0,
  };
}

export function roundValue(value: number, decimals = 1): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function roundNutrients(nutrients: Nutrients, decimals = 1): Nutrients {
  return {
    calories: roundValue(nutrients.calories, decimals),
    protein: roundValue(nutrients.protein, decimals),
    carbs: roundValue(nutrients.carbs, decimals),
    fat: roundValue(nutrients.fat, decimals),
    fibre: roundValue(nutrients.fibre, decimals),
  };
}

export function addNutrients(a: Nutrients, b: Nutrients): Nutrients {
  return {
    calories: a.calories + b.calories,
    protein: a.protein + b.protein,
    carbs: a.carbs + b.carbs,
    fat: a.fat + b.fat,
    fibre: a.fibre + b.fibre,
  };
}

export interface GramConversionResult {
  grams: number | null;
  error?: string;
}

export function convertToGrams(
  input: RecipeIngredientInput,
  ingredient?: Ingredient
): GramConversionResult {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    return {
      grams: null,
      error: `Quantity for "${input.ingredientName || input.ingredientId}" must be greater than zero.`,
    };
  }

  if (!SUPPORTED_UNITS.has(input.unit)) {
    return {
      grams: null,
      error: `Unsupported unit "${String(input.unit)}" for "${input.ingredientName || input.ingredientId}". Supported units: g, kg, ml, pieces.`,
    };
  }

  switch (input.unit) {
    case 'g':
      return { grams: input.quantity };
    case 'kg':
      return { grams: input.quantity * 1000 };
    case 'ml': {
      const density = ingredient?.densityGPerMl;
      if (density === undefined || !Number.isFinite(density) || density <= 0) {
        return {
          grams: null,
          error: `No millilitre-to-gram density conversion is defined for "${ingredient?.name || input.ingredientName || input.ingredientId}". Enter weight in grams (g) instead.`,
        };
      }
      return { grams: input.quantity * density };
    }
    case 'pieces': {
      if (
        input.gramsPerPiece === undefined ||
        !Number.isFinite(input.gramsPerPiece) ||
        input.gramsPerPiece <= 0
      ) {
        return {
          grams: null,
          error: `Pieces unit for "${ingredient?.name || input.ingredientName || input.ingredientId}" requires an explicit gram weight per piece.`,
        };
      }
      return { grams: input.quantity * input.gramsPerPiece };
    }
  }
}

export function calculateRecipeNutrition(
  ingredients: RecipeIngredientInput[],
  servings: number,
  ingredientMap: Map<string, Ingredient>
): CalculatedNutrition {
  if (!Number.isFinite(servings) || servings <= 0) {
    throw new ValidationError('Number of servings must be greater than zero.');
  }
  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    throw new ValidationError('At least one ingredient is required to calculate nutrition.');
  }

  for (const item of ingredients) {
    if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
      throw new ValidationError(
        `Ingredient "${item.ingredientName || item.ingredientId}" must have a positive quantity.`
      );
    }
    if (!SUPPORTED_UNITS.has(item.unit)) {
      throw new ValidationError(
        `Unsupported unit "${String(item.unit)}" for ingredient "${item.ingredientName || item.ingredientId}".`
      );
    }
  }

  const breakdown: IngredientNutritionContribution[] = [];
  const missingIngredients: string[] = [];
  const warnings: string[] = [];
  const sourceMap = new Map<
    string,
    { sourceName: string; sourceReference: string; dataStatus: Ingredient['dataStatus'] }
  >();

  let total = emptyNutrients();
  let coveredCount = 0;

  for (const item of ingredients) {
    const ingredient = ingredientMap.get(item.ingredientId);

    if (!ingredient) {
      const label = item.ingredientName || item.ingredientId;
      missingIngredients.push(label);
      warnings.push(`Ingredient "${label}" was not found in the supported food-composition dataset.`);
      breakdown.push({
        ingredientId: item.ingredientId,
        ingredientName: label,
        foodState: 'unknown',
        quantity: item.quantity,
        unit: item.unit,
        gramsEquivalent: null,
        nutrients: null,
        dataStatus: 'unsupported',
        sourceName: 'Unknown',
        sourceReference: 'Not in dataset',
        warning: 'Unsupported ingredient: missing from dataset.',
      });
      continue;
    }

    const conversion = convertToGrams(item, ingredient);
    if (conversion.grams === null) {
      missingIngredients.push(ingredient.name);
      if (conversion.error) warnings.push(conversion.error);
      breakdown.push({
        ingredientId: ingredient.id,
        ingredientName: ingredient.name,
        foodState: ingredient.foodState,
        quantity: item.quantity,
        unit: item.unit,
        gramsEquivalent: null,
        nutrients: null,
        dataStatus: ingredient.dataStatus,
        sourceName: ingredient.sourceName,
        sourceReference: ingredient.sourceReference,
        warning: conversion.error,
      });
      continue;
    }

    if (!ingredient.nutrientsPer100g || ingredient.dataStatus === 'missing_data') {
      missingIngredients.push(ingredient.name);
      const msg = `Nutrition values are missing for "${ingredient.name}".`;
      warnings.push(msg);
      breakdown.push({
        ingredientId: ingredient.id,
        ingredientName: ingredient.name,
        foodState: ingredient.foodState,
        quantity: item.quantity,
        unit: item.unit,
        gramsEquivalent: conversion.grams,
        nutrients: null,
        dataStatus: 'missing_data',
        sourceName: ingredient.sourceName,
        sourceReference: ingredient.sourceReference,
        warning: msg,
      });
      continue;
    }

    const factor = conversion.grams / 100;
    const contribution: Nutrients = {
      calories: ingredient.nutrientsPer100g.calories * factor,
      protein: ingredient.nutrientsPer100g.protein * factor,
      carbs: ingredient.nutrientsPer100g.carbs * factor,
      fat: ingredient.nutrientsPer100g.fat * factor,
      fibre: ingredient.nutrientsPer100g.fibre * factor,
    };

    total = addNutrients(total, contribution);
    coveredCount += 1;

    if (!ingredient.sourceName || !ingredient.sourceReference) {
      warnings.push(`Source reference is incomplete for "${ingredient.name}".`);
    } else {
      const key = `${ingredient.sourceName}::${ingredient.sourceReference}::${ingredient.dataStatus}`;
      sourceMap.set(key, {
        sourceName: ingredient.sourceName,
        sourceReference: ingredient.sourceReference,
        dataStatus: ingredient.dataStatus,
      });
    }

    breakdown.push({
      ingredientId: ingredient.id,
      ingredientName: ingredient.name,
      foodState: ingredient.foodState,
      quantity: item.quantity,
      unit: item.unit,
      gramsEquivalent: conversion.grams,
      nutrients: contribution,
      dataStatus: ingredient.dataStatus,
      sourceName: ingredient.sourceName,
      sourceReference: ingredient.sourceReference,
    });
  }

  const perServing: Nutrients = {
    calories: total.calories / servings,
    protein: total.protein / servings,
    carbs: total.carbs / servings,
    fat: total.fat / servings,
    fibre: total.fibre / servings,
  };

  const dataCoveragePercent = roundValue((coveredCount / ingredients.length) * 100, 1);
  const isComplete = coveredCount === ingredients.length && missingIngredients.length === 0;

  return {
    totalNutrition: total,
    perServingNutrition: perServing,
    ingredientBreakdown: breakdown,
    dataCoveragePercent,
    isComplete,
    missingIngredients,
    warnings,
    sourcesUsed: Array.from(sourceMap.values()),
    calculatedAt: new Date().toISOString(),
    calculationVersion: CALCULATION_VERSION,
  };
}

export function calculateProteinPer100Rupees(
  proteinPerServing: number | null | undefined,
  priceInr: number,
  isApproved: boolean
): number | null {
  if (!isApproved) return null;
  if (proteinPerServing === null || proteinPerServing === undefined) return null;
  if (!Number.isFinite(proteinPerServing) || proteinPerServing < 0) return null;
  if (!Number.isFinite(priceInr) || priceInr <= 0) return null;
  return roundValue((proteinPerServing / priceInr) * 100, 1);
}

export function validateDietaryClassification(
  dietaryType: DietaryType,
  ingredients: RecipeIngredientInput[],
  ingredientMap: Map<string, Ingredient>
): { valid: boolean; reason?: string } {
  for (const item of ingredients) {
    const ing = ingredientMap.get(item.ingredientId);
    if (!ing) continue;

    if (dietaryType === 'Vegan' && !ing.suitableForVegan) {
      return {
        valid: false,
        reason: `Dish cannot be marked Vegan because "${ing.name}" is not vegan (dairy, egg, or meat).`,
      };
    }
    if (dietaryType === 'Vegetarian' && (ing.containsMeat || ing.containsEgg)) {
      return {
        valid: false,
        reason: `Dish cannot be marked Vegetarian because "${ing.name}" contains ${ing.containsMeat ? 'meat' : 'egg'}.`,
      };
    }
    if (dietaryType === 'Egg' && ing.containsMeat) {
      return {
        valid: false,
        reason: `Dish cannot be marked Egg-only because "${ing.name}" contains meat.`,
      };
    }
  }

  return { valid: true };
}
