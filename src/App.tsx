import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { MainLayout } from './components/layout/MainLayout';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { SolutionsPage } from './pages/SolutionsPage';
import { PricingPage } from './pages/PricingPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { CompanyPage } from './pages/CompanyPage';
import { AuthGatewayPage } from './pages/AuthGatewayPage';
import { DashboardArchitecturePage } from './pages/DashboardArchitecturePage';
import { AdminArchitecturePage } from './pages/AdminArchitecturePage';
import { LegalPage } from './pages/LegalPage';
import { StrategyLabPage } from './pages/StrategyLabPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <MainLayout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/products/*" element={<ProductDetailPage />} />
            <Route path="/quant-lab" element={<StrategyLabPage moduleSlug="quant-lab" />} />
            <Route
              path="/integration/quant-lab"
              element={<StrategyLabPage moduleSlug="quant-lab" />}
            />
            <Route path="/strategy-lab" element={<StrategyLabPage moduleSlug="strategy-lab" />} />
            <Route
              path="/strategy-lab/:projectId"
              element={<StrategyLabPage moduleSlug="strategy-lab" />}
            />
            <Route
              path="/integration/strategy-lab"
              element={<StrategyLabPage moduleSlug="strategy-lab" />}
            />
            <Route path="/solutions" element={<SolutionsPage />} />
            <Route path="/pricing" element={<PricingPage />} />
            <Route path="/resources" element={<ResourcesPage />} />
            <Route path="/resources/:slug" element={<ResourcesPage />} />
            <Route path="/company" element={<CompanyPage />} />
            <Route path="/login" element={<AuthGatewayPage mode="login" />} />
            <Route path="/register" element={<AuthGatewayPage mode="register" />} />
            <Route path="/dashboard" element={<DashboardArchitecturePage />} />
            <Route path="/admin" element={<AdminArchitecturePage />} />
            <Route path="/legal/:docType" element={<LegalPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </MainLayout>
      </BrowserRouter>
    </AuthProvider>
  );
}
