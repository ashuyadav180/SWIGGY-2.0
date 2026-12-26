// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { AppLayout } from '../../client/src/components/layout/AppLayout';
import { AppProvider } from '../../client/src/context/AppContext';
import { AboutPage } from '../../client/src/pages/AboutPage';
import { CartPage } from '../../client/src/pages/CartPage';
import { HomePage } from '../../client/src/pages/HomePage';
import { MealDetailsPage } from '../../client/src/pages/MealDetailsPage';
import { MealDiscoveryPage } from '../../client/src/pages/MealDiscoveryPage';
import { NotFoundPage } from '../../client/src/pages/NotFoundPage';
import { NutritionReviewPage } from '../../client/src/pages/NutritionReviewPage';
import { OwnerDashboardPage } from '../../client/src/pages/OwnerDashboardPage';
import { OwnerMealsPage } from '../../client/src/pages/OwnerMealsPage';
import { PrivacyPage } from '../../client/src/pages/PrivacyPage';
import { RecipeBuilderPage } from '../../client/src/pages/RecipeBuilderPage';
import { createApp } from '../../server/src/app.js';

function TestRouterApp({ initialEntries }: { initialEntries: string[] }) {
  return (
    <AppProvider>
      <MemoryRouter initialEntries={initialEntries}>
        <AppLayout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/owner" element={<OwnerDashboardPage />} />
            <Route path="/owner/meals" element={<OwnerMealsPage />} />
            <Route path="/owner/recipe/new" element={<RecipeBuilderPage />} />
            <Route path="/owner/recipe/:id" element={<RecipeBuilderPage />} />
            <Route path="/owner/review/:id" element={<NutritionReviewPage />} />
            <Route path="/meals" element={<MealDiscoveryPage />} />
            <Route path="/meal/:id" element={<MealDetailsPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AppLayout>
      </MemoryRouter>
    </AppProvider>
  );
}

describe('Full-Stack End-to-End User Journey (React UI + Real Express API + JSON Persistence)', () => {
  let tmpDir: string;
  let server: http.Server;
  let baseUrl: string;
  const originalFetch = globalThis.fetch;

  beforeAll(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'nutrilens-e2e-'));
    const { app } = await createApp({ storeDir: tmpDir, dbFileName: 'e2e-db.json' });
    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = server.address() as { port: number };
    baseUrl = `http://127.0.0.1:${addr.port}`;

    // Route relative /api/* requests in jsdom to the ephemeral real Express server
    globalThis.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      if (typeof input === 'string' && input.startsWith('/api')) {
        return originalFetch(`${baseUrl}${input}`, init);
      }
      return originalFetch(input, init);
    }) as typeof fetch;
  });

  afterEach(() => {
    cleanup();
  });

  afterAll(async () => {
    globalThis.fetch = originalFetch;
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('completes the full owner -> student -> boost -> cart -> refresh persistence journey', async () => {
    // 1. Open Landing Page
    const { unmount: unmountHome } = render(<TestRouterApp initialEntries={['/']} />);
    expect(
      await screen.findByText(/Know what's in your meal, and what you get for your money/i)
    ).toBeInTheDocument();
    expect((await screen.findAllByText('Paneer Rice Bowl')).length).toBeGreaterThanOrEqual(1);
    unmountHome();

    // 2. Enter Owner Dashboard
    const { unmount: unmountOwner } = render(<TestRouterApp initialEntries={['/owner']} />);
    expect(
      await screen.findByRole('heading', { name: 'Owner Dashboard' })
    ).toBeInTheDocument();
    expect(await screen.findByText('Total Dishes')).toBeInTheDocument();
    unmountOwner();

    // 3-6. Create a dish + parse natural language ingredients + calculate + review + approve + publish
    const { unmount: unmountBuilder } = render(
      <TestRouterApp initialEntries={['/owner/recipe/new']} />
    );

    const dishNameInput = await screen.findByLabelText(/Dish Name/i);
    fireEvent.change(dishNameInput, { target: { value: 'E2E Paneer Sprouts Bowl' } });
    fireEvent.change(screen.getByLabelText(/Menu Price/i), { target: { value: '90' } });
    fireEvent.change(screen.getByLabelText(/Servings/i), { target: { value: '1' } });

    const nlInput = screen.getByLabelText(/Natural-language recipe input/i);
    fireEvent.change(nlInput, {
      target: { value: '100 g paneer, 100 g moong sprouts, 5 g oil' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Parse Ingredients/i }));

    const confirmBtn = await screen.findByRole('button', {
      name: /Confirm & Replace Ingredient Rows/i,
    });
    fireEvent.click(confirmBtn);

    fireEvent.click(
      screen.getByRole('button', { name: /Save & Calculate Nutrition/i })
    );

    // Navigates automatically to /owner/review/:id
    expect(
      await screen.findByText(/Review & Approve Nutrition/i, {}, { timeout: 5000 })
    ).toBeInTheDocument();
    expect(
      (await screen.findAllByText('E2E Paneer Sprouts Bowl')).length
    ).toBeGreaterThanOrEqual(1);

    const confirmCheckbox = screen.getByRole('checkbox');
    fireEvent.click(confirmCheckbox);

    const approveBtn = screen.getByRole('button', { name: /Approve Nutrition Profile/i });
    fireEvent.click(approveBtn);

    await waitFor(() => {
      expect(screen.getByText('Owner Approved')).toBeInTheDocument();
    });

    const publishBtn = screen.getByRole('button', { name: /Publish to Students/i });
    fireEvent.click(publishBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Already Published/i })).toBeDisabled();
    });
    unmountBuilder();

    // 8-10. Student Meal Discovery: find approved dish & sort by protein per ₹100
    const { unmount: unmountMeals } = render(<TestRouterApp initialEntries={['/meals']} />);
    expect(await screen.findByText('E2E Paneer Sprouts Bowl')).toBeInTheDocument();

    const sortSelect = screen.getByLabelText(/Sort meals/i);
    expect((sortSelect as HTMLSelectElement).value).toBe('protein_per_100');

    // Navigate into meal details by finding its link
    const detailsLink = screen
      .getAllByRole('link', { name: /View Details & Boost/i })
      .find((a) => a.getAttribute('href')?.startsWith('/meal/meal-'));
    expect(detailsLink).toBeDefined();
    unmountMeals();

    // 11-13. Open dish details, add Boost, add meal to cart
    // Fetch meal ID from backend to open exact URL
    const mealsResp = await originalFetch(`${baseUrl}/api/meals?search=E2E%20Paneer%20Sprouts`);
    const mealsJson = (await mealsResp.json()) as { data: Array<{ id: string }> };
    const createdMealId = mealsJson.data[0].id;

    const { unmount: unmountDetails } = render(
      <TestRouterApp initialEntries={[`/meal/${createdMealId}`]} />
    );

    expect(
      await screen.findByRole('heading', { name: 'E2E Paneer Sprouts Bowl' })
    ).toBeInTheDocument();
    const boostBtn = (await screen.findAllByRole('button', { name: /Add Boost/i }))[0];
    fireEvent.click(boostBtn);

    const addCartBtn = await screen.findByRole('button', { name: /Add to Cart/i });
    fireEvent.click(addCartBtn);

    await waitFor(() => {
      expect(screen.getByText(/Added to cart\./i)).toBeInTheDocument();
    });
    unmountDetails();

    // 14. Open Cart, update quantity
    const { unmount: unmountCart1 } = render(<TestRouterApp initialEntries={['/cart']} />);
    expect(await screen.findByText('E2E Paneer Sprouts Bowl')).toBeInTheDocument();

    const incBtn = screen.getByRole('button', {
      name: /Increase quantity of E2E Paneer Sprouts Bowl/i,
    });
    fireEvent.click(incBtn);

    await waitFor(() => {
      // Price 90 + Boiled Egg 15 = 105 * 2 = 210
      expect(screen.getAllByText('₹210').length).toBeGreaterThanOrEqual(1);
    });
    unmountCart1();

    // 15-16. Simulate browser refresh (remount fresh AppProvider + CartPage) and verify persistence
    const { unmount: unmountCart2 } = render(<TestRouterApp initialEntries={['/cart']} />);
    expect(await screen.findByText('E2E Paneer Sprouts Bowl')).toBeInTheDocument();
    expect(screen.getAllByText('₹210').length).toBeGreaterThanOrEqual(1);
    unmountCart2();
  });
});
