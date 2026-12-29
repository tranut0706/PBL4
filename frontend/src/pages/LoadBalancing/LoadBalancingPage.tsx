import { useState, useEffect } from "react";
import { motion } from 'framer-motion';
import { Network, Settings2, Zap, Server } from 'lucide-react';
import { useWorkers, useStrategy, useUpdateStrategy, useTaskAttempts } from '@/hooks/useDashboard';

const strategies = ['Round Robin', 'Least Connection', 'Weighted Round Robin', 'Dynamic Score'];

export default function LoadBalancingPage() {
  const { data: workers } = useWorkers();
  const { data: serverStrategy } = useStrategy();
  const updateStrategyMutation = useUpdateStrategy();
  const { data: allAttempts } = useTaskAttempts(); // lấy tất cả task attempts

  const [strategy, setStrategy] = useState('Dynamic Score');

  useEffect(() => {
    if (serverStrategy) {
      setStrategy(serverStrategy === 'Network Round Robin' ? 'Round Robin' : serverStrategy);
    }
  }, [serverStrategy]);

  const handleStrategyChange = (newStrategy: string) => {
    setStrategy(newStrategy);
    updateStrategyMutation.mutate(newStrategy);
  };

  const activeWorkers = (workers ?? [])
    .filter(worker => worker.status !== 'OFFLINE')
    .sort((a, b) => {
      const order: Record<string, number> = { BUSY: 0, IDLE: 1, STARTING: 2, OFFLINE: 3 };
      return order[a.status] - order[b.status];
    });

  // Đếm số task mỗi worker đã xử lý từ allAttempts
  const taskCountByWorker: Record<string, number> = {};
  (allAttempts ?? []).forEach(attempt => {
    const wid = attempt.worker?.workerId;
    if (wid) {
      taskCountByWorker[wid] = (taskCountByWorker[wid] ?? 0) + 1;
    }
  });
  const totalTasks = Object.values(taskCountByWorker).reduce((a, b) => a + b, 0);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-white">Load Balancing</h2>
        <p className="text-gray-400 mt-1">Configure routing strategies and monitor traffic distribution.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Algorithm Setup */}
        <div className="md:col-span-1 glass-card rounded-xl p-6 h-fit">
          <div className="flex items-center gap-2 mb-6">
            <Settings2 size={20} className="text-blue-500" />
            <h3 className="font-bold text-white">Algorithm Setup</h3>
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-400">Current Strategy</label>
              <div className="space-y-2">
                {strategies.map(s => (
                  <button key={s}
                    onClick={() => handleStrategyChange(s)}
                    disabled={updateStrategyMutation.isPending}
                    className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all ${
                      strategy === s ? 'border-blue-500 bg-blue-500/10 text-white' : 'border-white/10 bg-black/20 hover:border-white/20 text-gray-400'
                    } ${updateStrategyMutation.isPending ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    <span className="font-medium text-sm">{s}</span>
                    {strategy === s && <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]"></div>}
                  </button>
                ))}
              </div>
            </div>
            <div className="p-4 bg-black/40 border border-white/10 rounded-lg mt-4">
              <h4 className="text-sm font-medium mb-2 text-white flex items-center gap-2">
                <Zap size={14} className="text-yellow-500" /> Details
              </h4>
              <p className="text-xs text-gray-400 leading-relaxed">
                {strategy === 'Dynamic Score'
                  ? 'Tính điểm real-time dựa trên CPU, RAM và số task đang chạy để chọn worker tối ưu.'
                  : strategy === 'Weighted Round Robin'
                  ? 'Chia task theo vòng tròn có trọng số — worker có weight cao hơn nhận nhiều task hơn.'
                  : strategy === 'Least Connection'
                  ? 'Ưu tiên worker đang có ít task đang chạy nhất.'
                  : 'Chia task tuần tự qua các worker đủ điều kiện, rồi quay lại worker đầu tiên.'}
              </p>
            </div>
          </div>
        </div>

        {/* Current Distribution — hiển thị % task thực tế */}
        <div className="md:col-span-2 glass-card rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Network size={20} className="text-purple-500" />
              <h3 className="font-bold text-white">Phân phối task thực tế</h3>
            </div>
            <span className="text-xs text-gray-500">Tổng: {totalTasks} task attempts</span>
          </div>

          <div className="space-y-4">
            {activeWorkers.map(worker => {
              const taskCount = taskCountByWorker[worker.workerId] ?? 0;
              const percentage = totalTasks > 0 ? (taskCount / totalTasks) * 100 : 0;

              return (
                <div key={worker.id} className="p-4 bg-black/20 border border-white/5 rounded-xl">
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${worker.status === 'BUSY' ? 'bg-blue-500 animate-pulse' : 'bg-green-500'}`}></div>
                      <span className="font-medium text-white flex items-center gap-2">
                        <Server size={14} className="text-gray-400" />
                        {worker.workerId}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="text-gray-500">Weight: {worker.weight}</span>
                      <span className="text-purple-400 font-semibold">{taskCount} tasks ({percentage.toFixed(1)}%)</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 h-2.5 bg-gray-800 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${percentage}%` }}
                        transition={{ duration: 0.8 }}
                        className="h-full bg-purple-500 rounded-full"
                      />
                    </div>
                  </div>
                  <div className="mt-2 flex gap-6 text-xs text-gray-600">
                    <span>CPU: <span className="text-gray-400">{(worker.cpuUsage ?? 0).toFixed(1)}%</span></span>
                    <span>RAM: <span className="text-gray-400">{(worker.memoryUsage ?? 0).toFixed(1)}%</span></span>
                    <span>Cores: <span className="text-gray-400">{worker.cpuCores ?? '-'}</span></span>
                  </div>
                </div>
              );
            })}
            {activeWorkers.length === 0 && (
              <p className="text-sm text-gray-500 text-center py-8">Chưa có worker nào kết nối.</p>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
