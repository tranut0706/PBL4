import { motion } from 'framer-motion';
import { Activity, Cpu, HardDrive, Server, MemoryStick } from 'lucide-react';
import { useSystemMetrics } from '@/hooks/useDashboard';
import type { WorkerMetric } from '@/types';

function getUsageColor(value: number) {
  if (value >= 80) return 'bg-red-500';
  if (value >= 50) return 'bg-yellow-500';
  return 'bg-green-500';
}

function getUsageTextColor(value: number) {
  if (value >= 80) return 'text-red-400';
  if (value >= 50) return 'text-yellow-400';
  return 'text-green-400';
}

function getStatusColor(status: string) {
  switch (status) {
    case 'BUSY': return 'bg-blue-500';
    case 'IDLE': return 'bg-green-500';
    case 'STARTING': return 'bg-yellow-500';
    default: return 'bg-gray-500';
  }
}

export default function MonitoringPage() {
  const { data: metrics, isLoading } = useSystemMetrics();

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">System Monitoring</h1>
        <p className="text-sm text-gray-400 mt-1">Real-time infrastructure health and hardware utilization from worker heartbeats.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard icon={Cpu} title="CPU Average" value={isLoading ? '...' : `${metrics?.cpuAverage?.toFixed(1) ?? 0}%`} color="text-blue-500" />
        <SummaryCard icon={MemoryStick} title="Memory Average" value={isLoading ? '...' : `${metrics?.memoryAverage?.toFixed(1) ?? 0}%`} color="text-purple-500" />
        <SummaryCard icon={HardDrive} title="Total CPU Cores" value={isLoading ? '...' : `${metrics?.totalCpuCores ?? 0}`} color="text-green-500" />
        <SummaryCard icon={Server} title="Workers Online" value={isLoading ? '...' : `${metrics?.workerCount ?? 0}`} color="text-yellow-500" />
      </div>

      {/* Per-Worker Metrics */}
      <div className="glass-card rounded-xl p-6 border border-white/5">
        <div className="flex items-center gap-2 mb-6">
          <Activity size={20} className="text-blue-500" />
          <h3 className="font-bold text-white">Worker Resource Utilization</h3>
        </div>

        {isLoading ? (
          <div className="text-gray-500 text-center py-8">Loading worker metrics...</div>
        ) : !metrics?.workers?.length ? (
          <div className="text-center py-8">
            <Server className="h-12 w-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400">No workers connected</p>
            <p className="text-sm text-gray-500 mt-1">Start worker nodes to see real-time metrics</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {metrics.workers.map((worker: WorkerMetric) => (
              <WorkerMetricCard key={worker.workerId} worker={worker} />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function SummaryCard({ icon: Icon, title, value, color }: { icon: any; title: string; value: string; color: string }) {
  return (
    <div className="glass-card p-5 rounded-xl border border-white/5 flex items-center gap-4">
      <div className={`p-3 bg-black/40 rounded-lg ${color}`}><Icon size={24} /></div>
      <div>
        <p className="text-sm text-gray-400">{title}</p>
        <p className="text-xl font-bold text-white">{value}</p>
      </div>
    </div>
  );
}

function WorkerMetricCard({ worker }: { worker: WorkerMetric }) {
  return (
    <div className="p-4 bg-black/20 border border-white/5 rounded-xl space-y-3">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${getStatusColor(worker.status)} shadow-[0_0_6px_rgba(59,130,246,0.5)]`} />
          <span className="font-medium text-white flex items-center gap-2">
            <Server size={14} className="text-gray-400" />
            {worker.workerId}
          </span>
        </div>
        <span className="text-xs px-2 py-0.5 rounded-full bg-white/5 text-gray-400">{worker.status} · {worker.cpuCores} cores</span>
      </div>

      {/* CPU Bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <span className="text-gray-400">CPU</span>
          <span className={getUsageTextColor(worker.cpuUsage)}>{worker.cpuUsage.toFixed(1)}%</span>
        </div>
        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, worker.cpuUsage)}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className={`h-full rounded-full ${getUsageColor(worker.cpuUsage)}`}
          />
        </div>
      </div>

      {/* Memory Bar */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <span className="text-gray-400">Memory</span>
          <span className={getUsageTextColor(worker.memoryUsage)}>{worker.memoryUsage.toFixed(1)}%</span>
        </div>
        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, worker.memoryUsage)}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className={`h-full rounded-full ${getUsageColor(worker.memoryUsage)}`}
          />
        </div>
      </div>
    </div>
  );
}
