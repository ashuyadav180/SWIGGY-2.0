import type {
  ApprovalStatus,
  MenuItem,
  MenuItemNutritionSummary,
  Recipe,
  RecipeChangeEntry,
  RecipeIngredientInput,
} from '@nutrilens/shared';
import {
  calculateProteinPer100Rupees,
  calculateRecipeNutrition,
  validateDietaryClassification,
} from '../nutrition/calculator.js';
import type {
  IIngredientRepository,
  IMealRepository,
  IRecipeRepository,
} from '../repositories/interfaces.js';
import { NotFoundError, ValidationError } from '../utils/errors.js';

export interface CreateOrUpdateRecipeInput {
  menuItemId: string;
  ingredients: RecipeIngredientInput[];
  servings: number;
}

function ingredientsEqual(a: RecipeIngredientInput[], b: RecipeIngredientInput[]): boolean {
  if (a.length !== b.length) return false;
  return a.every((item, i) => {
    const other = b[i];
    return (
      item.ingredientId === other.ingredientId &&
      item.quantity === other.quantity &&
      item.unit === other.unit &&
      (item.gramsPerPiece ?? null) === (other.gramsPerPiece ?? null)
    );
  });
}

export class RecipeService {
  constructor(
    private readonly recipeRepo: IRecipeRepository,
    private readonly mealRepo: IMealRepository,
    private readonly ingredientRepo: IIngredientRepository
  ) {}

  public async getRecipe(id: string): Promise<Recipe> {
    const recipe = await this.recipeRepo.findById(id);
    if (!recipe) {
      throw new NotFoundError(`Recipe "${id}" not found.`);
    }
    return recipe;
  }

  public async getRecipeByMealId(menuItemId: string): Promise<Recipe | undefined> {
    return this.recipeRepo.findByMenuItemId(menuItemId);
  }

