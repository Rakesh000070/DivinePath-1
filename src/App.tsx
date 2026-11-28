/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/src/components/layout/AppShell';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';
import { AboutPage } from '@/src/pages/AboutPage';
import { BudgetPage } from '@/src/pages/BudgetPage';
import { ContactPage } from '@/src/pages/ContactPage';
import { DestinationDetailPage } from '@/src/pages/DestinationDetailPage';
import { DestinationsPage } from '@/src/pages/DestinationsPage';
import { HomePage } from '@/src/pages/HomePage';
import { LoginPage } from '@/src/pages/LoginPage';
import { MyTripsPage } from '@/src/pages/MyTripsPage';
import { NotFoundPage } from '@/src/pages/NotFoundPage';
import { PlanTripPage } from '@/src/pages/PlanTripPage';
import { RegisterPage } from '@/src/pages/RegisterPage';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<HomePage />} />
            <Route path="destinations" element={<DestinationsPage />} />
            <Route path="destinations/:slug" element={<DestinationDetailPage />} />
            <Route path="plan-trip" element={<PlanTripPage />} />
            <Route path="budget" element={<BudgetPage />} />
            <Route path="login" element={<LoginPage />} />
            <Route path="register" element={<RegisterPage />} />
            <Route path="my-trips" element={<MyTripsPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
