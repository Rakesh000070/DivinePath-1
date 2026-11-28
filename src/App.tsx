/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/src/components/layout/AppShell';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';
import { AuthProvider } from '@/src/lib/authContext';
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
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => {
      setMapsQuotaExceeded(true);
    };
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        {mapsQuotaExceeded && (
          <div
            role="status"
            className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
          >
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}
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
      </AuthProvider>
    </ErrorBoundary>
  );
}
