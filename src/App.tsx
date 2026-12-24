import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PortalPage } from './pages/PortalPage';
import { LoginPage } from './pages/LoginPage';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { OccLoginPage, OccOnboardingPage, OccSplashPage } from './pages/occupant/OccupantAuthPages';
import {
  OccFloorplanPage,
  OccHomePage,
  OccNotificationsPage,
  OccRatingPage,
  OccReportNewPage,
  OccReportSuccessPage,
  OccScanQrPage,
  OccTicketDetailPage,
  OccTicketsPage,
} from './pages/occupant/OccupantMainPages';
import {
  TechEvidencePage,
  TechHistoryPage,
  TechTaskDetailPage,
  TechTasksPage,
  TechVerifyQrPage,
  TechWorkPage,
} from './pages/technician/TechnicianPages';
import { TechOfflineQueuePage } from './pages/technician/TechOfflineQueuePage';
import {
  MgrAssignPage,
  MgrDashboardPage,
  MgrQueuePage,
  MgrReviewPage,
  MgrTicketDetailPage,
} from './pages/manager/ManagerCorePages';
import { MgrAlarmsPage, MgrLiveMapPage } from './pages/manager/ManagerMonitoringPages';
import { MgrAnalyticsPage } from './pages/manager/ManagerAnalyticsPage';
import { PmpDashboardPage, PmpReportsPage } from './pages/exec/ExecPages';
import {
  AdgBuildingsPage,
  AdgEditorPage,
  AdgUploadAiPage,
} from './pages/building/BuildingAdminPages';
import {
  AdgAssetsPage,
  AdgPublishPage,
  AdgQrLabelsPage,
} from './pages/building/BuildingAssetsQrPages';
import {
  AdtAuditLogPage,
  AdtIntegrationsPage,
  AdtLoginPage,
  AdtNetworkScanPage,
  AdtUsersPage,
} from './pages/it/AdminItPages';

