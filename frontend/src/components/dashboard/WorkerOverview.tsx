import { motion } from 'framer-motion';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { CardSkeleton } from '@/components/ui/LoadingState';
import { getRelativeTime } from '@/utils';
import type { Worker } from '@/types';

interface WorkerOverviewProps {
  workers: Worker[] | undefined;
  isLoading: boolean;
}

const getUsageColor = (value: number): 'green' | 'yellow' | 'red' => {
  if (value < 50) return 'green';
  if (value < 80) return 'yellow';
  return 'red';
};

export function WorkerOverview({ workers, isLoading }: WorkerOverviewProps) {
  if (isLoading || !workers) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-white">Worker Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-white">Worker Overview</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {workers.map((worker, index) => {
          const isOffline = worker.status === 'OFFLINE';
          const cpuUsage = isOffline ? 0 : worker.cpuUsage;
          const memoryUsage = isOffline ? 0 : worker.memoryUsage;

          return (
            <motion.div
              key={worker.workerId}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className={`glass-card rounded-xl p-5 ${
                isOffline ? 'opacity-50' : ''
              }`}
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-medium text-white">{worker.workerId}</h3>
                <StatusBadge status={worker.status} size="sm" />
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-gray-400">CPU ({worker.cpuCores} cores)</span>
                    <span className="text-gray-300 font-medium">{cpuUsage.toFixed(1)}%</span>
                  </div>
                  <ProgressBar
                    value={cpuUsage}
                    color={getUsageColor(cpuUsage)}
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-gray-400">Memory</span>
                    <span className="text-gray-300 font-medium">{memoryUsage.toFixed(1)}%</span>
                  </div>
                  <ProgressBar
                    value={memoryUsage}
                    color={getUsageColor(memoryUsage)}
                  />
                </div>

                <div className="pt-3 flex justify-between items-center text-xs text-gray-400 border-t border-white/5">
                  {isOffline ? (
                    <span className="text-red-400/70">Last seen: {getRelativeTime(worker.updatedAt)}</span>
                  ) : (
                    <>
                      <span>Weight: <span className="text-white font-medium">{worker.weight}</span></span>
                      <span>Cores: <span className="text-white font-medium">{worker.cpuCores}</span></span>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
