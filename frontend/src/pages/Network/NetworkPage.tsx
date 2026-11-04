import { useState } from "react";
import { motion } from 'framer-motion';
import { Server, Globe, Activity, Wifi, WifiOff, ChevronLeft, ChevronRight } from 'lucide-react';
import { useWorkers } from '@/hooks/useDashboard';
import { CardSkeleton } from '@/components/ui/LoadingState';

export default function NetworkPage() {
  const { data: workers, isLoading } = useWorkers();
  const [page, setPage] = useState(0);

  if (isLoading || !workers) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-white">Network Topology</h1>
        <CardSkeleton className="h-96" />
      </div>
    );
  }

  const activeWorkers = workers.filter(w => w.status !== 'OFFLINE');
  const offlineWorkers = workers.filter(w => w.status === 'OFFLINE' || false);
  const sortedWorkers = [...activeWorkers, ...offlineWorkers];
  const pageSize = 24;
  const pageCount = Math.max(1, Math.ceil(sortedWorkers.length / pageSize));
  const visibleWorkers = sortedWorkers.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-white">Network Topology</h1>
          <p className="text-sm text-gray-400 mt-1">Real-time mapping of TCP connections between Scheduler and Workers.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Scalable topology view */}
        <div className="lg:col-span-2 glass-card rounded-xl p-6">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Globe className="h-6 w-6 text-white" />
              </div>
              <div>
                <div className="font-semibold text-white">Scheduler</div>
                <div className="text-xs text-gray-400">TCP worker connections</div>
              </div>
            </div>
            <div className="text-sm text-gray-400">
              Showing {sortedWorkers.length === 0 ? 0 : page * pageSize + 1}-{Math.min((page + 1) * pageSize, sortedWorkers.length)} of {sortedWorkers.length}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 min-h-[360px] content-start">
            {visibleWorkers.map(worker => {
              const isOffline = worker.status === 'OFFLINE';
              return (
                <div key={worker.workerId} className={`flex items-center gap-3 rounded-lg border p-3 ${isOffline ? 'border-red-500/10 bg-red-500/5' : 'border-green-500/10 bg-green-500/5'}`}>
                  <div className={`h-2.5 w-2.5 shrink-0 rounded-full ${isOffline ? 'bg-red-500' : 'bg-green-400'}`} />
                  <Server className={`h-4 w-4 shrink-0 ${isOffline ? 'text-red-400' : 'text-green-400'}`} />
                  <span className="truncate text-sm text-gray-200" title={worker.workerId}>{worker.workerId}</span>
                  <span className={`ml-auto text-[10px] font-medium ${isOffline ? 'text-red-400' : 'text-green-400'}`}>
                    {isOffline ? 'OFFLINE' : worker.status}
                  </span>
                </div>
              );
            })}
          </div>

          {pageCount > 1 && (
            <div className="flex items-center justify-between mt-5 pt-4 border-t border-white/5">
              <span className="text-xs text-gray-500">Page {page + 1} of {pageCount}</span>
              <div className="flex gap-2">
                <button onClick={() => setPage(current => Math.max(0, current - 1))} disabled={page === 0} className="p-2 rounded-lg border border-white/10 text-gray-300 disabled:opacity-30"><ChevronLeft size={16} /></button>
                <button onClick={() => setPage(current => Math.min(pageCount - 1, current + 1))} disabled={page === pageCount - 1} className="p-2 rounded-lg border border-white/10 text-gray-300 disabled:opacity-30"><ChevronRight size={16} /></button>
              </div>
            </div>
          )}
        </div>

        {/* Network Metrics */}
        <div className="space-y-6">
          <div className="glass-card rounded-xl p-6">
            <h3 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-400" /> Connection Status
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10">
                <div className="flex items-center gap-3">
                  <Wifi className="h-5 w-5 text-green-400" />
                  <div>
                    <div className="text-sm font-medium text-white">Active Connections</div>
                    <div className="text-xs text-gray-400">Stable TCP links</div>
                  </div>
                </div>
                <div className="text-xl font-bold text-green-400">{activeWorkers.length}</div>
              </div>
              
              <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-white/10">
                <div className="flex items-center gap-3">
                  <WifiOff className="h-5 w-5 text-red-400" />
                  <div>
                    <div className="text-sm font-medium text-white">Dropped Nodes</div>
                    <div className="text-xs text-gray-400">Lost heartbeat</div>
                  </div>
                </div>
                <div className="text-xl font-bold text-red-400">{offlineWorkers.length}</div>
              </div>
            </div>
          </div>

          <div className="glass-card rounded-xl p-6">
            <h3 className="text-lg font-medium text-white mb-4">Node Latency</h3>
            <div className="space-y-3">
              {sortedWorkers.slice(0, 5).map(w => {
                const latency = w.status === 'OFFLINE' ? -1 : -1;
                const isOffline = latency === -1;
                
                return (
                  <div key={w.workerId} className="flex items-center justify-between text-sm">
                    <span className={isOffline ? 'text-gray-500' : 'text-gray-300'}>{w.workerId}</span>
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        {!isOffline && (
                          <div 
                            className={`h-full ${'bg-gray-500'}`} 
                            style={{ width: `${Math.min(latency * 2, 100)}%` }}
                          />
                        )}
                      </div>
                      <span className={`w-12 text-right ${isOffline ? 'text-red-500 font-medium' : 'text-gray-400'}`}>
                        {isOffline ? 'TIMEOUT' : 'N/A'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
