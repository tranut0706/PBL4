import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Activity, Cpu, HardDrive, Server, MemoryStick, 
  Trash2, Loader2, Search, Wifi, WifiOff, X 
} from 'lucide-react';
import { useSystemMetrics } from '@/hooks/useDashboard';
import { workerApi } from '@/api/workerApi';
import { useQueryClient } from '@tanstack/react-query';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { WorkerMetric } from '@/types';

function getUsageColor(value: number) {
  if (value >= 80) return 'bg-rose-500';
  if (value >= 50) return 'bg-amber-500';
  return 'bg-emerald-500';
}

function getUsageTextColor(value: number) {
  if (value >= 80) return 'text-rose-600 font-bold';
  if (value >= 50) return 'text-amber-600 font-bold';
  return 'text-emerald-600 font-bold';
}

export default function MonitoringPage() {
  const { data: metrics, isLoading } = useSystemMetrics();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});
  const [isCleaningOffline, setIsCleaningOffline] = useState(false);

  const allWorkers: WorkerMetric[] = metrics?.workers ?? [];
  const onlineWorkers = allWorkers.filter(w => w.status !== 'OFFLINE');
  const offlineWorkers = allWorkers.filter(w => w.status === 'OFFLINE');

  // Lọc và sắp xếp worker: ưu tiên worker đang hoạt động lên đầu
  const filteredWorkers = useMemo(() => {
    return allWorkers.filter(w => {
      if (statusFilter === 'online' && w.status === 'OFFLINE') return false;
      if (statusFilter === 'offline' && w.status !== 'OFFLINE') return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchId = w.workerId?.toLowerCase().includes(q);
        const matchStatus = w.status?.toLowerCase().includes(q);
        if (!matchId && !matchStatus) return false;
      }
      return true;
    }).sort((a, b) => {
      const isOfflineA = a.status === 'OFFLINE';
      const isOfflineB = b.status === 'OFFLINE';
      if (isOfflineA !== isOfflineB) return isOfflineA ? 1 : -1;
      return a.workerId.localeCompare(b.workerId);
    });
  }, [allWorkers, statusFilter, searchQuery]);

  const handleDeleteWorker = async (e: React.MouseEvent, workerId: string) => {
    e.stopPropagation();
    if (!window.confirm(`Bạn có chắc chắn muốn xóa Worker "${workerId}" khỏi hệ thống?`)) {
      return;
    }
    try {
      setActionLoading(prev => ({ ...prev, [workerId]: true }));
      await workerApi.deleteWorker(workerId);
      await queryClient.invalidateQueries({ queryKey: ['systemMetrics'] });
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    } catch (err) {
      console.error('Lỗi khi xóa worker:', err);
      alert('Không thể xóa Worker này. Vui lòng thử lại!');
    } finally {
      setActionLoading(prev => ({ ...prev, [workerId]: false }));
    }
  };

  const handleCleanOfflineWorkers = async () => {
    if (offlineWorkers.length === 0) return;
    if (!window.confirm(`Bạn có chắc muốn dọn dẹp và xóa TOÀN BỘ ${offlineWorkers.length} Worker ngoại tuyến (OFFLINE) không?`)) {
      return;
    }
    try {
      setIsCleaningOffline(true);
      const res = await workerApi.cleanOfflineWorkers();
      await queryClient.invalidateQueries({ queryKey: ['systemMetrics'] });
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      alert(`Đã dọn dẹp thành công ${res.deletedCount} Worker ngoại tuyến!`);
    } catch (err) {
      console.error('Lỗi khi dọn dẹp worker ngoại tuyến:', err);
      alert('Có lỗi xảy ra khi dọn dẹp Worker ngoại tuyến!');
    } finally {
      setIsCleaningOffline(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Tiêu đề trang & Nút hành động */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Giám sát Hệ thống (System Metrics)</h1>
          <p className="text-sm text-slate-500 mt-1">
            Theo dõi sức khỏe hạ tầng, mức tiêu thụ CPU/RAM và tài nguyên từ nhịp tim (heartbeat) của worker trong thời gian thực.
          </p>
        </div>

        {offlineWorkers.length > 0 && (
          <button
            onClick={handleCleanOfflineWorkers}
            disabled={isCleaningOffline}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold shadow-sm transition-all disabled:opacity-50"
            title="Xóa tất cả các worker không còn kết nối"
          >
            {isCleaningOffline ? (
              <Loader2 size={14} className="animate-spin text-rose-600" />
            ) : (
              <Trash2 size={14} className="text-rose-600" />
            )}
            Dọn dẹp Worker ngoại tuyến ({offlineWorkers.length})
          </button>
        )}
      </div>

      {/* 4 Thẻ Thống kê Tổng quan Hệ thống */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard 
          icon={Cpu} 
          title="CPU Trung bình" 
          value={isLoading ? '...' : `${metrics?.cpuAverage?.toFixed(1) ?? 0}%`} 
          bgColor="bg-blue-50" 
          textColor="text-blue-600" 
        />
        <SummaryCard 
          icon={MemoryStick} 
          title="RAM Trung bình" 
          value={isLoading ? '...' : `${metrics?.memoryAverage?.toFixed(1) ?? 0}%`} 
          bgColor="bg-purple-50" 
          textColor="text-purple-600" 
        />
        <SummaryCard 
          icon={HardDrive} 
          title="Tổng CPU Cores" 
          value={isLoading ? '...' : `${metrics?.totalCpuCores ?? 0} Cores`} 
          bgColor="bg-emerald-50" 
          textColor="text-emerald-600" 
        />
        <SummaryCard 
          icon={Server} 
          title="Worker Đang hoạt động" 
          value={isLoading ? '...' : `${onlineWorkers.length} / ${allWorkers.length} Nodes`} 
          bgColor="bg-amber-50" 
          textColor="text-amber-600" 
        />
      </div>

      {/* Phần Hiển thị & Quản lý Tài nguyên Worker */}
      <div className="glass-card rounded-xl p-6 bg-white border border-slate-200 shadow-sm space-y-5">
        {/* Thanh công cụ Bộ lọc & Tìm kiếm */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <Activity size={20} className="text-blue-600" />
            <h3 className="font-bold text-slate-900 text-base">Tải tài nguyên theo Worker</h3>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Bộ lọc Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                  statusFilter === 'all'
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Tất cả ({allWorkers.length})
              </button>
              <button
                onClick={() => setStatusFilter('online')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  statusFilter === 'online'
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-emerald-700"
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusFilter === 'online' ? 'bg-white' : 'bg-emerald-500'}`}></span>
                Đang chạy ({onlineWorkers.length})
              </button>
              <button
                onClick={() => setStatusFilter('offline')}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  statusFilter === 'offline'
                    ? "bg-rose-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-rose-700"
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${statusFilter === 'offline' ? 'bg-white' : 'bg-rose-500'}`}></span>
                Ngoại tuyến ({offlineWorkers.length})
              </button>
            </div>

            {/* Ô Tìm kiếm */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm Worker..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-7 py-1 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 w-36 sm:w-48 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Danh sách thẻ Worker Metrics */}
        {isLoading ? (
          <div className="text-slate-500 text-center py-12 flex flex-col items-center justify-center gap-3">
            <Loader2 className="h-7 w-7 animate-spin text-blue-500" />
            <span className="text-xs font-medium">Đang tải chỉ số phần cứng worker...</span>
          </div>
        ) : filteredWorkers.length === 0 ? (
          <div className="text-center py-12 bg-slate-50/50 rounded-xl border border-dashed border-slate-200">
            <Server className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">
              {searchQuery || statusFilter !== 'all' ? "Không tìm thấy Worker phù hợp" : "Chưa có Worker nào kết nối"}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {searchQuery || statusFilter !== 'all' 
                ? "Thử thay đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm."
                : "Khởi chạy các worker node để xem chỉ số phần cứng thời gian thực."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredWorkers.map((worker: WorkerMetric) => (
              <WorkerMetricCard 
                key={worker.workerId} 
                worker={worker} 
                actionLoading={actionLoading[worker.workerId]}
                onDelete={(e) => handleDeleteWorker(e, worker.workerId)}
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}

function SummaryCard({ 
  icon: Icon, 
  title, 
  value, 
  bgColor, 
  textColor 
}: { 
  icon: any; 
  title: string; 
  value: string; 
  bgColor: string; 
  textColor: string; 
}) {
  return (
    <div className="glass-card p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center gap-4">
      <div className={`p-3 rounded-xl ${bgColor} ${textColor}`}>
        <Icon size={22} />
      </div>
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase">{title}</p>
        <p className="text-xl font-bold text-slate-900 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

function WorkerMetricCard({ 
  worker, 
  actionLoading, 
  onDelete 
}: { 
  worker: WorkerMetric; 
  actionLoading?: boolean; 
  onDelete: (e: React.MouseEvent) => void; 
}) {
  const isOffline = worker.status === 'OFFLINE';
  const cpuUsage = Number((isOffline ? 0 : worker.cpuUsage) ?? 0);
  const memoryUsage = Number((isOffline ? 0 : worker.memoryUsage) ?? 0);
  const cpuCores = worker.cpuCores ?? 0;

  return (
    <div className={`p-4 rounded-xl border transition-all ${
      isOffline 
        ? 'bg-slate-50/60 border-slate-200 text-slate-400' 
        : 'bg-white border-slate-200 shadow-sm hover:border-blue-400/80 hover:shadow-md'
    }`}>
      {/* Tiêu đề card */}
      <div className="flex justify-between items-center mb-3">
        <div className="flex items-center gap-2.5">
          <div className={`w-2.5 h-2.5 rounded-full ${
            isOffline ? 'bg-slate-300' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse'
          }`} />
          <span className={`font-bold text-sm flex items-center gap-2 ${isOffline ? 'text-slate-600' : 'text-slate-900'}`}>
            <Server size={15} className={isOffline ? "text-slate-400" : "text-blue-500"} />
            {worker.workerId}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge status={worker.status} size="sm" />
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
            {cpuCores} cores
          </span>
        </div>
      </div>

      {/* Thanh tiến trình CPU */}
      <div className="space-y-1 mb-2.5">
        <div className="flex justify-between text-xs font-medium">
          <span className="text-slate-500">CPU Usage</span>
          <span className={isOffline ? 'text-slate-400 font-semibold' : getUsageTextColor(cpuUsage)}>
            {cpuUsage.toFixed(1)}%
          </span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-100">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, cpuUsage)}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className={`h-full rounded-full ${isOffline ? 'bg-slate-300' : getUsageColor(cpuUsage)}`}
          />
        </div>
      </div>

      {/* Thanh tiến trình RAM */}
      <div className="space-y-1">
        <div className="flex justify-between text-xs font-medium">
          <span className="text-slate-500">Memory Usage</span>
          <span className={isOffline ? 'text-slate-400 font-semibold' : getUsageTextColor(memoryUsage)}>
            {memoryUsage.toFixed(1)}%
          </span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden border border-slate-100">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${Math.min(100, memoryUsage)}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
            className={`h-full rounded-full ${isOffline ? 'bg-slate-300' : getUsageColor(memoryUsage)}`}
          />
        </div>
      </div>

      {/* Chân thẻ: Trạng thái & Nút Xóa dành cho node Offline */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="flex items-center gap-1.5 font-medium">
          {isOffline ? (
            <span className="text-slate-400 flex items-center gap-1">
              <WifiOff size={12} /> Ngoại tuyến (Đã ngắt kết nối)
            </span>
          ) : (
            <span className="text-emerald-600 flex items-center gap-1 font-semibold">
              <Wifi size={12} /> Đang hoạt động bình thường
            </span>
          )}
        </span>

        {isOffline && (
          <button
            onClick={onDelete}
            disabled={actionLoading}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors disabled:opacity-50"
            title="Xóa Worker này khỏi hệ thống"
          >
            {actionLoading ? <Loader2 size={11} className="animate-spin" /> : <Trash2 size={11} />}
            Xóa Worker
          </button>
        )}
      </div>
    </div>
  );
}
