import { motion } from 'framer-motion';
import { StatsGrid } from '@/components/dashboard/StatsGrid';
import { TaskProcessingChart } from '@/components/dashboard/TaskProcessingChart';
import { WorkerOverview } from '@/components/dashboard/WorkerOverview';
import { TaskQueuePipeline } from '@/components/dashboard/TaskQueuePipeline';
import { useDashboard, useWorkers, useChartData } from '@/hooks/useDashboard';

export default function DashboardPage() {
  const { data: dashboard, isLoading: dashLoading } = useDashboard();
  const { data: workers, isLoading: workersLoading } = useWorkers();
  const { data: chartData, isLoading: chartLoading } = useChartData();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-white">Distributed System Overview</h1>
        <p className="text-sm text-gray-400 mt-1">
          Monitor jobs, workers, scheduling and system performance in real time.
        </p>
      </div>

      <StatsGrid data={dashboard} isLoading={dashLoading} />

      <TaskQueuePipeline data={dashboard} />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-3">
          <TaskProcessingChart data={chartData} isLoading={chartLoading} />
        </div>
      </div>

      <WorkerOverview workers={workers} isLoading={workersLoading} />
    </motion.div>
  );
}
