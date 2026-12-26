import type { Ingredient, ParsedRecipeLine, QuantityUnit } from '@nutrilens/shared';

const UNIT_ALIASES: Record<string, QuantityUnit> = {
  g: 'g',
  gm: 'g',
  gms: 'g',
  gram: 'g',
  grams: 'g',
  kg: 'kg',
  kgs: 'kg',
  kilogram: 'kg',
  kilograms: 'kg',
  ml: 'ml',
  millilitre: 'ml',
  millilitres: 'ml',
  milliliter: 'ml',
  milliliters: 'ml',
  pc: 'pieces',
  pcs: 'pieces',
  piece: 'pieces',
  pieces: 'pieces',
};

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

function findMatchingIngredients(query: string, allIngredients: Ingredient[]): Ingredient[] {
  const normQuery = normalizeText(query);
  if (!normQuery) return [];

  // Exact match on name or alternateNames
  const exactMatches = allIngredients.filter((ing) => {
    const names = [ing.name, ...ing.alternateNames].map(normalizeText);
    return names.some((n) => n === normQuery);
  });
  if (exactMatches.length === 1) {
    return exactMatches;
  }
  if (exactMatches.length > 1) {
    return exactMatches;
  }

  // Substring / word match (e.g. "rice" matches Cooked White Rice AND Uncooked White Rice -> ambiguous!)
  const partialMatches = allIngredients.filter((ing) => {
    const names = [ing.name, ...ing.alternateNames].map(normalizeText);
    return names.some((n) => n.includes(normQuery) || normQuery.includes(n));
  });

  return partialMatches;
}

export function parseNaturalLanguageRecipe(
  rawText: string,
  allIngredients: Ingredient[]
): ParsedRecipeLine[] {
  if (!rawText || !rawText.trim()) return [];

  const segments = rawText
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return segments.map((segment): ParsedRecipeLine => {
    const match = segment.match(/^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?\s+(.+)$/);

    if (!match) {
      // Check if there is a number without ingredient or ingredient without quantity
      const startsWithNumber = segment.match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
      if (!startsWithNumber) {
        const matches = findMatchingIngredients(segment, allIngredients);
        return {
          rawText: segment,
          quantity: null,
          unit: null,
          ingredientQuery: segment,
          matchedIngredient: matches.length === 1 ? matches[0] : null,
          ambiguousMatches: matches.length > 1 ? matches : [],
          status: 'missing_quantity',
          message: `Missing explicit quantity for "${segment}". NutriLens will not guess quantities or cooking oil amounts.`,
        };
      }
      return {
        rawText: segment,
        quantity: Number(startsWithNumber[1]),
        unit: null,
        ingredientQuery: startsWithNumber[2] || segment,
        matchedIngredient: null,
        ambiguousMatches: [],
        status: 'missing_unit',
        message: `Please specify both unit (g, kg, ml, pieces) and ingredient name for "${segment}".`,
      };
    }

    const quantity = Number(match[1]);
    const rawUnit = (match[2] || '').toLowerCase();
    const mappedUnit = UNIT_ALIASES[rawUnit];

    let ingredientQuery = match[3].trim();
    let unit: QuantityUnit | null = mappedUnit ?? null;

    // Handle cases like "250 paneer" where regex captured "paneer" in group 2 if group 3 was multi-word
    if (!mappedUnit && rawUnit) {
      ingredientQuery = `${rawUnit} ${ingredientQuery}`.trim();
      unit = null;
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      return {
        rawText: segment,
        quantity: null,
        unit,
        ingredientQuery,
        matchedIngredient: null,
        ambiguousMatches: [],
        status: 'missing_quantity',
        message: `Quantity must be greater than zero for "${segment}".`,
      };
    }

    if (!unit) {
      return {
        rawText: segment,
        quantity,
        unit: null,
        ingredientQuery,
        matchedIngredient: null,
        ambiguousMatches: [],
        status: 'missing_unit',
        message: `Missing or unsupported unit in "${segment}". Specify g, kg, ml, or pieces.`,
      };
    }

    const matches = findMatchingIngredients(ingredientQuery, allIngredients);

    if (matches.length === 0) {
      return {
        rawText: segment,
        quantity,
        unit,
        ingredientQuery,
        matchedIngredient: null,
        ambiguousMatches: [],
        status: 'unknown',
        message: `No matching ingredient found for "${ingredientQuery}". Select manually from the dataset.`,
      };
    }

    if (matches.length > 1) {
      return {
        rawText: segment,
        quantity,
        unit,
        ingredientQuery,
        matchedIngredient: null,
        ambiguousMatches: matches,
        status: 'ambiguous',
        message: `"${ingredientQuery}" matches multiple food states (${matches
          .map((m) => `${m.name} [${m.foodState}]`)
          .join(', ')}). Please choose the exact state.`,
      };
    }

    const matched = matches[0];
    if (unit === 'pieces') {
      return {
        rawText: segment,
        quantity,
        unit,
        ingredientQuery,
        matchedIngredient: matched,
        ambiguousMatches: [],
        status: 'matched',
        message: `Matched ${matched.name} (${matched.foodState}). Confirm gram weight per piece before calculating.`,
      };
    }

    return {
      rawText: segment,
      quantity,
      unit,
      ingredientQuery,
      matchedIngredient: matched,
      ambiguousMatches: [],
      status: 'matched',
      message: `Matched ${quantity} ${unit} of ${matched.name} (${matched.foodState}).`,
    };
  });
}
