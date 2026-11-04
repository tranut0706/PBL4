import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Activity, Clock, Cpu, MemoryStick, Server, Weight } from 'lucide-react';
import { useWorker } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRelativeTime } from '@/utils';

export default function WorkerDetailPage() {
  const { workerId } = useParams<{ workerId: string }>();
  const navigate = useNavigate();
  const { data: worker, isLoading, isError } = useWorker(workerId);

  if (isLoading) return <div className="p-8 text-gray-400">Loading worker...</div>;
  if (isError || !worker) return <div className="p-8 text-red-400">Worker not found</div>;

  const isOffline = worker.status === 'OFFLINE';
  const cpuUsage = isOffline ? 0 : worker.cpuUsage;
  const memoryUsage = isOffline ? 0 : worker.memoryUsage;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/workers')}
          className="p-2 bg-black/40 border border-white/10 rounded-lg text-gray-400 hover:text-white transition-colors"
          aria-label="Back to workers"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Server className="text-blue-400" size={24} />
            {worker.workerId}
            <StatusBadge status={worker.status} />
          </h1>
          <p className="text-gray-400 mt-1">Worker node details and live resource metrics.</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <MetricCard icon={Cpu} label="CPU Usage" value={`${cpuUsage.toFixed(1)}%`} percentage={cpuUsage} />
        <MetricCard icon={MemoryStick} label="Memory Usage" value={`${memoryUsage.toFixed(1)}%`} percentage={memoryUsage} />
      </div>

      <div className="glass-card rounded-xl p-6">
        <h2 className="text-lg font-medium text-white mb-5">Worker Information</h2>
        <div className="grid gap-4 sm:grid-cols-2 text-sm">
          <InfoItem icon={Cpu} label="CPU Cores" value={String(worker.cpuCores)} />
          <InfoItem icon={Weight} label="Weight" value={String(worker.weight)} />
          <InfoItem icon={Activity} label="Health" value={isOffline ? 'Unavailable' : 'Healthy'} />
          <InfoItem icon={Clock} label="Last Seen" value={getRelativeTime(worker.updatedAt)} />
        </div>
      </div>
    </motion.div>
  );
}

function MetricCard({ icon: Icon, label, value, percentage }: {
  icon: typeof Cpu;
  label: string;
  value: string;
  percentage: number;
}) {
  return (
    <div className="glass-card rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <span className="flex items-center gap-2 text-gray-400"><Icon size={18} /> {label}</span>
        <span className="text-xl font-semibold text-white">{value}</span>
      </div>
      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
        <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }} />
      </div>
    </div>
  );
}

function InfoItem({ icon: Icon, label, value }: { icon: typeof Cpu; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-black/20 p-4">
      <span className="flex items-center gap-2 text-gray-400"><Icon size={16} /> {label}</span>
      <span className="font-medium text-white">{value}</span>
    </div>
  );
}