  public async createRecipe(input: CreateOrUpdateRecipeInput): Promise<Recipe> {
    const meal = await this.mealRepo.findById(input.menuItemId);
    if (!meal) {
      throw new NotFoundError(`Dish "${input.menuItemId}" not found.`);
    }

    const existing = await this.recipeRepo.findByMenuItemId(input.menuItemId);
    if (existing) {
      return this.updateRecipe(existing.id, {
        ingredients: input.ingredients,
        servings: input.servings,
      });
    }

    const dietCheck = validateDietaryClassification(
      meal.dietaryType,
      input.ingredients,
      this.ingredientRepo.getMap()
    );
    if (!dietCheck.valid) {
      throw new ValidationError(dietCheck.reason || 'Dietary classification mismatch.');
    }

    const now = new Date().toISOString();
    const calculated = calculateRecipeNutrition(
      input.ingredients,
      input.servings,
      this.ingredientRepo.getMap()
    );

    const status: ApprovalStatus = 'CALCULATED';
    const recipe: Recipe = {
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      menuItemId: meal.id,
      ingredients: input.ingredients,
      servings: input.servings,
      calculatedNutrition: calculated,
      calculationVersion: calculated.calculationVersion,
      approvalStatus: status,
      approvalConfirmedByOwner: false,
      approvedAt: null,
      publishedAt: null,
      changeHistory: [
        {
          timestamp: now,
          action: 'CREATED',
          summary: `Recipe created with ${input.ingredients.length} ingredient(s) and ${input.servings} serving(s).`,
          newStatus: status,
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    await this.recipeRepo.create(recipe);
    await this.syncMealWithRecipe(meal, recipe);
    return recipe;
  }

  public async updateRecipe(
    recipeId: string,
    patch: { ingredients: RecipeIngredientInput[]; servings: number }
  ): Promise<Recipe> {
    const recipe = await this.getRecipe(recipeId);
    const meal = await this.mealRepo.findById(recipe.menuItemId);
    if (!meal) {
      throw new NotFoundError(`Associated dish "${recipe.menuItemId}" not found.`);
    }

    const dietCheck = validateDietaryClassification(
      meal.dietaryType,
      patch.ingredients,
      this.ingredientRepo.getMap()
    );
    if (!dietCheck.valid) {
      throw new ValidationError(dietCheck.reason || 'Dietary classification mismatch.');
    }

    const nutritionAffected =
      recipe.servings !== patch.servings ||
      !ingredientsEqual(recipe.ingredients, patch.ingredients);

    const calculated = calculateRecipeNutrition(
      patch.ingredients,
      patch.servings,
      this.ingredientRepo.getMap()
    );

    const now = new Date().toISOString();
    const wasApprovedOrPublished =
      recipe.approvalStatus === 'APPROVED' ||
      recipe.approvalStatus === 'PUBLISHED' ||
      recipe.approvalStatus === 'PENDING_REVIEW';

    const history = [...recipe.changeHistory];
    let nextStatus: ApprovalStatus = recipe.approvalStatus;
    let approvedAt = recipe.approvedAt;
    let publishedAt = recipe.publishedAt;
    let approvalConfirmedByOwner = recipe.approvalConfirmedByOwner;

    if (nutritionAffected) {
      nextStatus = 'CALCULATED';
      approvedAt = null;
      publishedAt = null;
      approvalConfirmedByOwner = false;

      if (wasApprovedOrPublished) {
        history.push({
          timestamp: now,
          action: 'APPROVAL_INVALIDATED',
          summary:
            'Ingredients or serving count changed after review/approval. Previous approval invalidated; re-approval required.',
          previousStatus: recipe.approvalStatus,
          newStatus: nextStatus,
        });
      } else {
        history.push({
          timestamp: now,
          action: 'UPDATED',
          summary: `Recipe updated (${patch.ingredients.length} ingredient(s), ${patch.servings} serving(s)).`,
          previousStatus: recipe.approvalStatus,
          newStatus: nextStatus,
        });
      }
    }

    const updated = await this.recipeRepo.update(recipeId, {
      ingredients: patch.ingredients,
      servings: patch.servings,
      calculatedNutrition: calculated,
      calculationVersion: calculated.calculationVersion,
      approvalStatus: nextStatus,
      approvalConfirmedByOwner,
      approvedAt,
      publishedAt,
      changeHistory: history,
    });

    await this.syncMealWithRecipe(meal, updated);
    return updated;
  }

  public async calculateRecipe(recipeId: string): Promise<Recipe> {
    const recipe = await this.getRecipe(recipeId);
    const meal = await this.mealRepo.findById(recipe.menuItemId);
    if (!meal) {
      throw new NotFoundError(`Associated dish "${recipe.menuItemId}" not found.`);
    }

    const calculated = calculateRecipeNutrition(
      recipe.ingredients,
      recipe.servings,
      this.ingredientRepo.getMap()
    );

    const now = new Date().toISOString();
    const nextStatus: ApprovalStatus =
      recipe.approvalStatus === 'DRAFT' ? 'CALCULATED' : recipe.approvalStatus;

    const entry: RecipeChangeEntry = {
      timestamp: now,
      action: 'CALCULATED',
      summary: `Nutrition calculated (${calculated.dataCoveragePercent}% ingredient coverage).`,
      previousStatus: recipe.approvalStatus,
      newStatus: nextStatus,
    };

    const updated = await this.recipeRepo.update(recipeId, {
      calculatedNutrition: calculated,
      calculationVersion: calculated.calculationVersion,
      approvalStatus: nextStatus,
      changeHistory: [...recipe.changeHistory, entry],
    });

    await this.syncMealWithRecipe(meal, updated);
    return updated;
  }

  public async submitForReview(recipeId: string): Promise<Recipe> {
    const recipe = await this.getRecipe(recipeId);
    const meal = await this.mealRepo.findById(recipe.menuItemId);
    if (!meal) {
      throw new NotFoundError(`Associated dish "${recipe.menuItemId}" not found.`);
    }

    const calculated = calculateRecipeNutrition(
      recipe.ingredients,
      recipe.servings,
      this.ingredientRepo.getMap()
    );

    const now = new Date().toISOString();
    const updated = await this.recipeRepo.update(recipeId, {
      calculatedNutrition: calculated,
      approvalStatus: 'PENDING_REVIEW',
      approvalConfirmedByOwner: false,
      approvedAt: null,
      publishedAt: null,
      changeHistory: [
        ...recipe.changeHistory,
        {
          timestamp: now,
          action: 'SUBMITTED_FOR_REVIEW',
          summary: 'Submitted recipe nutrition profile for owner review.',
          previousStatus: recipe.approvalStatus,
          newStatus: 'PENDING_REVIEW',
        },
      ],
    });

    await this.syncMealWithRecipe(meal, updated);
    return updated;
  }

  public async approveRecipe(
    recipeId: string,
    ownerConfirmed: boolean
  ): Promise<Recipe> {
    if (!ownerConfirmed) {
      throw new ValidationError(
        'Owner must explicitly confirm that the recipe and serving size are accurate before approving.'
      );
    }

    const recipe = await this.getRecipe(recipeId);
    const meal = await this.mealRepo.findById(recipe.menuItemId);
    if (!meal) {
      throw new NotFoundError(`Associated dish "${recipe.menuItemId}" not found.`);
    }

    if (meal.price <= 0) {
      throw new ValidationError('Dish price must be greater than zero before approving.');
    }

    const calculated = calculateRecipeNutrition(
      recipe.ingredients,
      recipe.servings,
      this.ingredientRepo.getMap()
    );

    if (!calculated.isComplete) {
      throw new ValidationError(
        'Some ingredients are missing nutrition data or valid unit conversions. Complete the recipe before approving.',
        {
          missingIngredients: calculated.missingIngredients,
          warnings: calculated.warnings,
        }
      );
    }

    const now = new Date().toISOString();
    const updated = await this.recipeRepo.update(recipeId, {
      calculatedNutrition: calculated,
      approvalStatus: 'APPROVED',
      approvalConfirmedByOwner: true,
      approvedAt: now,
      changeHistory: [
        ...recipe.changeHistory,
        {
          timestamp: now,
          action: 'APPROVED',
          summary: 'Owner reviewed and approved estimated nutrition profile.',
          previousStatus: recipe.approvalStatus,
          newStatus: 'APPROVED',
        },
      ],
    });

    await this.syncMealWithRecipe(meal, updated);
    return updated;
  }

  public async publishRecipe(recipeId: string): Promise<Recipe> {
    const recipe = await this.getRecipe(recipeId);
    const meal = await this.mealRepo.findById(recipe.menuItemId);
    if (!meal) {
      throw new NotFoundError(`Associated dish "${recipe.menuItemId}" not found.`);
    }

    if (recipe.approvalStatus !== 'APPROVED' && recipe.approvalStatus !== 'PUBLISHED') {
      throw new ValidationError(
        'Only an owner-approved recipe can be published to students with nutrition information.'
      );
    }

    if (!recipe.calculatedNutrition || !recipe.calculatedNutrition.isComplete) {
      throw new ValidationError('Cannot publish incomplete nutrition data.');
    }

    const now = new Date().toISOString();
    const updated = await this.recipeRepo.update(recipeId, {
      approvalStatus: 'PUBLISHED',
      publishedAt: now,
      changeHistory: [
        ...recipe.changeHistory,
        {
          timestamp: now,
          action: 'PUBLISHED',
          summary: 'Dish and approved nutrition profile published to student discovery.',
          previousStatus: recipe.approvalStatus,
          newStatus: 'PUBLISHED',
        },
      ],
    });

    await this.syncMealWithRecipe(meal, updated);
    return updated;
  }

  public async unpublishRecipe(recipeId: string): Promise<Recipe> {
    const recipe = await this.getRecipe(recipeId);
    const meal = await this.mealRepo.findById(recipe.menuItemId);
    if (!meal) {
      throw new NotFoundError(`Associated dish "${recipe.menuItemId}" not found.`);
    }

    const now = new Date().toISOString();
    const nextStatus: ApprovalStatus =
      recipe.approvalConfirmedByOwner && recipe.approvedAt ? 'APPROVED' : 'DRAFT';

    const updated = await this.recipeRepo.update(recipeId, {
      approvalStatus: nextStatus,
      publishedAt: null,
      changeHistory: [
        ...recipe.changeHistory,
        {
          timestamp: now,
          action: 'UNPUBLISHED',
          summary: 'Dish unpublished from student discovery.',
          previousStatus: recipe.approvalStatus,
          newStatus: nextStatus,
        },
      ],
    });

    await this.syncMealWithRecipe(meal, updated, 'unpublished');
    return updated;
  }

  public async invalidateMealApproval(mealId: string, reason: string): Promise<void> {
    const meal = await this.mealRepo.findById(mealId);
    if (!meal) return;
    if (!meal.recipeId) return;

    const recipe = await this.recipeRepo.findById(meal.recipeId);
    if (!recipe) return;

    if (
      recipe.approvalStatus === 'APPROVED' ||
      recipe.approvalStatus === 'PUBLISHED' ||
      recipe.approvalStatus === 'PENDING_REVIEW'
    ) {
      const now = new Date().toISOString();
      const updated = await this.recipeRepo.update(recipe.id, {
        approvalStatus: 'CALCULATED',
        approvalConfirmedByOwner: false,
        approvedAt: null,
        publishedAt: null,
        changeHistory: [
          ...recipe.changeHistory,
          {
            timestamp: now,
            action: 'APPROVAL_INVALIDATED',
            summary: reason,
            previousStatus: recipe.approvalStatus,
            newStatus: 'CALCULATED',
          },
        ],
      });
      await this.syncMealWithRecipe(meal, updated);
    } else {
      await this.syncMealWithRecipe(meal, recipe);
    }
  }

  public async syncMealWithRecipe(
    meal: MenuItem,
    recipe: Recipe,
    forcedPublicationStatus?: MenuItem['publicationStatus']
  ): Promise<MenuItem> {
    const isApproved =
      recipe.approvalStatus === 'APPROVED' || recipe.approvalStatus === 'PUBLISHED';

    let nutritionSummary: MenuItemNutritionSummary | null = null;

    if (isApproved && recipe.calculatedNutrition && recipe.calculatedNutrition.isComplete) {
      nutritionSummary = {
        perServing: recipe.calculatedNutrition.perServingNutrition,
        proteinPer100Rupees: calculateProteinPer100Rupees(
          recipe.calculatedNutrition.perServingNutrition.protein,
          meal.price,
          true
        ),
        isApproved: true,
        isComplete: true,
        dataCoveragePercent: recipe.calculatedNutrition.dataCoveragePercent,
        estimationLabel: "Estimated from the restaurant's recipe",
        dataSourceLabel: meal.isSampleData
          ? 'Sample Prototype Food Composition Data'
          : 'Owner Recipe & Food Composition Data',
        approvedAt: recipe.approvedAt,
      };
    }

    const publicationStatus: MenuItem['publicationStatus'] =
      forcedPublicationStatus ??
      (recipe.approvalStatus === 'PUBLISHED' ? 'published' : 'draft');

    return this.mealRepo.update(meal.id, {
      recipeId: recipe.id,
      approvalStatus: recipe.approvalStatus,
      publicationStatus,
      nutrition: nutritionSummary,
    });
  }
}
