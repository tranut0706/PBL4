import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Server,
  CheckCircle2,
  XCircle,
  Zap,
  Layers,
  AlertCircle,
} from 'lucide-react';
import { useTask, useTaskResults, useCancelTask } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRelativeTime } from '@/utils';

export default function TaskDetailPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const cancelTaskMutation = useCancelTask();

  const { data: task, isLoading: taskLoading } = useTask(taskId);
  const { data: results, isLoading: resultsLoading } = useTaskResults(taskId);

  const handleCancel = () => {
    if (!taskId) return;
    if (confirm(`Bạn có chắc chắn muốn HỦY task ${taskId}?`)) {
      cancelTaskMutation.mutate(taskId, {
        onSuccess: () => alert(`Đã gửi yêu cầu hủy task ${taskId}`),
        onError: (err: any) => alert('Không thể hủy: ' + (err.response?.data || err.message))
      });
    }
  };

  if (taskLoading) return <div className="p-8 text-slate-500">Đang tải thông tin task...</div>;
  if (!task) return <div className="p-8 text-rose-500">Không tìm thấy task</div>;

  const latestResult = results && results.length > 0 ? results[0] : null;

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-none space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors shadow-sm"
            aria-label="Back"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <Zap size={22} className="text-purple-600" />
              <h1 className="text-2xl font-bold text-slate-900">Task: {task.taskId}</h1>
              <StatusBadge status={task.status} />
              <span className="text-xs px-2 py-0.5 rounded font-mono font-semibold bg-purple-100 text-purple-700 border border-purple-200">
                {task.type}
              </span>
            </div>
            {task.job?.jobId && (
              <p className="text-xs text-slate-500 mt-1">
                Thuộc về Job: <Link to={`/jobs/${task.job.jobId}`} className="text-blue-600 hover:underline font-semibold">{task.job.jobId}</Link>
              </p>
            )}
          </div>
        </div>

        {['PENDING', 'ASSIGNED', 'RUNNING', 'SCHEDULED'].includes(task.status) && (
          <button
            onClick={handleCancel}
            disabled={cancelTaskMutation.isPending}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-600 rounded-lg text-xs font-semibold transition-colors shadow-sm self-start sm:self-auto"
          >
            <XCircle size={15} />
            {cancelTaskMutation.isPending ? 'Đang hủy...' : 'Hủy tác vụ'}
          </button>
        )}
      </div>

      <div className="space-y-5">
      {/* Task Info */}
      <div className="glass-card rounded-xl p-6 border border-slate-200 bg-white shadow-sm space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 border-b border-slate-200 pb-2.5 flex items-center gap-2">
          <Layers size={16} className="text-blue-600" /> Thông tin Tác vụ
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
          {[
            { label: 'Mã Job', value: task.job?.jobId ? <Link to={`/jobs/${task.job.jobId}`} className="text-blue-600 hover:underline font-bold">{task.job.jobId}</Link> : <span className="text-slate-400 italic">Độc lập</span> },
            { label: 'Loại tác vụ', value: <span className="text-purple-700 font-bold font-mono">{task.type}</span> },
            { label: 'Worker thực thi', value: task.workerId ? <Link to={`/workers/${task.workerId}`} className="text-blue-600 hover:underline flex items-center gap-1 font-bold"><Server size={12} />{task.workerId}</Link> : <span className="text-slate-400 italic">Chưa gán</span> },
            { label: 'Số lần Thử lại', value: <span className={task.retryCount > 0 ? 'text-amber-600 font-bold' : 'text-slate-700 font-semibold'}>{task.retryCount} / {task.maxRetries}</span> },
            { label: 'Thời điểm tạo', value: <span className="text-slate-700 font-semibold">{getRelativeTime(task.createdAt)}</span> },
            { label: 'Hoàn thành', value: <span className="text-slate-700 font-semibold">{getRelativeTime(task.updatedAt)}</span> },
          ].map(({ label, value }) => (
            <div key={label} className="flex justify-between items-center py-2 border-b border-slate-100">
              <span className="text-slate-500 font-medium">{label}</span>
              <span>{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Task Results */}
      <div className="glass-card rounded-xl p-6 border border-slate-200 bg-white shadow-sm space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-600" /> Kết quả Đầu ra của Tác vụ
          </h3>
          <span className="text-xs text-slate-400">Dữ liệu ghi nhận từ Worker trả về</span>
        </div>

        {resultsLoading ? (
          <div className="text-slate-500 text-sm py-6 text-center">Đang tải kết quả...</div>
        ) : latestResult ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <StatusBadge status={latestResult.status} size="sm" />
                <span className="text-xs text-slate-500">
                  Worker thực thi: <strong className="text-blue-600 font-mono">{latestResult.worker?.workerId || task.workerId || '—'}</strong>
                </span>
              </div>
              <span className="text-xs text-slate-400">{getRelativeTime(latestResult.createdAt)}</span>
            </div>

            {latestResult.errorMessage && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{latestResult.errorMessage}</span>
              </div>
            )}

            {latestResult.result && (() => {
              try {
                const parsed = JSON.parse(latestResult.result);
                const taskType = String(parsed.type || task.type || '').toUpperCase();

                if (taskType === 'IO') {
                  const fileSizeKB = Number(parsed.fileSizeKB || 0);
                  const bytesWritten = Number(parsed.bytesWritten || 0);
                  const bytesRead = Number(parsed.bytesRead || 0);
                  const executionTimeMs = Number(parsed.executionTimeMs || 0);

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200">
                        <div className="text-xs font-semibold text-blue-700 uppercase tracking-wider mb-1">Dung lượng tệp</div>
                        <div className="text-lg font-bold text-blue-900 font-mono">
                          {fileSizeKB.toLocaleString()} KB <span className="text-xs font-normal text-blue-600">(~{(fileSizeKB / 1024).toFixed(1)} MB)</span>
                        </div>
                        <div className="text-[11px] text-blue-600 mt-1">Đã ghi: {bytesWritten.toLocaleString()} B · Đọc: {bytesRead.toLocaleString()} B</div>
                      </div>

                      <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200">
                        <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-1">Kiểm tra tính toàn vẹn</div>
                        <div className="text-lg font-bold text-emerald-900 font-mono flex items-center gap-1.5">
                          {bytesWritten === bytesRead && bytesWritten > 0 ? (
                            <>
                              <span className="text-emerald-600">✓</span> Khớp 100%
                            </>
                          ) : (
                            <span className="text-amber-600">Đang ghi nhận</span>
                          )}
                        </div>
                        <div className="text-[11px] text-emerald-600 mt-1">Đọc & ghi đĩa hoàn tất, không mất dữ liệu</div>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Thời gian thực thi</div>
                        <div className="text-lg font-bold text-slate-800 font-mono">
                          {executionTimeMs} ms <span className="text-xs font-normal text-slate-500">({(executionTimeMs / 1000).toFixed(2)}s)</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">Tổng thời gian Worker xử lý tệp</div>
                      </div>
                    </div>
                  );
                }

                if (taskType === 'CPU') {
                  const primeCount = Number(parsed.primeCount || 0);
                  const limit = Number(parsed.limit || 0);
                  const executionTimeMs = Number(parsed.executionTimeMs || 0);

                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200">
                        <div className="text-xs font-semibold text-purple-700 uppercase tracking-wider mb-1">Số nguyên tố tìm thấy</div>
                        <div className="text-xl font-bold text-purple-900 font-mono">
                          {primeCount.toLocaleString()}
                        </div>
                        <div className="text-[11px] text-purple-600 mt-1">Tổng số nguyên tố trong phạm vi</div>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                        <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider mb-1">Phạm vi tính toán (Limit)</div>
                        <div className="text-xl font-bold text-slate-800 font-mono">
                          {limit.toLocaleString()}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">Duyệt từ 2 đến {limit.toLocaleString()}</div>
                      </div>

                      <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200">
                        <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wider mb-1">Thời gian tính toán</div>
                        <div className="text-xl font-bold text-emerald-900 font-mono">
                          {executionTimeMs} ms <span className="text-xs font-normal text-emerald-600">({(executionTimeMs / 1000).toFixed(2)}s)</span>
                        </div>
                        <div className="text-[11px] text-emerald-600 mt-1">Thời gian Worker chạy thuật toán</div>
                      </div>
                    </div>
                  );
                }

                // Dành cho FAIL hoặc dạng khác
                return (
                  <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 p-4 font-mono text-xs text-slate-800">
                    <pre>{JSON.stringify(parsed, null, 2)}</pre>
                  </div>
                );
              } catch {
                return (
                  <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg font-mono text-xs text-slate-700 overflow-x-auto select-all">
                    {latestResult.result}
                  </div>
                );
              }
            })()}
          </div>
        ) : (
          <div className="text-slate-400 text-sm py-6 text-center">
            {task.status === 'COMPLETED' ? 'Chưa có bản ghi kết quả trong cơ sở dữ liệu.' : 'Tác vụ chưa hoàn thành, chưa có kết quả đầu ra.'}
          </div>
        )}
      </div>
      </div>
    </motion.div>
  );
}
