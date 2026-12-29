import { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Briefcase,
  Clock,
  Layers,
  Server,
  Zap,
  Activity,
  Eye,
  Play
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useJob, useTasks, useStartJob } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRelativeTime } from '@/utils';

function formatDuration(startStr?: string, endStr?: string | null, status?: string) {
  if (!startStr) return '-';
  const start = new Date(startStr).getTime();
  const end = endStr ? new Date(endStr).getTime() : (status === 'RUNNING' ? Date.now() : null);
  if (!end) return '-';
  const diffMs = Math.max(0, end - start);
  if (diffMs < 1000) return `${diffMs}ms`;
  if (diffMs < 60000) return `${(diffMs / 1000).toFixed(1)}s`;
  const mins = Math.floor(diffMs / 60000);
  const secs = Math.floor((diffMs % 60000) / 1000);
  return `${mins}m ${secs}s`;
}

export default function JobDetailPage() {
  const [selectedWorker, setSelectedWorker] = useState<string | null>(null);
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const startJobMutation = useStartJob();
  const { data: job, isLoading: jobLoading, isError } = useJob(jobId);
  const { data: tasks } = useTasks();

  if (jobLoading) return <div className="p-8 text-gray-400">Đang tải thông tin Job...</div>;
  if (isError || !job) return <div className="p-8 text-red-400">Không tìm thấy Job</div>;

  const jobTasks = (tasks?.filter(task => task.job?.jobId === job.jobId) ?? [])
    .sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      if (dateB !== dateA) return dateB - dateA;
      return (b.id ?? 0) - (a.id ?? 0);
    });
  const totalTasks = job.taskCount ?? (jobTasks.length > 0 ? jobTasks.length : 1);
  const completed = jobTasks.filter(task => task.status === 'COMPLETED').length;
  const running = jobTasks.filter(task => task.status === 'RUNNING' || task.status === 'ASSIGNED').length;
  const failed = jobTasks.filter(task => task.status === 'FAILED').length;
  const progressPct = totalTasks > 0 ? Math.round((completed / totalTasks) * 100) : 0;

  // Lấy danh sách các worker tham gia và đếm số task mỗi worker đã làm
  const workerTaskCounts = jobTasks.reduce<Record<string, number>>((acc, t) => {
    if (t.workerId) {
      acc[t.workerId] = (acc[t.workerId] || 0) + 1;
    }
    return acc;
  }, {});

  const participatingWorkers = Object.entries(workerTaskCounts);
  const displayedTasks = selectedWorker
    ? jobTasks.filter(task => task.workerId === selectedWorker)
    : jobTasks;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-none space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg border border-white/10 text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
            aria-label="Back"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <Briefcase className="text-blue-400" size={24} />
              <h1 className="text-2xl font-bold text-white">{job.jobId}</h1>
              <StatusBadge status={job.status} />
              <span className="text-xs px-2 py-0.5 rounded font-medium bg-purple-500/10 text-purple-400 border border-purple-500/20">
                {job.type}
              </span>
              {job.priority && (
                <span className="text-xs px-2 py-0.5 rounded font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  {job.priority}
                </span>
              )}
            </div>
            {job.name && (
              <p className="text-sm text-gray-400 mt-1">{job.name}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {(job.status === 'PENDING' || job.status === 'SCHEDULED') && (
            <button
              onClick={() => startJobMutation.mutate(job.id)}
              disabled={startJobMutation.isPending}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              <Play size={14} className="fill-white" />
              {startJobMutation.isPending ? 'Đang khởi chạy...' : 'Chạy Job ngay'}
            </button>
          )}

          <div className="text-xs text-gray-400 flex items-center gap-4 sm:self-center">
            <div>Tạo: <span className="text-gray-300 font-medium">{getRelativeTime(job.createdAt)}</span></div>
            {job.completedAt && (
              <div>Xong: <span className="text-gray-300 font-medium">{getRelativeTime(job.completedAt)}</span></div>
            )}
          </div>
        </div>
      </div>

      {/* 4 Thẻ Thống kê Tinh gọn & Chính xác */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Tiến độ Tasks */}
        <div className="glass-card rounded-xl p-5">
          <div className="flex items-center justify-between text-gray-400 text-xs uppercase font-medium">
            <span className="flex items-center gap-1.5"><Layers size={14} className="text-purple-400" /> Tiến độ hoàn thành</span>
            <span className={progressPct === 100 ? 'text-emerald-400 font-bold' : 'text-blue-400 font-bold'}>{progressPct}%</span>
          </div>
          <div className="mt-2 text-xl font-bold text-white">
            {completed} / {totalTasks} <span className="text-xs font-normal text-gray-400">tasks</span>
          </div>
          <div className="mt-3 h-1.5 bg-gray-800 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${progressPct === 100 ? 'bg-emerald-500' : 'bg-blue-500'}`}
              style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
            />
          </div>
        </div>

        {/* Thời gian thực thi */}
        <div className="glass-card rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-gray-400 text-xs uppercase font-medium">
            <Clock size={14} className="text-blue-400" /> Thời gian xử lý
          </div>
          <div className="text-xl font-bold text-white font-mono mt-2">
            {formatDuration(job.createdAt, job.completedAt, job.status)}
          </div>
          <div className="text-[11px] text-gray-500 mt-2">
            {job.status === 'RUNNING' ? 'Đang thực thi...' : 'Tổng thời gian chạy'}
          </div>
        </div>

        {/* Trạng thái các task con */}
        <div className="glass-card rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-gray-400 text-xs uppercase font-medium">
            <Activity size={14} className="text-amber-400" /> Phân bổ Tasks
          </div>
          <div className="flex items-center gap-3 text-sm mt-2">
            <span className="text-emerald-400 font-semibold">{completed} xong</span>
            {running > 0 && <span className="text-blue-400 font-semibold">{running} đang chạy</span>}
            {failed > 0 && <span className="text-rose-400 font-semibold">{failed} lỗi</span>}
          </div>
          <div className="text-[11px] text-gray-500 mt-2">
            Loại tác vụ: {job.type}
          </div>
        </div>

        {/* Workers tham gia & Số task mỗi worker làm */}
        <div className="glass-card rounded-xl p-5 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-gray-400 text-xs uppercase font-medium">
            <Server size={14} className="text-emerald-400" /> Workers tham gia ({participatingWorkers.length} nodes)
          </div>
          <div className="mt-2 space-y-1.5 max-h-24 overflow-y-auto custom-scrollbar pr-1">
            {participatingWorkers.length > 0 ? (
              participatingWorkers.map(([workerId, count]) => (
                <div key={workerId} className="flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-700 font-semibold truncate max-w-[120px]">{workerId}:</span>
                  <button
                    type="button"
                    aria-pressed={selectedWorker === workerId}
                    title={`Hiển thị task của ${workerId}`}
                    onClick={() => setSelectedWorker(current => current === workerId ? null : workerId)}
                    className={`px-2 py-0.5 rounded-full font-bold border transition-colors ${
                      selectedWorker === workerId
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                    }`}
                  >
                    {count} tasks
                  </button>
                </div>
              ))
            ) : (
              <div className="text-xs text-gray-400 italic">Chưa có worker nào nhận task</div>
            )}
          </div>
          <div className="text-[11px] text-gray-400 mt-2 border-t border-slate-100 pt-1.5 flex justify-between">
            <span>Tổng tasks phân bổ:</span>
            <span className="font-bold text-slate-700">{jobTasks.filter(t => t.workerId).length} / {totalTasks}</span>
          </div>
        </div>
      </div>

      {/* Bảng Danh sách Task của Job */}
      <div className="glass-card rounded-xl overflow-hidden">
        <div className="p-5 border-b border-white/5 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">
              Danh sách Task con ({displayedTasks.length}{selectedWorker ? ` / ${jobTasks.length}` : ''})
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {selectedWorker
                ? `Đang hiển thị các task do Worker ${selectedWorker} thực hiện.`
                : 'Các tác vụ độc lập được phân phối tới Worker để xử lý song song.'}
            </p>
          </div>
          {selectedWorker && (
            <button
              type="button"
              onClick={() => setSelectedWorker(null)}
              className="text-xs font-medium text-blue-600 hover:text-blue-800"
            >
              Bỏ lọc Worker
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-400">
            <thead className="bg-black/20 text-xs uppercase text-gray-500 border-b border-white/5">
              <tr>
                <th className="px-5 py-3.5 font-medium">Task ID</th>
                <th className="px-5 py-3.5 font-medium">Loại</th>
                <th className="px-5 py-3.5 font-medium">Worker thực thi</th>
                <th className="px-5 py-3.5 font-medium">Trạng thái</th>
                <th className="px-5 py-3.5 font-medium">Lần thử lại (Retries)</th>
                <th className="px-5 py-3.5 font-medium">Hoàn thành</th>
                <th className="px-5 py-3.5 font-medium text-right">Chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {displayedTasks.map(task => (
                <tr
                  key={task.taskId}
                  className="hover:bg-white/5 transition-colors cursor-pointer"
                  onClick={() => navigate(`/tasks/${encodeURIComponent(task.taskId)}`)}
                >
                  {/* Task ID */}
                  <td className="px-5 py-3.5 font-medium text-white">
                    <span className="text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1.5">
                      <Zap size={13} className="text-purple-400" />
                      {task.taskId}
                    </span>
                  </td>

                  {/* Type */}
                  <td className="px-5 py-3.5 text-gray-300 font-mono text-xs">
                    {task.type}
                  </td>

                  {/* Worker executing */}
                  <td className="px-5 py-3.5">
                    {task.workerId ? (
                      <Link
                        to={`/workers/${encodeURIComponent(task.workerId)}`}
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1.5 text-white hover:text-blue-400 transition-colors"
                      >
                        <Server size={13} className="text-blue-400" />
                        <span className="font-medium">{task.workerId}</span>
                      </Link>
                    ) : (
                      <span className="text-gray-600 italic text-xs">-</span>
                    )}
                  </td>

                  {/* Status */}
                  <td className="px-5 py-3.5">
                    <StatusBadge status={task.status} size="sm" />
                  </td>

                  {/* Retries */}
                  <td className="px-5 py-3.5 text-gray-400 text-xs">
                    {task.retryCount} / {task.maxRetries}
                  </td>

                  {/* Updated */}
                  <td className="px-5 py-3.5 text-gray-400 text-xs whitespace-nowrap">
                    {getRelativeTime(task.updatedAt)}
                  </td>

                  {/* Action */}
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/tasks/${encodeURIComponent(task.taskId)}`);
                      }}
                      className="p-1.5 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10 rounded transition-colors"
                      title="Xem chi tiết Task"
                    >
                      <Eye size={15} />
                    </button>
                  </td>
                </tr>
              ))}
              {displayedTasks.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-gray-500">
                    {selectedWorker ? `Worker ${selectedWorker} chưa có task nào trong Job này.` : 'Chưa có task nào được tạo cho Job này.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
