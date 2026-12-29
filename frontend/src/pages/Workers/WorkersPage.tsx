import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from 'framer-motion';
import { 
  Server, Clock, Cpu, MemoryStick, Grid, List, Check, X, 
  ShieldCheck, ShieldAlert, Loader2, Trash2, Search, 
  Wifi, WifiOff
} from 'lucide-react';
import { useWorkers } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRelativeTime } from '@/utils';
import { workerApi } from '@/api/workerApi';
import { useQueryClient } from '@tanstack/react-query';

export default function WorkersPage() {
  const { data: workers, isLoading } = useWorkers();
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [statusFilter, setStatusFilter] = useState<'all' | 'online' | 'offline' | 'pending' | 'rejected'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [isCleaningOffline, setIsCleaningOffline] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const handleApprove = async (e: React.MouseEvent, workerId: string) => {
    e.stopPropagation();
    try {
      setActionLoading(prev => ({ ...prev, [workerId]: true }));
      await workerApi.approveWorker(workerId);
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    } catch (err) {
      console.error('Lỗi khi phê duyệt worker:', err);
    } finally {
      setActionLoading(prev => ({ ...prev, [workerId]: false }));
    }
  };

  const handleReject = async (e: React.MouseEvent, workerId: string) => {
    e.stopPropagation();
    try {
      setActionLoading(prev => ({ ...prev, [workerId]: true }));
      await workerApi.rejectWorker(workerId);
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    } catch (err) {
      console.error('Lỗi khi từ chối worker:', err);
      alert('Không thể từ chối Worker. Vui lòng thử lại.');
    } finally {
      setActionLoading(prev => ({ ...prev, [workerId]: false }));
    }
  };

  const handleUnapprove = async (e: React.MouseEvent, workerId: string) => {
    e.stopPropagation();
    try {
      setActionLoading(prev => ({ ...prev, [workerId]: true }));
      await workerApi.unapproveWorker(workerId);
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setActionNotice(`Đã hủy duyệt Worker ${workerId}. Worker hiện đang chờ duyệt.`);
    } catch (err) {
      console.error('Lỗi khi hủy phê duyệt worker:', err);
      alert('Không thể hủy phê duyệt Worker. Vui lòng thử lại.');
    } finally {
      setActionLoading(prev => ({ ...prev, [workerId]: false }));
    }
  };

  const handleDeleteWorker = async (e: React.MouseEvent, workerId: string) => {
    e.stopPropagation();
    if (!window.confirm(`Bạn có chắc chắn muốn xóa Worker "${workerId}" khỏi hệ thống?`)) {
      return;
    }
    try {
      setActionLoading(prev => ({ ...prev, [workerId]: true }));
      await workerApi.deleteWorker(workerId);
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    } catch (err) {
      console.error('Lỗi khi xóa worker:', err);
      alert('Không thể xóa Worker này. Vui lòng kiểm tra lại!');
    } finally {
      setActionLoading(prev => ({ ...prev, [workerId]: false }));
    }
  };

  const handleCleanOfflineWorkers = async () => {
    if (offlineCount === 0) return;
    if (!window.confirm(`Bạn có chắc chắn muốn dọn dẹp và xóa TOÀN BỘ ${offlineCount} Worker đang ngoại tuyến (OFFLINE) không?`)) {
      return;
    }
    try {
      setIsCleaningOffline(true);
      const res = await workerApi.cleanOfflineWorkers();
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

  // Tính toán số lượng thống kê
  const totalCount = workers?.length ?? 0;
  const onlineCount = workers?.filter(w => w.status !== 'OFFLINE').length ?? 0;
  const offlineCount = workers?.filter(w => w.status === 'OFFLINE').length ?? 0;
  const pendingCount = workers?.filter(w => !w.approved && !w.rejected).length ?? 0;
  const rejectedCount = workers?.filter(w => w.rejected).length ?? 0;

  // Lọc và sắp xếp worker
  const filteredWorkers = useMemo(() => {
    return (workers ?? []).filter(worker => {
      // Bộ lọc trạng thái
      if (statusFilter === 'online' && worker.status === 'OFFLINE') return false;
      if (statusFilter === 'offline' && worker.status !== 'OFFLINE') return false;
      if (statusFilter === 'pending' && (worker.approved || worker.rejected)) return false;
      if (statusFilter === 'rejected' && !worker.rejected) return false;

      // Tìm kiếm từ khóa
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchId = worker.workerId?.toLowerCase().includes(q);
        const matchStatus = worker.status?.toLowerCase().includes(q);
        if (!matchId && !matchStatus) return false;
      }

      return true;
    }).sort((left, right) => {
      // Ưu tiên hiển thị worker chưa duyệt lên đầu
      if (left?.approved !== right?.approved) {
        return (left?.approved ? 1 : 0) - (right?.approved ? 1 : 0);
      }
      const statusOrder: Record<string, number> = { BUSY: 0, IDLE: 1, STARTING: 2, OFFLINE: 3 };
      const leftVal = (left?.status && statusOrder[left.status] !== undefined) ? statusOrder[left.status] : 99;
      const rightVal = (right?.status && statusOrder[right.status] !== undefined) ? statusOrder[right.status] : 99;
      return leftVal - rightVal;
    });
  }, [workers, statusFilter, searchQuery]);

  if (isLoading) {
    return (
      <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        <span className="text-sm font-medium">Đang tải danh sách Worker nodes...</span>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {actionNotice && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{actionNotice}</span>
          <button onClick={() => setActionNotice(null)} className="rounded p-1 hover:bg-emerald-100" aria-label="Đóng thông báo">
            <X size={15} />
          </button>
        </div>
      )}
      {/* Tiêu đề & Các nút thao tác cấp cao */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Quản lý Worker Nodes</h2>
          <p className="text-slate-500 mt-1 text-sm">
            Quản lý, phê duyệt, dọn dẹp và giám sát các nút worker phân tán trong thời gian thực.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Nút dọn dẹp hàng loạt các worker ngoại tuyến */}
          {offlineCount > 0 && (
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
              Dọn dẹp Worker ngoại tuyến ({offlineCount})
            </button>
          )}

          {/* Nút chuyển đổi giao diện Lưới / Bảng */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button
              onClick={() => setView('grid')}
              className={`p-1.5 rounded-md transition-all ${
                view === 'grid' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
              }`}
              title="Xem dạng thẻ"
            >
              <Grid size={17} />
            </button>
            <button
              onClick={() => setView('table')}
              className={`p-1.5 rounded-md transition-all ${
                view === 'table' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"
              }`}
              title="Xem dạng bảng"
            >
              <List size={17} />
            </button>
          </div>
        </div>
      </div>

      {/* 4 Thẻ Thống kê Tổng quan Workers */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div 
          onClick={() => setStatusFilter('all')}
          className={`glass-card rounded-xl p-4 bg-white border cursor-pointer transition-all ${
            statusFilter === 'all' ? 'border-blue-500 ring-2 ring-blue-500/20 shadow-sm' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-500 uppercase font-semibold">Tất cả Worker</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">{totalCount}</div>
            </div>
            <div className="p-2.5 bg-blue-50 rounded-xl text-blue-600">
              <Server size={22} />
            </div>
          </div>
        </div>

        <div 
          onClick={() => setStatusFilter('online')}
          className={`glass-card rounded-xl p-4 bg-white border cursor-pointer transition-all ${
            statusFilter === 'online' ? 'border-emerald-500 ring-2 ring-emerald-500/20 shadow-sm' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-500 uppercase font-semibold">Đang hoạt động</div>
              <div className="text-2xl font-bold text-emerald-600 mt-1">{onlineCount}</div>
            </div>
            <div className="p-2.5 bg-emerald-50 rounded-xl text-emerald-600">
              <Wifi size={22} />
            </div>
          </div>
        </div>

        <div 
          onClick={() => setStatusFilter('offline')}
          className={`glass-card rounded-xl p-4 bg-white border cursor-pointer transition-all ${
            statusFilter === 'offline' ? 'border-rose-500 ring-2 ring-rose-500/20 shadow-sm' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-500 uppercase font-semibold">Ngoại tuyến (Offline)</div>
              <div className="text-2xl font-bold text-rose-600 mt-1">{offlineCount}</div>
            </div>
            <div className="p-2.5 bg-rose-50 rounded-xl text-rose-600">
              <WifiOff size={22} />
            </div>
          </div>
        </div>

        <div 
          onClick={() => setStatusFilter('pending')}
          className={`glass-card rounded-xl p-4 bg-white border cursor-pointer transition-all ${
            statusFilter === 'pending' ? 'border-amber-500 ring-2 ring-amber-500/20 shadow-sm' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-500 uppercase font-semibold">Chờ duyệt</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">{pendingCount}</div>
            </div>
            <div className="p-2.5 bg-amber-50 rounded-xl text-amber-600">
              <ShieldAlert size={22} />
            </div>
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('rejected')}
          className={`glass-card rounded-xl p-4 bg-white border cursor-pointer transition-all ${
            statusFilter === 'rejected' ? 'border-rose-500 ring-2 ring-rose-500/20 shadow-sm' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-slate-500 uppercase font-semibold">Đã từ chối</div>
              <div className="text-2xl font-bold text-rose-600 mt-1">{rejectedCount}</div>
            </div>
            <div className="p-2.5 bg-rose-50 rounded-xl text-rose-600"><X size={22} /></div>
          </div>
        </div>
      </div>

      {/* Thanh công cụ Tìm kiếm & Lọc nhanh */}
      <div className="glass-card rounded-xl p-4 bg-white border border-slate-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Bộ lọc Tabs */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              statusFilter === 'all'
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
            }`}
          >
            Tất cả <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white/20">{totalCount}</span>
          </button>
          <button
            onClick={() => setStatusFilter('online')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              statusFilter === 'online'
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
            Đang hoạt động <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-emerald-200/50">{onlineCount}</span>
          </button>
          <button
            onClick={() => setStatusFilter('offline')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              statusFilter === 'offline'
                ? "bg-rose-600 text-white shadow-sm"
                : "bg-rose-50 text-rose-700 hover:bg-rose-100"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span>
            Ngoại tuyến <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-200/50">{offlineCount}</span>
          </button>
          {pendingCount > 0 && (
            <button
              onClick={() => setStatusFilter('pending')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                statusFilter === 'pending'
                  ? "bg-amber-600 text-white shadow-sm"
                  : "bg-amber-50 text-amber-700 hover:bg-amber-100"
              }`}
            >
              Chờ duyệt <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-amber-200/50">{pendingCount}</span>
            </button>
          )}
          {rejectedCount > 0 && (
            <button
              onClick={() => setStatusFilter('rejected')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
                statusFilter === 'rejected' ? 'bg-rose-600 text-white shadow-sm' : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
            >
              Đã từ chối <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-rose-200/50">{rejectedCount}</span>
            </button>
          )}
        </div>

        {/* Ô Tìm kiếm */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo mã Worker hoặc trạng thái..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-8 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Danh sách Worker */}
      {filteredWorkers.length === 0 ? (
        <div className="glass-card rounded-xl p-12 text-center bg-white border border-slate-200 shadow-sm">
          <Server className="mx-auto h-12 w-12 text-slate-300 mb-3" />
          <h3 className="text-base font-semibold text-slate-800 mb-1">
            {searchQuery || statusFilter !== 'all' ? "Không tìm thấy Worker phù hợp" : "Chưa có Worker nào kết nối"}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery || statusFilter !== 'all'
              ? "Hãy thử thay đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm."
              : "Khởi chạy một worker client để kết nối đến Scheduler tại cổng 9000."}
          </p>
        </div>
      ) : view === 'grid' ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredWorkers.map(worker => (
            <WorkerCard
              key={worker.workerId}
              worker={worker}
              actionLoading={actionLoading[worker.workerId]}
              onApprove={(e) => handleApprove(e, worker.workerId)}
              onReject={(e) => handleReject(e, worker.workerId)}
              onUnapprove={(e) => handleUnapprove(e, worker.workerId)}
              onDelete={(e) => handleDeleteWorker(e, worker.workerId)}
              onClick={() => navigate(`/workers/${encodeURIComponent(worker.workerId)}`)}
            />
          ))}
        </div>
      ) : (
        <div className="glass-card rounded-xl overflow-hidden bg-white border border-slate-200 shadow-sm">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Mã Worker</th>
                <th className="px-6 py-3.5 font-semibold">Trạng thái</th>
                <th className="px-6 py-3.5 font-semibold">Xác nhận</th>
                <th className="px-6 py-3.5 font-semibold">CPU</th>
                <th className="px-6 py-3.5 font-semibold">RAM</th>
                <th className="px-6 py-3.5 font-semibold">Hoạt động cuối</th>
                <th className="px-6 py-3.5 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredWorkers.map((worker) => {
                const isOffline = worker.status === 'OFFLINE';
                const cpuUsage = Number((isOffline ? 0 : worker.cpuUsage) ?? 0);
                const memoryUsage = Number((isOffline ? 0 : worker.memoryUsage) ?? 0);
                const isApproved = worker.approved ?? false;
                const isRejected = worker.rejected ?? false;
                const loading = actionLoading[worker.workerId] ?? false;

                return (
                  <tr
                    key={worker.workerId}
                    className={`hover:bg-slate-50/80 transition-colors cursor-pointer ${
                      isOffline ? 'bg-slate-50/40 text-slate-400' : ''
                    }`}
                    onClick={() => navigate(`/workers/${encodeURIComponent(worker.workerId)}`)}
                  >
                    <td className="px-6 py-4 font-semibold text-slate-900 flex items-center gap-2">
                      <Server size={16} className={isOffline ? "text-slate-400" : "text-blue-500"} />
                      <span>{worker.workerId}</span>
                    </td>
                    <td className="px-6 py-4"><StatusBadge status={worker.status} size="sm" /></td>
                    <td className="px-6 py-4">
                      {isRejected ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200">
                          <X size={12} /> Đã từ chối
                        </span>
                      ) : isApproved ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <ShieldCheck size={12} /> Đã duyệt
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
                          <ShieldAlert size={12} /> Chờ duyệt
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className={`h-full ${getColorByUsage(cpuUsage)}`} style={{ width: `${cpuUsage}%` }}></div>
                        </div>
                        <span className="text-xs font-medium">{cpuUsage.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className={`h-full ${getColorByUsage(memoryUsage)}`} style={{ width: `${memoryUsage}%` }}></div>
                        </div>
                        <span className="text-xs font-medium">{memoryUsage.toFixed(1)}%</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">{getRelativeTime(worker.updatedAt)}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                        {isRejected ? (
                          <button
                            onClick={(e) => handleApprove(e, worker.workerId)}
                            disabled={loading}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors disabled:opacity-50"
                          >
                            {loading ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                            Cho phép lại
                          </button>
                        ) : !isApproved ? (
                          <>
                            <button
                              onClick={(e) => handleApprove(e, worker.workerId)}
                              disabled={loading}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors disabled:opacity-50"
                            >
                              {loading ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                              Phê duyệt
                            </button>
                            <button
                              onClick={(e) => handleReject(e, worker.workerId)}
                              disabled={loading}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-medium transition-colors disabled:opacity-50"
                            >
                              <X size={12} /> Từ chối
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={(e) => handleUnapprove(e, worker.workerId)}
                            disabled={loading}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
                            title="Hủy phê duyệt"
                          >
                            <X size={12} /> Hủy duyệt
                          </button>
                        )}

                        {/* Nút Xóa dành cho Worker ngoại tuyến */}
                        {isOffline && (
                          <button
                            onClick={(e) => handleDeleteWorker(e, worker.workerId)}
                            disabled={loading}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors disabled:opacity-50"
                            title="Xóa Worker khỏi hệ thống"
                          >
                            <Trash2 size={12} /> Xóa
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </motion.div>
  );
}

function WorkerCard({
  worker,
  actionLoading,
  onApprove,
  onReject,
  onUnapprove,
  onDelete,
  onClick
}: {
  worker: any;
  actionLoading?: boolean;
  onApprove: (e: React.MouseEvent) => void;
  onReject: (e: React.MouseEvent) => void;
  onUnapprove: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
  onClick: () => void;
}) {
  const isOffline = worker.status === 'OFFLINE';
  const isRejected = worker.rejected ?? false;
  const cpuUsage = Number((isOffline ? 0 : worker.cpuUsage) ?? 0);
  const memoryUsage = Number((isOffline ? 0 : worker.memoryUsage) ?? 0);
  const cpuCores = worker.cpuCores ?? 0;
  const isApproved = worker.approved ?? false;
  
  return (
    <div
      className={`glass-card rounded-xl p-5 bg-white border transition-all cursor-pointer group flex flex-col justify-between shadow-sm hover:shadow-md ${
        isOffline 
          ? 'border-slate-200 bg-slate-50/50 hover:border-slate-300' 
          : 'border-slate-200 hover:border-blue-500/60'
      }`}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') onClick();
      }}
      tabIndex={0}
      role="link"
      aria-label={`Chi tiết ${worker.workerId}`}
    >
      <div>
        {/* Header thẻ: Tên Worker + Trạng thái */}
        <div className="flex justify-between items-start mb-4 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg transition-colors ${
              isOffline ? 'bg-slate-100 text-slate-400' : 'bg-blue-50 text-blue-600 group-hover:bg-blue-100'
            }`}>
              <Server size={20} />
            </div>
            <div>
              <h3 className={`font-bold text-sm ${isOffline ? 'text-slate-700' : 'text-slate-900'}`}>
                {worker.workerId}
              </h3>
              <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1 font-medium">
                <Clock size={11} /> {getRelativeTime(worker.updatedAt)}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <StatusBadge status={worker.status} size="sm" />
            {isRejected ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                <X size={11} /> Đã từ chối
              </span>
            ) : isApproved ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck size={11} /> Đã duyệt
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
                <ShieldAlert size={11} /> Chờ duyệt
              </span>
            )}
          </div>
        </div>
        
        {/* Chỉ số CPU & RAM */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="space-y-1.5 p-2 rounded-lg bg-slate-50 border border-slate-100">
            <div className="flex justify-between text-[11px] text-slate-500 font-medium">
              <span className="flex items-center gap-1"><Cpu size={12} className="text-slate-400" /> CPU ({cpuCores})</span>
              <span className="font-semibold text-slate-700">{cpuUsage.toFixed(1)}%</span>
            </div>
            <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
              <div className={`h-full ${getColorByUsage(cpuUsage)}`} style={{ width: `${cpuUsage}%` }}></div>
            </div>
          </div>
          <div className="space-y-1.5 p-2 rounded-lg bg-slate-50 border border-slate-100">
            <div className="flex justify-between text-[11px] text-slate-500 font-medium">
              <span className="flex items-center gap-1"><MemoryStick size={12} className="text-slate-400" /> RAM</span>
              <span className="font-semibold text-slate-700">{memoryUsage.toFixed(1)}%</span>
            </div>
            <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
              <div className={`h-full ${getColorByUsage(memoryUsage)}`} style={{ width: `${memoryUsage}%` }}></div>
            </div>
          </div>
        </div>

        {/* Thông số phụ: Trọng số & Kết nối */}
        <div className="grid grid-cols-2 gap-2 text-xs text-slate-500">
          <div className="p-2 bg-slate-50 rounded-lg border border-slate-100 flex justify-between">
            <span>Trọng số (Weight):</span>
            <span className="font-bold text-slate-800">{worker.weight}</span>
          </div>
          <div className="p-2 bg-slate-50 rounded-lg border border-slate-100 flex justify-between">
            <span>Kết nối:</span>
            <span className={`font-bold ${isOffline ? 'text-rose-600' : 'text-emerald-600'}`}>
              {isOffline ? 'OFFLINE' : 'ONLINE'}
            </span>
          </div>
        </div>
      </div>

      {/* Thao tác phê duyệt / xóa */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between" onClick={(e) => e.stopPropagation()}>
        {isOffline ? (
          <>
            {isApproved ? (
              <button
                onClick={onUnapprove}
                disabled={actionLoading}
                className="text-xs text-slate-400 hover:text-amber-600 transition-colors flex items-center gap-1 py-1 px-2 rounded hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={12} /> Hủy duyệt
              </button>
            ) : (
              <span className="text-xs text-slate-400 italic">Không hoạt động</span>
            )}

            {/* Nút Xóa dành riêng cho Node Offline */}
            <button
              onClick={onDelete}
              disabled={actionLoading}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors disabled:opacity-50"
              title="Xóa node này khỏi danh sách quản lý"
            >
              {actionLoading ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />}
              Xóa Worker
            </button>
          </>
        ) : isRejected ? (
          <button
            onClick={onApprove}
            disabled={actionLoading}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors disabled:opacity-50"
          >
            {actionLoading ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
            Cho phép lại
          </button>
        ) : !isApproved ? (
          <div className="flex gap-2 w-full">
            <button
              onClick={onApprove}
              disabled={actionLoading}
              className="flex-1 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium transition-colors shadow-sm disabled:opacity-50"
            >
              {actionLoading ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
              Phê duyệt
            </button>
            <button
              onClick={onReject}
              disabled={actionLoading}
              className="flex items-center justify-center gap-1 py-1.5 px-3 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 text-xs font-medium transition-colors disabled:opacity-50"
            >
              <X size={13} /> Từ chối
            </button>
          </div>
        ) : (
          <div className="flex justify-between items-center w-full">
            <span className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Sẵn sàng nhận việc
            </span>
            <button
              onClick={onUnapprove}
              disabled={actionLoading}
              className="text-xs text-slate-400 hover:text-red-500 transition-colors flex items-center gap-1 py-1 px-2 rounded hover:bg-slate-100 disabled:opacity-50"
              title="Hủy phê duyệt"
            >
              <X size={12} /> Hủy duyệt
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function getColorByUsage(usage: number) {
  if (usage > 85) return 'bg-rose-500';
  if (usage > 60) return 'bg-amber-500';
  return 'bg-emerald-500';
}
