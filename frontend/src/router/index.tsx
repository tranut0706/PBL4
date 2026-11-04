import { createBrowserRouter } from 'react-router-dom';
import { MainLayout } from '@/layouts/MainLayout';
import DashboardPage from '@/pages/Dashboard/DashboardPage';
import JobsPage from '@/pages/Jobs/JobsPage';
import TasksPage from '@/pages/Tasks/TasksPage';
import TaskQueuePage from '@/pages/TaskQueue/TaskQueuePage';
import WorkersPage from '@/pages/Workers/WorkersPage';
import LoadBalancingPage from '@/pages/LoadBalancing/LoadBalancingPage';
import NetworkPage from '@/pages/Network/NetworkPage';
import MonitoringPage from '@/pages/Monitoring/MonitoringPage';
import HistoryPage from '@/pages/History/HistoryPage';
import LogsPage from '@/pages/Logs/LogsPage';
import SettingsPage from '@/pages/Settings/SettingsPage';

import TaskDetailPage from '@/pages/Tasks/TaskDetailPage';
import WorkerDetailPage from '@/pages/Workers/WorkerDetailPage';
import JobDetailPage from '@/pages/Jobs/JobDetailPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'jobs', element: <JobsPage /> },
      { path: 'jobs/:jobId', element: <JobDetailPage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'tasks/:taskId', element: <TaskDetailPage /> },
      { path: 'task-queue', element: <TaskQueuePage /> },
      { path: 'workers', element: <WorkersPage /> },
      { path: 'workers/:workerId', element: <WorkerDetailPage /> },
      { path: 'load-balancing', element: <LoadBalancingPage /> },
      { path: 'network', element: <NetworkPage /> },
      { path: 'monitoring', element: <MonitoringPage /> },
      { path: 'history', element: <HistoryPage /> },
      { path: 'logs', element: <LogsPage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
]);
