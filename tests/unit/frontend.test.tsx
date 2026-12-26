// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MenuItem } from '@nutrilens/shared';
import { MealCard } from '../../client/src/components/meals/MealCard';
import { BoostCard } from '../../client/src/components/meals/BoostCard';
import { NutritionCard } from '../../client/src/components/nutrition/NutritionCard';
import { ProteinPer100Badge } from '../../client/src/components/nutrition/ProteinPer100Badge';

const sampleApprovedMeal: MenuItem = {
  id: 'meal-paneer-rice-bowl',
  restaurantId: 'rest-campus-kitchen',
  restaurantName: 'Campus Kitchen',
  name: 'Paneer Rice Bowl',
  description: 'Cottage cheese with steamed rice',
  price: 100,
  category: 'Lunch',
  dietaryType: 'Vegetarian',
  image: '/images/paneer-rice-bowl.svg',
  recipeId: 'rec-1',
  nutrition: {
    perServing: { calories: 645.4, protein: 28.2, carbs: 63.1, fat: 30.7, fibre: 2.0 },
    proteinPer100Rupees: 28.2,
    isApproved: true,
    isComplete: true,
    dataCoveragePercent: 100,
    estimationLabel: "Estimated from the restaurant's recipe",
    dataSourceLabel: 'Sample Prototype Food Composition Data',
    approvedAt: '2026-02-01T10:00:00.000Z',
  },
  approvalStatus: 'PUBLISHED',
  availability: true,
  publicationStatus: 'published',
  isSampleData: true,
  dataSource: 'sample',
  createdAt: '2026-02-01T10:00:00.000Z',
  updatedAt: '2026-02-01T10:00:00.000Z',
};

const unapprovedMeal: MenuItem = {
  ...sampleApprovedMeal,
  id: 'meal-unapproved',
  name: 'Pending Bowl',
  nutrition: null,
  approvalStatus: 'DRAFT',
  publicationStatus: 'draft',
};

describe('NutriLens Frontend Components', () => {
  afterEach(() => {
    cleanup();
  });
  it('renders approved meal card with Protein per ₹100 and Sample indicator', () => {
    render(
      <MemoryRouter>
        <MealCard meal={sampleApprovedMeal} />
      </MemoryRouter>
    );

    expect(screen.getByText('Paneer Rice Bowl')).toBeInTheDocument();
    expect(screen.getByText('Campus Kitchen')).toBeInTheDocument();
    expect(screen.getByText('₹100')).toBeInTheDocument();
    expect(screen.getByText(/28\.2 g \/ ₹100/i)).toBeInTheDocument();
    expect(screen.getByText('Sample')).toBeInTheDocument();
  });

  it('hides nutrition and shows "Nutrition not available" for unapproved meals', () => {
    render(
      <MemoryRouter>
        <MealCard meal={unapprovedMeal} />
      </MemoryRouter>
    );

    expect(screen.getByText('Nutrition not available')).toBeInTheDocument();
    expect(screen.queryByText(/g \/ ₹100/i)).not.toBeInTheDocument();
  });

  it('renders NutritionCard estimation label when approved and hides macros when unapproved', () => {
    const { rerender } = render(
      <NutritionCard
        nutrition={sampleApprovedMeal.nutrition!.perServing}
        isApproved={true}
      />
    );
    expect(screen.getByText("Estimated from the restaurant's recipe")).toBeInTheDocument();
    expect(screen.getAllByText('28.2 g').length).toBeGreaterThanOrEqual(1);

    rerender(<NutritionCard nutrition={null} isApproved={false} />);
    expect(
      screen.getByText(/Nutrition data is not available for this dish/i)
    ).toBeInTheDocument();
  });

  it('renders ProteinPer100Badge with N/A fallback for null values', () => {
    const { rerender } = render(<ProteinPer100Badge value={20} />);
    expect(screen.getByText(/20 g \/ ₹100/)).toBeInTheDocument();
    expect(screen.getByText(/before fees/i)).toBeInTheDocument();

    rerender(<ProteinPer100Badge value={null} />);
    expect(screen.getByText('Protein/₹100 N/A')).toBeInTheDocument();
  });

  it('toggles BoostCard selection cleanly', () => {
    const onToggle = vi.fn();
    render(
      <BoostCard
        boost={{
          id: 'boost-1',
          restaurantId: 'rest-campus-kitchen',
          name: 'Boiled Egg (1 pc)',
          description: '50g boiled egg',
          price: 15,
          ingredients: [],
          nutrition: {
            perServing: { calories: 77.5, protein: 6.3, carbs: 0.6, fat: 5.3, fibre: 0 },
            isComplete: true,
            dataCoveragePercent: 100,
            sourceLabel: 'Sample',
          },
          approvalStatus: 'APPROVED',
          availability: true,
          isSampleData: true,
          dataSource: 'sample',
          createdAt: '2026-02-01T10:00:00.000Z',
          updatedAt: '2026-02-01T10:00:00.000Z',
        }}
        selectedQuantity={0}
        onToggle={onToggle}
      />
    );

    const btn = screen.getByRole('button', { name: /Add Boost/i });
    btn.click();
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(screen.getByText('+6.3 g Protein')).toBeInTheDocument();
  });
});
