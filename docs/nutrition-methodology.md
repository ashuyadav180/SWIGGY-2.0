# NutriLens Nutrition Calculation Methodology

## 1. Core Formula
NutriLens calculates nutrition strictly on the backend (`server/src/nutrition/calculator.ts`) using full floating-point precision internally and rounding only for display:

- **Gram Conversion**:
  - `g`: `quantity`
  - `kg`: `quantity * 1000`
  - `ml`: `quantity * ingredient.densityGPerMl` (rejected if no density is defined)
  - `pieces`: `quantity * input.gramsPerPiece` (never silently converted without an explicit gram weight per piece)
- **Ingredient Contribution**:
  $$\text{Nutrient Contribution} = \left(\frac{\text{Quantity in grams}}{100}\right) \times \text{Nutrient per 100g}$$
- **Total Recipe Nutrient**: Sum of all valid ingredient contributions.
- **Per-Serving Nutrient**:
  $$\text{Nutrient per Serving} = \frac{\text{Total Recipe Nutrient}}{\text{Number of Servings}}$$
  Zero or negative servings are rejected to prevent division by zero.

## 2. Protein per ₹100 (Before Fees)
$$\text{Protein per ₹100} = \left(\frac{\text{Protein per serving (g)}}{\text{Menu price (₹)}}\right) \times 100$$

- Computed **before** delivery charges, packaging fees, or taxes.
- Returns `null` (not displayed) if menu price ≤ 0, protein is missing, or the dish is not owner-approved.

## 3. Food-Composition Data Limitations & Labeling
- Prototype seed values in `server/src/nutrition/ingredients.json` are explicitly labeled `dataStatus: "sample"`.
- NutriLens does **not** claim sample prototype values are verified against ICMR-NIN Indian Food Composition Tables (IFCT 2017) unless independently checked.
- Any ingredient lacking composition values (`missing_data` or unknown) prevents complete calculation (`isComplete: false`) and blocks owner approval.
- Cooked vs. uncooked ingredients (e.g., `Cooked White Rice` vs. `Uncooked White Rice`) are stored separately because water absorption dramatically alters nutrient density per 100 g.

## 4. Controlled Approval Workflow
`DRAFT → CALCULATED → PENDING_REVIEW → APPROVED → PUBLISHED`

1. Only 100% complete recipes with positive price and servings can be approved.
2. Owners must explicitly check the verification confirmation before approving.
3. Editing ingredients, quantities, units, or servings automatically invalidates existing approval and hides the nutrition profile from students until re-reviewed.
4. Owner approval confirms recipe accuracy; it does **not** constitute laboratory verification.

## 5. Boost Add-Ons
- Boost items belong to the same restaurant as the selected meal.
- Only available, approved Boost items display nutrition.
- Combined meal nutrition adds per-serving meal nutrients and selected Boost nutrients linearly without double-counting.
