import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CRMProvider } from './context/CRMContext';
import { getHomePathForRole } from './config/permissions';
import { ProtectedRoute } from './components/common/Guards';
import { ToastContainer } from './components/common/ToastContainer';
import { AppLayout } from './components/layout/AppLayout';

// Auth & Shared Pages
import { LoginPage } from './pages/auth/LoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { ProfileSettingsPage } from './pages/shared/ProfileSettingsPage';

// Dashboards
import { AdminDashboard } from './pages/dashboards/AdminDashboard';
import { StaffDashboard } from './pages/dashboards/StaffDashboard';
import { ClientDashboard } from './pages/dashboards/ClientDashboard';

// Core CRM Pages
import { ClientsPage } from './pages/crm/ClientsPage';
import { ClientDetailsPage } from './pages/crm/ClientDetailsPage';
import { FamilyManagementPage } from './pages/crm/FamilyManagementPage';
import { PoliciesPage } from './pages/crm/PoliciesPage';
import { PolicyDetailsPage } from './pages/crm/PolicyDetailsPage';

// Insurance Operations Pages
import { RenewalsPage } from './pages/operations/RenewalsPage';
import { RenewalComparisonPage } from './pages/operations/RenewalComparisonPage';
import { ClaimsPage } from './pages/operations/ClaimsPage';
import { InsurersPage } from './pages/operations/InsurersPage';
import { ProductsPage } from './pages/operations/ProductsPage';
import { DocumentsPage } from './pages/operations/DocumentsPage';

// Business Operations Pages
import { CommunicationsPage } from './pages/business/CommunicationsPage';
import { FinanceCommissionsPage } from './pages/business/FinanceCommissionsPage';
import { MyActivityPage } from './pages/business/MyActivityPage';

// Management Pages
import { ReportsAnalyticsPage } from './pages/management/ReportsAnalyticsPage';
import { SettingsAuditLogsPage } from './pages/management/SettingsAuditLogsPage';

// Client Workspace Pages
import { ClientProfilePage } from './pages/client/ClientProfilePage';
import { ClientFamilyPage } from './pages/client/ClientFamilyPage';
import { ClientPoliciesPage } from './pages/client/ClientPoliciesPage';
import { ClientRenewalsPage } from './pages/client/ClientRenewalsPage';
import { ClientClaimsDocumentsPage } from './pages/client/ClientClaimsDocumentsPage';

const RootRedirect: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getHomePathForRole(user.role)} replace />;
};

const withShell = (
  allowedRoles: ('admin' | 'staff' | 'client')[],
  element: React.ReactNode
) => (
  <ProtectedRoute allowedRoles={allowedRoles}>
    <AppLayout>{element}</AppLayout>
  </ProtectedRoute>
);

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CRMProvider>
          <Routes>
            {/* Public Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Root Redirect */}
            <Route path="/" element={<RootRedirect />} />

            {/* Shared Authenticated Routes */}
            <Route
              path="/notifications"
              element={withShell(['admin', 'staff', 'client'], <NotificationsPage />)}
            />
            <Route
              path="/profile-settings"
              element={withShell(['admin', 'staff', 'client'], <ProfileSettingsPage />)}
            />

            {/* Admin Workspace (18 Pages) */}
            <Route path="/admin/dashboard" element={withShell(['admin'], <AdminDashboard />)} />
            <Route path="/admin/clients" element={withShell(['admin'], <ClientsPage />)} />
            <Route path="/admin/client-details" element={withShell(['admin'], <ClientDetailsPage />)} />
            <Route path="/admin/clients/:id" element={withShell(['admin'], <ClientDetailsPage />)} />
            <Route path="/admin/family" element={withShell(['admin'], <FamilyManagementPage />)} />
            <Route path="/admin/policies" element={withShell(['admin'], <PoliciesPage />)} />
            <Route path="/admin/policy-details" element={withShell(['admin'], <PolicyDetailsPage />)} />
            <Route path="/admin/policies/:id" element={withShell(['admin'], <PolicyDetailsPage />)} />
            <Route path="/admin/renewals" element={withShell(['admin'], <RenewalsPage />)} />
            <Route path="/admin/renewal-comparison" element={withShell(['admin'], <RenewalComparisonPage />)} />
            <Route path="/admin/claims" element={withShell(['admin'], <ClaimsPage />)} />
            <Route path="/admin/insurers" element={withShell(['admin'], <InsurersPage />)} />
            <Route path="/admin/products" element={withShell(['admin'], <ProductsPage />)} />
            <Route path="/admin/documents" element={withShell(['admin'], <DocumentsPage />)} />
            <Route path="/admin/communications" element={withShell(['admin'], <CommunicationsPage />)} />
            <Route path="/admin/finance" element={withShell(['admin'], <FinanceCommissionsPage />)} />
            <Route path="/admin/reports" element={withShell(['admin'], <ReportsAnalyticsPage />)} />
            <Route path="/admin/settings" element={withShell(['admin'], <SettingsAuditLogsPage />)} />

            {/* Staff Workspace (14 Pages) */}
            <Route path="/staff/dashboard" element={withShell(['staff'], <StaffDashboard />)} />
            <Route path="/staff/clients" element={withShell(['staff'], <ClientsPage />)} />
            <Route path="/staff/client-details" element={withShell(['staff'], <ClientDetailsPage />)} />
            <Route path="/staff/clients/:id" element={withShell(['staff'], <ClientDetailsPage />)} />
            <Route path="/staff/family" element={withShell(['staff'], <FamilyManagementPage />)} />
            <Route path="/staff/policies" element={withShell(['staff'], <PoliciesPage />)} />
            <Route path="/staff/policy-details" element={withShell(['staff'], <PolicyDetailsPage />)} />
            <Route path="/staff/policies/:id" element={withShell(['staff'], <PolicyDetailsPage />)} />
            <Route path="/staff/renewals" element={withShell(['staff'], <RenewalsPage />)} />
            <Route path="/staff/renewal-comparison" element={withShell(['staff'], <RenewalComparisonPage />)} />
            <Route path="/staff/claims" element={withShell(['staff'], <ClaimsPage />)} />
            <Route path="/staff/documents" element={withShell(['staff'], <DocumentsPage />)} />
            <Route path="/staff/communications" element={withShell(['staff'], <CommunicationsPage />)} />
            <Route path="/staff/notifications" element={withShell(['staff'], <NotificationsPage />)} />
            <Route path="/staff/activity" element={withShell(['staff'], <MyActivityPage />)} />

            {/* Client Workspace (6 Pages) */}
            <Route path="/client/dashboard" element={withShell(['client'], <ClientDashboard />)} />
            <Route path="/client/profile" element={withShell(['client'], <ClientProfilePage />)} />
            <Route path="/client/family" element={withShell(['client'], <ClientFamilyPage />)} />
            <Route path="/client/policies" element={withShell(['client'], <ClientPoliciesPage />)} />
            <Route path="/client/renewals" element={withShell(['client'], <ClientRenewalsPage />)} />
            <Route
              path="/client/claims-documents"
              element={withShell(['client'], <ClientClaimsDocumentsPage />)}
            />

            {/* Fallback */}
            <Route path="*" element={<RootRedirect />} />
          </Routes>
          <ToastContainer />
        </CRMProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
