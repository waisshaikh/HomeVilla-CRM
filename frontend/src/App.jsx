import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';

import PublicLayout from './layouts/PublicLayout';
import AdminLayout from './layouts/AdminLayout';
import FieldLayout from './layouts/FieldLayout';

import LoginPage from './pages/LoginPage';

import PublicHomePage from './pages/public/PublicHomePage';
import PublicPropertiesPage from './pages/public/PublicPropertiesPage';
import PublicPropertyDetailPage from './pages/public/PublicPropertyDetailPage';
import PublicAboutPage from './pages/public/PublicAboutPage';
import PublicContactPage from './pages/public/PublicContactPage';

import FieldHomePage from './pages/field/FieldHomePage';
import FieldPropertiesPage from './pages/field/FieldPropertiesPage';
import FieldAddPropertyPage from './pages/field/FieldAddPropertyPage';
import FieldLeadsPage from './pages/field/FieldLeadsPage';
import FieldVisitsPage from './pages/field/FieldVisitsPage';
import FieldProfilePage from './pages/field/FieldProfilePage';

import DashboardPage from './pages/admin/DashboardPage';
import LeadsPage from './pages/admin/LeadsPage';
import PropertiesPage from './pages/admin/PropertiesPage';
import PropertyApprovalsPage from './pages/admin/PropertyApprovalsPage';
import SiteVisitsPage from './pages/admin/SiteVisitsPage';
import TasksPage from './pages/admin/TasksPage';
import ProjectsPage from './pages/admin/ProjectsPage';
import OwnersPartnersPage from './pages/admin/OwnersPartnersPage';
import BookingsPage from './pages/admin/BookingsPage';
import RentalsPage from './pages/admin/RentalsPage';
import DocumentsPage from './pages/admin/DocumentsPage';
import TeamAttendancePage from './pages/admin/TeamAttendancePage';
import AuctionsSupportMarketingPage from './pages/admin/AuctionsSupportMarketingPage';
import WhatsAppInboxPage from './pages/admin/WhatsAppInboxPage';
import ReportsPage from './pages/admin/ReportsPage';
import SettingsIntegrationsPage from './pages/admin/SettingsIntegrationsPage';
import FollowUpsPage from './pages/admin/FollowUpsPage';
import PowerDialerPage from './pages/admin/PowerDialerPage';
import TelecallerDashboardPage from './pages/admin/TelecallerDashboardPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollToTop />
            <Routes>
              {/* Special Scroll-Driven Homevilla Homepage (only at /) */}
              <Route path="/" element={<PublicHomePage />} />

              {/* Public Property Website */}
              <Route element={<PublicLayout />}>
                <Route path="/properties" element={<PublicPropertiesPage />} />
                <Route path="/properties/:slug" element={<PublicPropertyDetailPage />} />
                <Route path="/about" element={<PublicAboutPage />} />
                <Route path="/contact" element={<PublicContactPage />} />
              </Route>

              {/* Unified Authentication */}
              <Route path="/login" element={<LoginPage />} />

              {/* Mobile-Responsive Field Application */}
              <Route
                path="/field"
                element={
                  <ProtectedRoute permissions={['field:access']}>
                    <FieldLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<FieldHomePage />} />
                <Route path="leads" element={<FieldLeadsPage />} />
                <Route path="properties" element={<FieldPropertiesPage />} />
                <Route path="properties/new" element={<FieldAddPropertyPage />} />
                <Route path="visits" element={<FieldVisitsPage />} />
                <Route path="profile" element={<FieldProfilePage />} />
              </Route>

              {/* Internal Web CRM */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute permissions={['dashboard:view']}>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route
                  path="leads"
                  element={
                    <ProtectedRoute permissions={['leads:view_all', 'leads:view_assigned']}>
                      <LeadsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="properties"
                  element={
                    <ProtectedRoute permissions={['properties:view']}>
                      <PropertiesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="property-approvals"
                  element={
                    <ProtectedRoute permissions={['properties:approve']}>
                      <PropertyApprovalsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="projects"
                  element={
                    <ProtectedRoute permissions={['projects:view']}>
                      <ProjectsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="owners"
                  element={
                    <ProtectedRoute permissions={['owners:view']}>
                      <OwnersPartnersPage mode="owners" />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="channel-partners"
                  element={
                    <ProtectedRoute permissions={['partners:view']}>
                      <OwnersPartnersPage mode="partners" />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="site-visits"
                  element={
                    <ProtectedRoute permissions={['visits:view']}>
                      <SiteVisitsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="bookings"
                  element={
                    <ProtectedRoute permissions={['bookings:view']}>
                      <BookingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="rentals"
                  element={
                    <ProtectedRoute permissions={['rentals:view']}>
                      <RentalsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="auctions"
                  element={
                    <ProtectedRoute permissions={['auctions:view']}>
                      <AuctionsSupportMarketingPage mode="auctions" />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="tasks"
                  element={
                    <ProtectedRoute permissions={['tasks:view']}>
                      <TasksPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="follow-ups"
                  element={
                    <ProtectedRoute permissions={['leads:view_all', 'leads:view_assigned', 'tasks:view']}>
                      <FollowUpsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="power-dialer"
                  element={
                    <ProtectedRoute permissions={['dialer:manage', 'dialer:participate']}>
                      <PowerDialerPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="telecaller-performance"
                  element={
                    <ProtectedRoute permissions={['call_reports:view']}>
                      <TelecallerDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="whatsapp"
                  element={
                    <ProtectedRoute permissions={['whatsapp:view']}>
                      <WhatsAppInboxPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="marketing"
                  element={
                    <ProtectedRoute permissions={['marketing:view']}>
                      <AuctionsSupportMarketingPage mode="marketing" />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="documents"
                  element={
                    <ProtectedRoute permissions={['documents:view']}>
                      <DocumentsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="support"
                  element={
                    <ProtectedRoute permissions={['support:view']}>
                      <AuctionsSupportMarketingPage mode="support" />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="reports"
                  element={
                    <ProtectedRoute permissions={['reports:view']}>
                      <ReportsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="team"
                  element={
                    <ProtectedRoute permissions={['users:view', 'roles:manage']}>
                      <TeamAttendancePage mode="team" />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="attendance"
                  element={
                    <ProtectedRoute permissions={['attendance:self', 'attendance:manage']}>
                      <TeamAttendancePage mode="attendance" />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="settings"
                  element={
                    <ProtectedRoute permissions={['settings:view']}>
                      <SettingsIntegrationsPage />
                    </ProtectedRoute>
                  }
                />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