export const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<PortalPage />} />
      <Route path="/login" element={<LoginPage />} />

      {/* A-01 Penghuni (OCC-01..13) */}
      <Route path="/app/splash" element={<OccSplashPage />} />
      <Route path="/app/onboarding" element={<OccOnboardingPage />} />
      <Route path="/app/login" element={<OccLoginPage />} />
      <Route path="/app/home" element={<ProtectedRoute allowedRoles={['penghuni']} loginPath="/app/login"><OccHomePage /></ProtectedRoute>} />
      <Route path="/app/floorplan" element={<ProtectedRoute allowedRoles={['penghuni']} loginPath="/app/login"><OccFloorplanPage /></ProtectedRoute>} />
      <Route path="/app/scan-qr" element={<ProtectedRoute allowedRoles={['penghuni']} loginPath="/app/login"><OccScanQrPage /></ProtectedRoute>} />
      <Route path="/app/report/new" element={<ProtectedRoute allowedRoles={['penghuni']} loginPath="/app/login"><OccReportNewPage /></ProtectedRoute>} />
      <Route path="/app/report/success/:code" element={<ProtectedRoute allowedRoles={['penghuni']} loginPath="/app/login"><OccReportSuccessPage /></ProtectedRoute>} />
      <Route path="/app/tickets" element={<ProtectedRoute allowedRoles={['penghuni']} loginPath="/app/login"><OccTicketsPage /></ProtectedRoute>} />
      <Route path="/app/tickets/:id" element={<ProtectedRoute allowedRoles={['penghuni']} loginPath="/app/login"><OccTicketDetailPage /></ProtectedRoute>} />
      <Route path="/app/tickets/:id/rating" element={<ProtectedRoute allowedRoles={['penghuni']} loginPath="/app/login"><OccRatingPage /></ProtectedRoute>} />
      <Route path="/app/notifications" element={<ProtectedRoute allowedRoles={['penghuni']} loginPath="/app/login"><OccNotificationsPage /></ProtectedRoute>} />

      {/* A-03 Teknisi (TEC-01..09) */}
      <Route path="/tech/tasks" element={<ProtectedRoute allowedRoles={['teknisi']} loginPath="/login?role=teknisi"><TechTasksPage /></ProtectedRoute>} />
      <Route path="/tech/tasks/:id" element={<ProtectedRoute allowedRoles={['teknisi']} loginPath="/login?role=teknisi"><TechTaskDetailPage /></ProtectedRoute>} />
      <Route path="/tech/tasks/:id/verify-qr" element={<ProtectedRoute allowedRoles={['teknisi']} loginPath="/login?role=teknisi"><TechVerifyQrPage /></ProtectedRoute>} />
      <Route path="/tech/tasks/:id/work" element={<ProtectedRoute allowedRoles={['teknisi']} loginPath="/login?role=teknisi"><TechWorkPage /></ProtectedRoute>} />
      <Route path="/tech/tasks/:id/evidence" element={<ProtectedRoute allowedRoles={['teknisi']} loginPath="/login?role=teknisi"><TechEvidencePage /></ProtectedRoute>} />
      <Route path="/tech/offline-queue" element={<ProtectedRoute allowedRoles={['teknisi']} loginPath="/login?role=teknisi"><TechOfflineQueuePage /></ProtectedRoute>} />
      <Route path="/tech/history" element={<ProtectedRoute allowedRoles={['teknisi']} loginPath="/login?role=teknisi"><TechHistoryPage /></ProtectedRoute>} />

      {/* A-02 Manajer Gedung (MGR-01..10) */}
      <Route path="/dashboard/manager" element={<ProtectedRoute allowedRoles={['manajer']} loginPath="/login?role=manajer"><MgrDashboardPage /></ProtectedRoute>} />
      <Route path="/dashboard/manager/queue" element={<ProtectedRoute allowedRoles={['manajer']} loginPath="/login?role=manajer"><MgrQueuePage /></ProtectedRoute>} />
      <Route path="/dashboard/manager/tickets/:id" element={<ProtectedRoute allowedRoles={['manajer']} loginPath="/login?role=manajer"><MgrTicketDetailPage /></ProtectedRoute>} />
      <Route path="/dashboard/manager/tickets/:id/assign" element={<ProtectedRoute allowedRoles={['manajer']} loginPath="/login?role=manajer"><MgrAssignPage /></ProtectedRoute>} />
      <Route path="/dashboard/manager/review/:id" element={<ProtectedRoute allowedRoles={['manajer']} loginPath="/login?role=manajer"><MgrReviewPage /></ProtectedRoute>} />
      <Route path="/dashboard/manager/live-map" element={<ProtectedRoute allowedRoles={['manajer']} loginPath="/login?role=manajer"><MgrLiveMapPage /></ProtectedRoute>} />
      <Route path="/dashboard/manager/alarms" element={<ProtectedRoute allowedRoles={['manajer']} loginPath="/login?role=manajer"><MgrAlarmsPage /></ProtectedRoute>} />
      <Route path="/dashboard/manager/analytics" element={<ProtectedRoute allowedRoles={['manajer']} loginPath="/login?role=manajer"><MgrAnalyticsPage /></ProtectedRoute>} />

      {/* A-04 Admin Gedung (ADG-01..06) */}
      <Route path="/dashboard/building" element={<ProtectedRoute allowedRoles={['admin_gedung']} loginPath="/login?role=admin_gedung"><AdgBuildingsPage /></ProtectedRoute>} />
      <Route path="/dashboard/building/upload-ai" element={<ProtectedRoute allowedRoles={['admin_gedung']} loginPath="/login?role=admin_gedung"><AdgUploadAiPage /></ProtectedRoute>} />
      <Route path="/dashboard/building/editor/:id" element={<ProtectedRoute allowedRoles={['admin_gedung']} loginPath="/login?role=admin_gedung"><AdgEditorPage /></ProtectedRoute>} />
      <Route path="/dashboard/building/assets/:id" element={<ProtectedRoute allowedRoles={['admin_gedung']} loginPath="/login?role=admin_gedung"><AdgAssetsPage /></ProtectedRoute>} />
      <Route path="/dashboard/building/publish/:id" element={<ProtectedRoute allowedRoles={['admin_gedung']} loginPath="/login?role=admin_gedung"><AdgPublishPage /></ProtectedRoute>} />
      <Route path="/dashboard/building/qr-labels" element={<ProtectedRoute allowedRoles={['admin_gedung']} loginPath="/login?role=admin_gedung"><AdgQrLabelsPage /></ProtectedRoute>} />

      {/* A-05 Admin IT (ADT-01..06) */}
      <Route path="/dashboard/it/login" element={<AdtLoginPage />} />
      <Route path="/dashboard/it/users" element={<ProtectedRoute allowedRoles={['admin_it']} loginPath="/dashboard/it/login"><AdtUsersPage /></ProtectedRoute>} />
      <Route path="/dashboard/it/network-scan" element={<ProtectedRoute allowedRoles={['admin_it']} loginPath="/dashboard/it/login"><AdtNetworkScanPage /></ProtectedRoute>} />
      <Route path="/dashboard/it/integrations" element={<ProtectedRoute allowedRoles={['admin_it']} loginPath="/dashboard/it/login"><AdtIntegrationsPage /></ProtectedRoute>} />
      <Route path="/dashboard/it/audit-log" element={<ProtectedRoute allowedRoles={['admin_it']} loginPath="/dashboard/it/login"><AdtAuditLogPage /></ProtectedRoute>} />

      {/* A-06 Pimpinan Gedung (PMP-01..03) */}
      <Route path="/dashboard/exec" element={<ProtectedRoute allowedRoles={['pimpinan']} loginPath="/login?role=pimpinan"><PmpDashboardPage /></ProtectedRoute>} />
      <Route path="/dashboard/exec/reports" element={<ProtectedRoute allowedRoles={['pimpinan']} loginPath="/login?role=pimpinan"><PmpReportsPage /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
