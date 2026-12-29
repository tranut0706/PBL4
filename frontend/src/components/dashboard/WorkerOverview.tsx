import { motion } from 'framer-motion';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { CardSkeleton } from '@/components/ui/LoadingState';
import { getRelativeTime } from '@/utils';
import type { Worker } from '@/types';
import { Server, Cpu, MemoryStick } from 'lucide-react';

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
        <h2 className="text-base font-bold text-slate-900">Tổng quan Worker (Worker Overview)</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  // Ưu tiên hiển thị worker đang hoạt động lên đầu
  const sortedWorkers = [...(workers ?? [])].sort((a, b) => {
    const isOfflineA = a.status === 'OFFLINE';
    const isOfflineB = b.status === 'OFFLINE';
    if (isOfflineA !== isOfflineB) return isOfflineA ? 1 : -1;
    return a.workerId.localeCompare(b.workerId);
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-base font-bold text-slate-900">Tổng quan Worker (Worker Overview)</h2>
        <span className="text-xs text-slate-500 font-medium">
          {sortedWorkers.filter(w => w.status !== 'OFFLINE').length} / {sortedWorkers.length} Đang hoạt động
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {sortedWorkers.map((worker, index) => {
          const isOffline = worker.status === 'OFFLINE';
          const cpuUsage = Number((isOffline ? 0 : worker.cpuUsage) ?? 0);
          const memoryUsage = Number((isOffline ? 0 : worker.memoryUsage) ?? 0);

          return (
            <motion.div
              key={worker.workerId}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.04 }}
              whileHover={{ y: -3, transition: { duration: 0.15 } }}
              className={`p-5 rounded-xl border transition-all ${
                isOffline 
                  ? 'bg-slate-50/60 border-slate-200 opacity-60' 
                  : 'bg-white border-slate-200 shadow-sm hover:border-blue-400/80 hover:shadow-md'
              }`}
            >
              <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                  <div className={`p-1.5 rounded-lg ${isOffline ? 'bg-slate-100 text-slate-400' : 'bg-blue-50 text-blue-600'}`}>
                    <Server size={16} />
                  </div>
                  <h3 className={`font-bold text-sm ${isOffline ? 'text-slate-600' : 'text-slate-900'}`}>{worker.workerId}</h3>
                </div>
                <StatusBadge status={worker.status} size="sm" />
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs mb-1.5 font-medium">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Cpu size={12} className="text-slate-400" /> CPU ({worker.cpuCores} cores)
                    </span>
                    <span className={isOffline ? "text-slate-400 font-semibold" : "text-slate-800 font-semibold"}>
                      {cpuUsage.toFixed(1)}%
                    </span>
                  </div>
                  <ProgressBar
                    value={cpuUsage}
                    color={getUsageColor(cpuUsage)}
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1.5 font-medium">
                    <span className="text-slate-500 flex items-center gap-1">
                      <MemoryStick size={12} className="text-slate-400" /> RAM
                    </span>
                    <span className={isOffline ? "text-slate-400 font-semibold" : "text-slate-800 font-semibold"}>
                      {memoryUsage.toFixed(1)}%
                    </span>
                  </div>
                  <ProgressBar
                    value={memoryUsage}
                    color={getUsageColor(memoryUsage)}
                  />
                </div>

                <div className="pt-3 flex justify-between items-center text-xs text-slate-500 border-t border-slate-100 font-medium">
                  {isOffline ? (
                    <span className="text-rose-500/80 text-[11px]">Hoạt động cuối: {getRelativeTime(worker.updatedAt)}</span>
                  ) : (
                    <>
                      <span>Trọng số: <span className="text-slate-800 font-bold">{worker.weight}</span></span>
                      <span>Cores: <span className="text-slate-800 font-bold">{worker.cpuCores}</span></span>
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
