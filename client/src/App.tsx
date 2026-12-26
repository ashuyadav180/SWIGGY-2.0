import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { AppProvider } from './context/AppContext';
import { AboutPage } from './pages/AboutPage';
import { CartPage } from './pages/CartPage';
import { ErrorPageBoundary } from './pages/ErrorPage';
import { HomePage } from './pages/HomePage';
import { MealDetailsPage } from './pages/MealDetailsPage';
import { MealDiscoveryPage } from './pages/MealDiscoveryPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { NutritionReviewPage } from './pages/NutritionReviewPage';
import { OwnerDashboardPage } from './pages/OwnerDashboardPage';
import { OwnerMealsPage } from './pages/OwnerMealsPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { RecipeBuilderPage } from './pages/RecipeBuilderPage';

export function App() {
  return (
    <ErrorPageBoundary>
      <AppProvider>
        <BrowserRouter>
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
        </BrowserRouter>
      </AppProvider>
    </ErrorPageBoundary>
  );
}

export default App;
