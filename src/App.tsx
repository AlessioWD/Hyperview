import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { PortalPage } from './pages/PortalPage';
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

      {/* A-01 Penghuni (OCC-01..13) */}
      <Route path="/app/splash" element={<OccSplashPage />} />
      <Route path="/app/onboarding" element={<OccOnboardingPage />} />
      <Route path="/app/login" element={<OccLoginPage />} />
      <Route path="/app/home" element={<OccHomePage />} />
      <Route path="/app/floorplan" element={<OccFloorplanPage />} />
      <Route path="/app/scan-qr" element={<OccScanQrPage />} />
      <Route path="/app/report/new" element={<OccReportNewPage />} />
      <Route path="/app/report/success/:code" element={<OccReportSuccessPage />} />
      <Route path="/app/tickets" element={<OccTicketsPage />} />
      <Route path="/app/tickets/:id" element={<OccTicketDetailPage />} />
      <Route path="/app/tickets/:id/rating" element={<OccRatingPage />} />
      <Route path="/app/notifications" element={<OccNotificationsPage />} />

      {/* A-03 Teknisi (TEC-01..09) */}
      <Route path="/tech/tasks" element={<TechTasksPage />} />
      <Route path="/tech/tasks/:id" element={<TechTaskDetailPage />} />
      <Route path="/tech/tasks/:id/verify-qr" element={<TechVerifyQrPage />} />
      <Route path="/tech/tasks/:id/work" element={<TechWorkPage />} />
      <Route path="/tech/tasks/:id/evidence" element={<TechEvidencePage />} />
      <Route path="/tech/offline-queue" element={<TechOfflineQueuePage />} />
      <Route path="/tech/history" element={<TechHistoryPage />} />

      {/* A-02 Manajer Gedung (MGR-01..10) */}
      <Route path="/dashboard/manager" element={<MgrDashboardPage />} />
      <Route path="/dashboard/manager/queue" element={<MgrQueuePage />} />
      <Route path="/dashboard/manager/tickets/:id" element={<MgrTicketDetailPage />} />
      <Route path="/dashboard/manager/tickets/:id/assign" element={<MgrAssignPage />} />
      <Route path="/dashboard/manager/review/:id" element={<MgrReviewPage />} />
      <Route path="/dashboard/manager/live-map" element={<MgrLiveMapPage />} />
      <Route path="/dashboard/manager/alarms" element={<MgrAlarmsPage />} />
      <Route path="/dashboard/manager/analytics" element={<MgrAnalyticsPage />} />

      {/* A-04 Admin Gedung (ADG-01..06) */}
      <Route path="/dashboard/building" element={<AdgBuildingsPage />} />
      <Route path="/dashboard/building/upload-ai" element={<AdgUploadAiPage />} />
      <Route path="/dashboard/building/editor/:id" element={<AdgEditorPage />} />
      <Route path="/dashboard/building/assets/:id" element={<AdgAssetsPage />} />
      <Route path="/dashboard/building/publish/:id" element={<AdgPublishPage />} />
      <Route path="/dashboard/building/qr-labels" element={<AdgQrLabelsPage />} />

      {/* A-05 Admin IT (ADT-01..06) */}
      <Route path="/dashboard/it/login" element={<AdtLoginPage />} />
      <Route path="/dashboard/it/users" element={<AdtUsersPage />} />
      <Route path="/dashboard/it/network-scan" element={<AdtNetworkScanPage />} />
      <Route path="/dashboard/it/integrations" element={<AdtIntegrationsPage />} />
      <Route path="/dashboard/it/audit-log" element={<AdtAuditLogPage />} />

      {/* A-06 Pimpinan Gedung (PMP-01..03) */}
      <Route path="/dashboard/exec" element={<PmpDashboardPage />} />
      <Route path="/dashboard/exec/reports" element={<PmpReportsPage />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
