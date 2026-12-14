import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { MainLayout } from './components/layout/MainLayout';
import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { SolutionsPage } from './pages/SolutionsPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { CompanyPage } from './pages/CompanyPage';
import { DashboardArchitecturePage } from './pages/DashboardArchitecturePage';
import { AdminArchitecturePage } from './pages/AdminArchitecturePage';
import { LegalPage } from './pages/LegalPage';
import { StrategyLabPage } from './pages/StrategyLabPage';
import { QuantLabPage } from './pages/QuantLabPage';
import { ChartingWorkspacePage } from './pages/ChartingWorkspacePage';
import { ChartingNewsCalendarPage } from './pages/ChartingNewsCalendarPage';
import { ScreeningTerminalPage } from './pages/ScreeningTerminalPage';
import { TradeCopierTerminalPage } from './pages/TradeCopierTerminalPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <MainLayout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/charting/news" element={<ChartingNewsCalendarPage />} />
            <Route path="/screeners" element={<Navigate to="/screeners/all" replace />} />
            <Route path="/trade-copier" element={<Navigate to="/products/trade-copier/pro" replace />} />
            <Route path="/products/trade-copier/pro" element={<TradeCopierTerminalPage />} />
            <Route path="/screeners/:assetClass" element={<ScreeningTerminalPage />} />
            <Route path="/charting" element={<ChartingWorkspacePage />} />
            <Route path="/products/*" element={<ProductDetailPage />} />
            <Route path="/quant-lab" element={<QuantLabPage />} />
            <Route path="/integration/quant-lab" element={<QuantLabPage />} />
            <Route path="/strategy-lab" element={<StrategyLabPage />} />
            <Route path="/strategy-lab/:projectId" element={<StrategyLabPage />} />
            <Route path="/integration/strategy-lab" element={<StrategyLabPage />} />
            <Route path="/solutions" element={<SolutionsPage />} />
            <Route path="/pricing" element={<Navigate to="/products" replace />} />
            <Route path="/resources" element={<ResourcesPage />} />
            <Route path="/resources/:slug" element={<ResourcesPage />} />
            <Route path="/company" element={<CompanyPage />} />
            <Route path="/login" element={<Navigate to="/admin" replace />} />
            <Route path="/register" element={<Navigate to="/admin" replace />} />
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
