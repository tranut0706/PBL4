import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from 'framer-motion';
import { Server, Activity, Clock, Cpu, MemoryStick, Grid, List } from 'lucide-react';
import { useWorkers } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRelativeTime } from '@/utils';

export default function WorkersPage() {
  const { data: workers, isLoading } = useWorkers();
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const navigate = useNavigate();
  const sortedWorkers = [...(workers ?? [])].sort((left, right) => {
    const statusOrder = { BUSY: 0, IDLE: 1, STARTING: 2, OFFLINE: 3 };
    return statusOrder[left.status] - statusOrder[right.status];
  });

  if (isLoading) {
    return <div className="p-8 text-center text-gray-400">Loading workers...</div>;
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">Worker Nodes</h2>
          <p className="text-gray-400 mt-1">Manage and monitor distributed worker processes in real-time.</p>
        </div>
        <div className="flex items-center gap-2 bg-black/40 p-1 rounded-lg border border-white/10">
          <button onClick={() => setView('grid')} className={`p-2 rounded-md transition-colors ${view === 'grid' ? "bg-white/10 text-white" : "text-gray-400 hover:text-white"}`}><Grid size={18} /></button>
          <button onClick={() => setView('table')} className={`p-2 rounded-md transition-colors ${view === 'table' ? "bg-white/10 text-white" : "text-gray-400 hover:text-white"}`}><List size={18} /></button>
        </div>
      </div>

      {view === 'grid' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sortedWorkers.map(worker => (
            <WorkerCard
              key={worker.workerId}
              worker={worker}
              onClick={() => navigate(`/workers/${encodeURIComponent(worker.workerId)}`)}
            />
          ))}
        </div>
      ) : (
        <div className="glass-card rounded-xl overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-400 uppercase bg-black/40 border-b border-white/5">
              <tr>
                <th className="px-6 py-4 font-medium">Worker ID</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">CPU</th>
                <th className="px-6 py-4 font-medium">Memory</th>
                <th className="px-6 py-4 font-medium">Last Seen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-gray-300">
              {sortedWorkers.map((worker) => (
                (() => {
                  const cpuUsage = worker.status === 'OFFLINE' ? 0 : worker.cpuUsage;
                  const memoryUsage = worker.status === 'OFFLINE' ? 0 : worker.memoryUsage;
                  return (
                <tr
                  key={worker.workerId}
                  className="hover:bg-white/5 transition-colors cursor-pointer"
                  onClick={() => navigate(`/workers/${encodeURIComponent(worker.workerId)}`)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      navigate(`/workers/${encodeURIComponent(worker.workerId)}`);
                    }
                  }}
                  tabIndex={0}
                  role="link"
                  aria-label={`View details for ${worker.workerId}`}
                >
                  <td className="px-6 py-4 font-medium text-white flex items-center gap-2">
                    <Server size={16} className="text-gray-400" /> {worker.workerId}
                  </td>
                  <td className="px-6 py-4"><StatusBadge status={worker.status} size="sm" /></td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className={`h-full ${getColorByUsage(cpuUsage)}`} style={{ width: `${cpuUsage}%` }}></div>
                      </div>
                      <span className="text-xs">{cpuUsage.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className={`h-full ${getColorByUsage(memoryUsage)}`} style={{ width: `${memoryUsage}%` }}></div>
                      </div>
                      <span className="text-xs">{memoryUsage.toFixed(1)}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-gray-400">{getRelativeTime(worker.updatedAt)}</td>
                </tr>
                  );
                })()
              ))}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}

function WorkerCard({ worker, onClick }: { worker: any; onClick: () => void }) {
  const isOffline = worker.status === 'OFFLINE' || false;
  const cpuUsage = isOffline ? 0 : worker.cpuUsage;
  const memoryUsage = isOffline ? 0 : worker.memoryUsage;
  
  return (
    <div
      className={`glass-card rounded-xl p-5 hover:border-blue-500/50 transition-colors cursor-pointer group ${isOffline ? 'opacity-60' : ''}`}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') onClick();
      }}
      tabIndex={0}
      role="link"
      aria-label={`View details for ${worker.workerId}`}
    >
      <div className="flex justify-between items-start mb-4 border-b border-white/5 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-black/40 rounded-lg group-hover:bg-blue-500/20 transition-colors">
            <Server size={20} className="text-gray-400 group-hover:text-blue-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white">{worker.workerId}</h3>
            <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
              <Clock size={12} /> {getRelativeTime(worker.updatedAt)}
            </div>
          </div>
        </div>
        <StatusBadge status={worker.status} size="sm" />
      </div>
      
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-gray-400">
            <span className="flex items-center gap-1"><Cpu size={14} /> CPU ({worker.cpuCores})</span>
            <span>{cpuUsage.toFixed(1)}%</span>
          </div>
          <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden">
            <div className={`h-full ${getColorByUsage(cpuUsage)}`} style={{ width: `${cpuUsage}%` }}></div>
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-gray-400">
            <span className="flex items-center gap-1"><MemoryStick size={14} /> RAM</span>
            <span>{memoryUsage.toFixed(1)}%</span>
          </div>
          <div className="h-1.5 w-full bg-black/40 rounded-full overflow-hidden">
            <div className={`h-full ${getColorByUsage(memoryUsage)}`} style={{ width: `${memoryUsage}%` }}></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-4 border-t border-white/5">
        <div className="text-center p-2 bg-black/20 rounded-lg">
        </div>
        <div className="text-center p-2 bg-black/20 rounded-lg">
          <div className="text-xs text-gray-500 mb-1">Weight</div>
          <div className="font-semibold text-white">{worker.weight}</div>
        </div>
        <div className="text-center p-2 bg-black/20 rounded-lg">
          <div className="text-xs text-gray-500 mb-1">Status</div>
          <div className="font-semibold flex items-center justify-center gap-1">
            <Activity size={12} className={isOffline ? 'text-red-500' : 'text-green-500'} />
            <span className={isOffline ? 'text-red-500' : 'text-green-500'}>{isOffline ? 'N/A' : 'OK'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function getColorByUsage(usage: number) {
  if (usage > 85) return 'bg-red-500';
  if (usage > 60) return 'bg-yellow-500';
  return 'bg-green-500';
}
