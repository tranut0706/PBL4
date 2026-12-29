import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Search,
  Server,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  Activity,
  Zap,
  ListFilter
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTasks, useTaskAttempts } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRelativeTime } from '@/utils';

export default function HistoryPage() {
  const { data: tasks, isLoading: tasksLoading } = useTasks();
  const { data: attempts } = useTaskAttempts();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'COMPLETED' | 'FAILED' | 'RETRIES'>('ALL');

  // Thống kê dựa trên Tasks và Attempts thực tế
  const totalTasks = tasks?.length ?? 0;
  const completedTasks = tasks?.filter(t => t.status === 'COMPLETED').length ?? 0;
  const failedTasks = tasks?.filter(t => t.status === 'FAILED').length ?? 0;
  const retriedTasks = tasks?.filter(t => t.retryCount > 0).length ?? 0;

  // Bản đồ đếm số attempt cho mỗi task để hiển thị số lần chạy
  const attemptsCountMap = (attempts ?? []).reduce<Record<string, number>>((acc, att) => {
    const taskId = att.task?.taskId;
    if (taskId) {
      acc[taskId] = (acc[taskId] || 0) + 1;
    }
    return acc;
  }, {});

  // Lọc và sắp xếp tasks (mỗi Task chỉ xuất hiện đúng 1 dòng)
  const filteredTasks = (tasks ?? [])
    .filter(t => {
      // Filter status
      if (statusFilter === 'COMPLETED' && t.status !== 'COMPLETED') return false;
      if (statusFilter === 'FAILED' && t.status !== 'FAILED') return false;
      if (statusFilter === 'RETRIES' && t.retryCount <= 0) return false;

      // Filter search
      const term = searchTerm.toLowerCase();
      const matchTaskId = t.taskId.toLowerCase().includes(term);
      const matchJob = t.job?.jobId?.toLowerCase().includes(term);
      const matchWorker = t.workerId?.toLowerCase().includes(term);
      const matchStatus = t.status.toLowerCase().includes(term);
      const matchType = t.type.toLowerCase().includes(term);
      return !searchTerm || matchTaskId || matchJob || matchWorker || matchStatus || matchType;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Clock className="text-blue-600 h-7 w-7" />
            Execution History & Audit Trail
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Theo dõi nhật ký kiểm toán theo từng Task. Nhấp vào Task để xem toàn bộ luồng chạy Terminal và các lần thử lại (Attempts).
          </p>
        </div>
      </div>

      {/* 4 Thẻ Thống kê Kiểm toán */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-card rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-gray-500 uppercase font-medium">Tổng tác vụ (Tasks)</div>
            <div className="text-2xl font-bold text-gray-900 mt-1">{totalTasks}</div>
          </div>
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
            <Layers size={22} />
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-gray-500 uppercase font-medium">Thành công (Completed)</div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">
              {completedTasks}
              <span className="text-xs text-gray-400 font-normal ml-1.5">
                ({totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0}%)
              </span>
            </div>
          </div>
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
            <CheckCircle2 size={22} />
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-gray-500 uppercase font-medium">Thất bại (Failed)</div>
            <div className="text-2xl font-bold text-rose-600 mt-1">
              {failedTasks}
              <span className="text-xs text-gray-400 font-normal ml-1.5">
                ({totalTasks > 0 ? Math.round((failedTasks / totalTasks) * 100) : 0}%)
              </span>
            </div>
          </div>
          <div className="p-3 bg-rose-50 rounded-xl text-rose-600">
            <AlertTriangle size={22} />
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-gray-500 uppercase font-medium">Có thử lại (Retried)</div>
            <div className="text-2xl font-bold text-amber-600 mt-1 flex items-center gap-1.5">
              <RefreshCw size={18} className="text-amber-500 shrink-0" />
              {retriedTasks}
            </div>
          </div>
          <div className="p-3 bg-amber-50 rounded-xl text-amber-600">
            <Activity size={22} />
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="glass-card rounded-xl p-6 flex flex-col gap-4">
        {/* Filter and Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          {/* Status Filter Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200 w-fit">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                statusFilter === 'ALL'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả ({totalTasks})
            </button>

            <button
              onClick={() => setStatusFilter('COMPLETED')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1 ${
                statusFilter === 'COMPLETED'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-emerald-600'
              }`}
            >
              <CheckCircle2 size={12} /> Thành công ({completedTasks})
            </button>

            <button
              onClick={() => setStatusFilter('FAILED')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1 ${
                statusFilter === 'FAILED'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-rose-600'
              }`}
            >
              <AlertTriangle size={12} /> Thất bại ({failedTasks})
            </button>

            <button
              onClick={() => setStatusFilter('RETRIES')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-1 ${
                statusFilter === 'RETRIES'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-amber-600'
              }`}
              title="Xem các task đã có phát sinh lượt retry"
            >
              <RefreshCw size={12} /> Có thử lại ({retriedTasks})
            </button>
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm Task ID, Job hoặc Worker..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-4 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
        </div>

        {/* Table Content */}
        {tasksLoading ? (
          <div className="text-center py-12 text-slate-500">Đang tải danh sách tác vụ...</div>
        ) : filteredTasks.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            <ListFilter className="h-10 w-10 text-slate-300 mx-auto mb-2" />
            Chưa tìm thấy tác vụ nào phù hợp bộ lọc.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
                <tr>
                  <th className="px-4 py-3 font-semibold">Task ID</th>
                  <th className="px-4 py-3 font-semibold">Loại</th>
                  <th className="px-4 py-3 font-semibold">Worker thực thi</th>
                  <th className="px-4 py-3 font-semibold">Trạng thái</th>
                  <th className="px-4 py-3 font-semibold">Tổng số lần chạy</th>
                  <th className="px-4 py-3 font-semibold">Số lần Retry</th>
                  <th className="px-4 py-3 font-semibold text-right">Khởi tạo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTasks.map((t) => {
                  const runsCount = attemptsCountMap[t.taskId] || (t.retryCount > 0 ? t.retryCount + 1 : 1);
                  const hasRetried = t.retryCount > 0;

                  return (
                    <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                      {/* Task ID -> Click to View History Trace */}
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/history/${t.taskId}`}
                          className="font-semibold text-blue-600 hover:text-blue-800 hover:underline transition-colors flex items-center gap-1.5"
                        >
                          <Zap size={14} className="text-purple-600" />
                          {t.taskId}
                        </Link>
                        {t.job?.jobId && (
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Job: <span className="text-slate-600 font-medium">{t.job.jobId}</span>
                          </div>
                        )}
                      </td>

                      {/* Type */}
                      <td className="px-4 py-3.5">
                        <span className="text-xs px-2 py-0.5 rounded font-mono font-semibold bg-purple-100 text-purple-700 border border-purple-200">
                          {t.type}
                        </span>
                      </td>

                      {/* Worker */}
                      <td className="px-4 py-3.5">
                        {t.workerId ? (
                          <Link
                            to={`/workers/${encodeURIComponent(t.workerId)}`}
                            className="inline-flex items-center gap-1.5 text-slate-700 hover:text-blue-600 transition-colors font-medium text-xs font-mono"
                          >
                            <Server size={13} className="text-blue-500 shrink-0" />
                            {t.workerId}
                          </Link>
                        ) : (
                          <span className="text-slate-400 italic text-xs">Chưa gán</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3.5">
                        <StatusBadge status={t.status} size="sm" />
                      </td>

                      {/* Total Attempts / Runs Count */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <Link
                          to={`/history/${t.taskId}`}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors"
                        >
                          {runsCount} lượt chạy
                        </Link>
                      </td>

                      {/* Retries */}
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {hasRetried ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <RefreshCw size={11} className="text-amber-600" />
                            {t.retryCount} / {t.maxRetries} lần
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">
                            0 / {t.maxRetries}
                          </span>
                        )}
                      </td>

                      {/* Created */}
                      <td className="px-4 py-3.5 text-right text-xs text-slate-500 whitespace-nowrap">
                        {getRelativeTime(t.createdAt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
}
