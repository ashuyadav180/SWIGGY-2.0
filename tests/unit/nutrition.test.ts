import { describe, expect, it } from 'vitest';
import { JsonIngredientRepository } from '../../server/src/repositories/ingredientRepository.js';
import {
  calculateProteinPer100Rupees,
  calculateRecipeNutrition,
  convertToGrams,
  roundNutrients,
  validateDietaryClassification,
} from '../../server/src/nutrition/calculator.js';
import { parseNaturalLanguageRecipe } from '../../server/src/nutrition/recipeParser.js';

const ingredientRepo = new JsonIngredientRepository();
const ingredientMap = ingredientRepo.getMap();

describe('Nutrition Calculation Engine', () => {
  it('calculates nutrition for a single ingredient accurately', () => {
    const result = calculateRecipeNutrition(
      [{ ingredientId: 'ing-paneer', quantity: 100, unit: 'g' }],
      1,
      ingredientMap
    );

    expect(result.isComplete).toBe(true);
    expect(result.dataCoveragePercent).toBe(100);
    expect(result.perServingNutrition.calories).toBeCloseTo(265, 2);
    expect(result.perServingNutrition.protein).toBeCloseTo(18.3, 2);
    expect(result.perServingNutrition.carbs).toBeCloseTo(1.2, 2);
    expect(result.perServingNutrition.fat).toBeCloseTo(20.8, 2);
    expect(result.perServingNutrition.fibre).toBeCloseTo(0, 2);
  });

  it('calculates nutrition for multiple ingredients and multiple servings', () => {
    const result = calculateRecipeNutrition(
      [
        { ingredientId: 'ing-paneer', quantity: 200, unit: 'g' },
        { ingredientId: 'ing-cooked-rice', quantity: 300, unit: 'g' },
      ],
      2,
      ingredientMap
    );

    // Paneer 200g: 530 kcal, 36.6g P; Cooked rice 300g: 390 kcal, 8.1g P -> total 920 kcal, 44.7g P -> per serving 460 kcal, 22.35g P
    expect(result.totalNutrition.calories).toBeCloseTo(920, 2);
    expect(result.totalNutrition.protein).toBeCloseTo(44.7, 2);
    expect(result.perServingNutrition.calories).toBeCloseTo(460, 2);
    expect(result.perServingNutrition.protein).toBeCloseTo(22.35, 3);
    expect(roundNutrients(result.perServingNutrition, 1).protein).toBe(22.4);
  });

  it('supports decimal weights, kg, ml (when density defined), and pieces (when gramsPerPiece supplied)', () => {
    const result = calculateRecipeNutrition(
      [
        { ingredientId: 'ing-oil', quantity: 0.01, unit: 'kg' }, // 10g
        { ingredientId: 'ing-milk', quantity: 100, unit: 'ml' }, // 103g
        { ingredientId: 'ing-boiled-egg', quantity: 1.5, unit: 'pieces', gramsPerPiece: 50 }, // 75g
      ],
      1,
      ingredientMap
    );

    expect(result.isComplete).toBe(true);
    expect(result.ingredientBreakdown[0].gramsEquivalent).toBeCloseTo(10, 4);
    expect(result.ingredientBreakdown[1].gramsEquivalent).toBeCloseTo(103, 4);
    expect(result.ingredientBreakdown[2].gramsEquivalent).toBeCloseTo(75, 4);
  });

  it('rejects pieces unit when gramsPerPiece is not supplied (never silently converts)', () => {
    const conv = convertToGrams(
      { ingredientId: 'ing-boiled-egg', quantity: 2, unit: 'pieces' },
      ingredientRepo.getById('ing-boiled-egg')
    );
    expect(conv.grams).toBeNull();
    expect(conv.error).toContain('explicit gram weight per piece');

    const result = calculateRecipeNutrition(
      [{ ingredientId: 'ing-boiled-egg', quantity: 2, unit: 'pieces' }],
      1,
      ingredientMap
    );
    expect(result.isComplete).toBe(false);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('rejects ml unit when ingredient has no defined density', () => {
    const result = calculateRecipeNutrition(
      [{ ingredientId: 'ing-paneer', quantity: 100, unit: 'ml' }],
      1,
      ingredientMap
    );
    expect(result.isComplete).toBe(false);
    expect(result.warnings[0]).toContain('density');
  });

  it('distinguishes cooked versus uncooked rice nutrition', () => {
    const cooked = calculateRecipeNutrition(
      [{ ingredientId: 'ing-cooked-rice', quantity: 100, unit: 'g' }],
      1,
      ingredientMap
    );
    const uncooked = calculateRecipeNutrition(
      [{ ingredientId: 'ing-uncooked-rice', quantity: 100, unit: 'g' }],
      1,
      ingredientMap
    );

    expect(uncooked.perServingNutrition.calories).toBeGreaterThan(
      cooked.perServingNutrition.calories * 2
    );
  });

  it('flags missing ingredient and missing nutrition data cleanly without inventing values', () => {
    const result = calculateRecipeNutrition(
      [
        { ingredientId: 'ing-paneer', quantity: 100, unit: 'g' },
        { ingredientId: 'ing-unverified-spice', quantity: 10, unit: 'g' },
        { ingredientId: 'non-existent-ing', quantity: 50, unit: 'g' },
      ],
      1,
      ingredientMap
    );

    expect(result.isComplete).toBe(false);
    expect(result.dataCoveragePercent).toBeCloseTo(33.3, 1);
    expect(result.missingIngredients.length).toBe(2);
    expect(result.warnings.length).toBeGreaterThanOrEqual(2);
  });

  it('prevents division by zero and rejects invalid quantities or units', () => {
    expect(() =>
      calculateRecipeNutrition(
        [{ ingredientId: 'ing-paneer', quantity: 100, unit: 'g' }],
        0,
        ingredientMap
      )
    ).toThrow(/greater than zero/);

    expect(() =>
      calculateRecipeNutrition(
        [{ ingredientId: 'ing-paneer', quantity: 0, unit: 'g' }],
        1,
        ingredientMap
      )
    ).toThrow(/positive quantity/);

    expect(() =>
      calculateRecipeNutrition(
        [{ ingredientId: 'ing-paneer', quantity: 100, unit: 'cups' as 'g' }],
        1,
        ingredientMap
      )
    ).toThrow(/Unsupported unit/);
  });

  it('handles very large quantities cleanly', () => {
    const result = calculateRecipeNutrition(
      [{ ingredientId: 'ing-cooked-rice', quantity: 50, unit: 'kg' }],
      100,
      ingredientMap
    );
    expect(result.isComplete).toBe(true);
    expect(result.perServingNutrition.calories).toBeCloseTo(650, 2);
  });

  it('enforces vegan dietary validation against dairy/egg ingredients', () => {
    const badVegan = validateDietaryClassification(
      'Vegan',
      [{ ingredientId: 'ing-paneer', quantity: 100, unit: 'g' }],
      ingredientMap
    );
    expect(badVegan.valid).toBe(false);

    const goodVegan = validateDietaryClassification(
      'Vegan',
      [{ ingredientId: 'ing-moong-sprouts', quantity: 100, unit: 'g' }],
      ingredientMap
    );
    expect(goodVegan.valid).toBe(true);
  });
});

describe('Protein per ₹100 Calculation', () => {
  it('computes protein per ₹100 accurately for approved dishes', () => {
    expect(calculateProteinPer100Rupees(20, 100, true)).toBe(20);
    expect(calculateProteinPer100Rupees(15, 50, true)).toBe(30);
    expect(calculateProteinPer100Rupees(12, 240, true)).toBe(5);
  });

  it('returns null for zero price, missing protein, or unapproved nutrition', () => {
    expect(calculateProteinPer100Rupees(20, 0, true)).toBeNull();
    expect(calculateProteinPer100Rupees(20, -10, true)).toBeNull();
    expect(calculateProteinPer100Rupees(null, 100, true)).toBeNull();
    expect(calculateProteinPer100Rupees(20, 100, false)).toBeNull();
  });
});

describe('Natural-Language Recipe Parser', () => {
  it('parses unambiguous ingredients and flags ambiguous cooked/raw ingredients', () => {
    const parsed = parseNaturalLanguageRecipe(
      '250 g paneer, 150 g cooked rice, 30 g onion, 5 g oil, 100 g rice, salt',
      ingredientRepo.getAll()
    );

    expect(parsed[0].status).toBe('matched');
    expect(parsed[0].matchedIngredient?.id).toBe('ing-paneer');
    expect(parsed[1].status).toBe('matched');
    expect(parsed[1].matchedIngredient?.id).toBe('ing-cooked-rice');
    expect(parsed[2].status).toBe('matched');
    expect(parsed[3].status).toBe('matched');
    // "100 g rice" matches cooked & uncooked -> must ask owner!
    expect(parsed[4].status).toBe('ambiguous');
    expect(parsed[4].ambiguousMatches.length).toBeGreaterThan(1);
    // "salt" has no quantity -> must not guess!
    expect(parsed[5].status).toBe('missing_quantity');
  });
});
