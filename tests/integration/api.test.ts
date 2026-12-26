import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../server/src/app.js';

describe('NutriLens Backend API & Workflows', () => {
  let tmpDir: string;
  let app: Awaited<ReturnType<typeof createApp>>['app'];

  beforeAll(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'nutrilens-test-'));
    const created = await createApp({ storeDir: tmpDir, dbFileName: 'test-db.json' });
    app = created.app;
  });

  afterAll(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('returns seeded sample restaurants, 6 published meals, and boost items', async () => {
    const restRes = await request(app).get('/api/restaurants').expect(200);
    expect(restRes.body.data).toHaveLength(2);

    const mealsRes = await request(app).get('/api/meals').expect(200);
    expect(mealsRes.body.data).toHaveLength(6);

    const boostRes = await request(app).get('/api/restaurants/rest-campus-kitchen/boost').expect(200);
    expect(boostRes.body.data.length).toBeGreaterThanOrEqual(3);
  });

  it('supports student search, budget filtering, dietary filtering, and protein-per-100 sorting', async () => {
    const veganRes = await request(app)
      .get('/api/meals?dietaryType=Vegan&maxPrice=80&sortBy=protein_per_100')
      .expect(200);

    expect(veganRes.body.data.length).toBeGreaterThan(0);
    for (const meal of veganRes.body.data) {
      expect(meal.dietaryType).toBe('Vegan');
      expect(meal.price).toBeLessThanOrEqual(80);
    }

    const list = veganRes.body.data;
    for (let i = 1; i < list.length; i++) {
      expect(list[i - 1].nutrition.proteinPer100Rupees).toBeGreaterThanOrEqual(
        list[i].nutrition.proteinPer100Rupees
      );
    }
  });

  it('executes full owner recipe lifecycle: create -> calculate -> approve -> publish -> edit invalidates approval', async () => {
    const mealRes = await request(app)
      .post('/api/meals')
      .send({
        restaurantId: 'rest-campus-kitchen',
        name: 'High-Protein Paneer Sprouts Bowl',
        description: 'Fresh paneer and sprouts bowl',
        price: 110,
        category: 'Lunch',
        dietaryType: 'Vegetarian',
      })
      .expect(201);

    const mealId = mealRes.body.data.id;
    expect(mealRes.body.data.nutrition).toBeNull();
    expect(mealRes.body.data.approvalStatus).toBe('DRAFT');

    // Unapproved meal should not appear in student discovery yet
    const studentMealsBefore = await request(app).get('/api/meals').expect(200);
    expect(studentMealsBefore.body.data.some((m: { id: string }) => m.id === mealId)).toBe(false);

    const recRes = await request(app)
      .post('/api/recipes')
      .send({
        menuItemId: mealId,
        servings: 1,
        ingredients: [
          { ingredientId: 'ing-paneer', quantity: 100, unit: 'g' },
          { ingredientId: 'ing-moong-sprouts', quantity: 100, unit: 'g' },
        ],
      })
      .expect(201);

    const recipeId = recRes.body.data.id;
    expect(recRes.body.data.approvalStatus).toBe('CALCULATED');

    // Cannot publish before approval
    await request(app).post(`/api/recipes/${recipeId}/publish`).expect(400);

    // Cannot approve without ownerConfirmed: true
    await request(app)
      .post(`/api/recipes/${recipeId}/approve`)
      .send({ ownerConfirmed: false })
      .expect(400);

    // Approve with explicit owner confirmation
    const approvedRes = await request(app)
      .post(`/api/recipes/${recipeId}/approve`)
      .send({ ownerConfirmed: true })
      .expect(200);
    expect(approvedRes.body.data.approvalStatus).toBe('APPROVED');

    // Publish
    const pubRes = await request(app).post(`/api/recipes/${recipeId}/publish`).expect(200);
    expect(pubRes.body.data.approvalStatus).toBe('PUBLISHED');

    // Now visible to students with approved nutrition
    const studentMealsAfter = await request(app).get('/api/meals').expect(200);
    const publishedMeal = studentMealsAfter.body.data.find((m: { id: string }) => m.id === mealId);
    expect(publishedMeal).toBeDefined();
    expect(publishedMeal.nutrition.isApproved).toBe(true);
    expect(publishedMeal.nutrition.perServing.protein).toBeCloseTo(25.8, 1);

    // Editing ingredients must invalidate approval and remove from published student listing
    const editedRes = await request(app)
      .put(`/api/recipes/${recipeId}`)
      .send({
        servings: 1,
        ingredients: [{ ingredientId: 'ing-paneer', quantity: 150, unit: 'g' }],
      })
      .expect(200);
    expect(editedRes.body.data.approvalStatus).toBe('CALCULATED');
    expect(editedRes.body.data.approvedAt).toBeNull();

    const mealAfterEdit = await request(app).get(`/api/meals/${mealId}`).expect(200);
    expect(mealAfterEdit.body.data.nutrition).toBeNull();
    expect(mealAfterEdit.body.data.publicationStatus).toBe('draft');
  });

  it('blocks approving incomplete recipes with missing ingredient nutrition', async () => {
    const mealRes = await request(app)
      .post('/api/meals')
      .send({
        restaurantId: 'rest-green-bowl',
        name: 'Mystery Spice Bowl',
        description: 'Test incomplete recipe',
        price: 75,
        category: 'Dinner',
        dietaryType: 'Vegan',
      })
      .expect(201);

    const recRes = await request(app)
      .post('/api/recipes')
      .send({
        menuItemId: mealRes.body.data.id,
        servings: 1,
        ingredients: [
          { ingredientId: 'ing-cooked-rice', quantity: 150, unit: 'g' },
          { ingredientId: 'ing-unverified-spice', quantity: 10, unit: 'g' },
        ],
      })
      .expect(201);

    expect(recRes.body.data.calculatedNutrition.isComplete).toBe(false);

    const approveErr = await request(app)
      .post(`/api/recipes/${recRes.body.data.id}/approve`)
      .send({ ownerConfirmed: true })
      .expect(400);

    expect(approveErr.body.error.message).toContain('missing nutrition data');
  });

  it('handles Boost validation, single-restaurant cart constraints, totals, and persistence', async () => {
    // Reject Boost from different restaurant (green-bowl boost on campus-kitchen meal)
    await request(app)
      .post('/api/cart/items')
      .send({
        itemId: 'meal-paneer-rice-bowl',
        quantity: 1,
        boostSelections: [{ boostId: 'boost-gb-sprouts', quantity: 1 }],
      })
      .expect(400);

    // Add valid meal + Boost from Campus Kitchen
    const addRes = await request(app)
      .post('/api/cart/items')
      .send({
        itemId: 'meal-paneer-rice-bowl',
        quantity: 1,
        boostSelections: [{ boostId: 'boost-ck-boiled-egg', quantity: 1 }],
      })
      .expect(201);

    expect(addRes.body.data.subtotal).toBe(100);
    expect(addRes.body.data.boostSubtotal).toBe(15);
    expect(addRes.body.data.total).toBe(115);
    expect(addRes.body.data.nutritionSummary.isComplete).toBe(true);

    const lineId = addRes.body.data.items[0].lineId;

    // Update quantity to 2
    const updateRes = await request(app)
      .put(`/api/cart/items/${lineId}`)
      .send({ quantity: 2 })
      .expect(200);
    expect(updateRes.body.data.total).toBe(230);

    // Conflict when adding item from different restaurant without replaceExistingCart
    const conflictRes = await request(app)
      .post('/api/cart/items')
      .send({ itemId: 'meal-sprouts-chaat', quantity: 1 })
      .expect(409);
    expect(conflictRes.body.error.details.code).toBe('RESTAURANT_CONFLICT');

    // Replace existing cart after explicit confirmation
    const replacedRes = await request(app)
      .post('/api/cart/items')
      .send({ itemId: 'meal-sprouts-chaat', quantity: 1, replaceExistingCart: true })
      .expect(201);
    expect(replacedRes.body.data.restaurantId).toBe('rest-green-bowl');
    expect(replacedRes.body.data.total).toBe(50);

    // Clear cart
    const clearRes = await request(app).delete('/api/cart').expect(200);
    expect(clearRes.body.data.items).toHaveLength(0);
    expect(clearRes.body.data.total).toBe(0);
  });

  it('reports honest Swiggy disconnected status, MCP tool catalog, and returns 401 on live calls when unauthenticated', async () => {
    const statusRes = await request(app).get('/api/swiggy/status').expect(200);
    expect(statusRes.body.data.connected).toBe(false);
    expect(statusRes.body.data.mode).toBe('mock');
    expect(statusRes.body.data.mcpUrl).toBe('https://mcp.swiggy.com/food');
    const catalog = statusRes.body.data.supportedToolsCatalog as Array<{
      name: string;
      enabled: boolean;
    }>;
    expect(catalog.some((t) => t.name === 'search_restaurants' && t.enabled)).toBe(true);
    expect(catalog.some((t) => t.name === 'get_food_cart' && t.enabled)).toBe(true);
    expect(catalog.some((t) => t.name === 'place_food_order' && !t.enabled)).toBe(true);

    await request(app).get('/api/swiggy/restaurants?q=biryani').expect(401);
  });

  it('validates malformed requests and unknown IDs properly', async () => {
    await request(app).get('/api/meals/does-not-exist').expect(404);
    await request(app)
      .post('/api/meals')
      .send({ restaurantId: 'rest-campus-kitchen', name: 'Bad', price: -10 })
      .expect(400);
  });
});
