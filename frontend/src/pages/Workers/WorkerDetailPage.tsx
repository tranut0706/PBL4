import { useState, useRef, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Activity,
  Clock,
  Cpu,
  MemoryStick,
  Server,
  Weight,
  ListTodo,
  ShieldCheck,
  ShieldAlert,
  Check,
  X,
  Loader2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Timer,
  Briefcase,
  Terminal,
  ArrowDown,
  RotateCcw,
  Search,
  Wifi,
  WifiOff,
  Copy
} from 'lucide-react';
import { useWorker, useWorkerAttempts, useTasks } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRelativeTime } from '@/utils';
import { workerApi } from '@/api/workerApi';
import { useQueryClient } from '@tanstack/react-query';

function formatDuration(startStr?: string | null, endStr?: string | null) {
  if (!startStr || !endStr) return '-';
  const start = new Date(startStr).getTime();
  const end = new Date(endStr).getTime();
  const diffMs = Math.max(0, end - start);
  if (diffMs < 1000) return `${diffMs}ms`;
  if (diffMs < 60000) return `${(diffMs / 1000).toFixed(1)}s`;
  return `${Math.floor(diffMs / 60000)}m ${Math.floor((diffMs % 60000) / 1000)}s`;
}

export default function WorkerDetailPage() {
  const { workerId } = useParams<{ workerId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: worker, isLoading, isError } = useWorker(workerId);
  const { data: attempts, isLoading: attemptsLoading } = useWorkerAttempts(workerId);
  const { data: allTasks } = useTasks();

  const [actionLoading, setActionLoading] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<'overview' | 'logs' | 'jobs' | 'history'>('overview');

  if (isLoading) return <div className="p-8 text-slate-500 text-center">Đang tải thông tin worker...</div>;
  if (isError || !worker) return <div className="p-8 text-rose-500 text-center">Không tìm thấy Worker</div>;

  const isOffline = worker.status === 'OFFLINE';
  const cpuUsage = Number((isOffline ? 0 : worker.cpuUsage) ?? 0);
  const memoryUsage = Number((isOffline ? 0 : worker.memoryUsage) ?? 0);
  const isApproved = worker.approved !== false;
  const isRejected = worker.rejected === true;

  // Lọc các task hiện đang được gán cho worker này từ DB
  const assignedTasks = (allTasks ?? []).filter(t => t.workerId === worker.workerId);

  // Thống kê lịch sử thực thi của worker
  const totalAttempts = attempts?.length ?? 0;
  const completedAttempts = attempts?.filter(a => a.status === 'COMPLETED').length ?? 0;
  const failedAttempts = attempts?.filter(a => a.status === 'FAILED').length ?? 0;
  const successRate = totalAttempts > 0 ? Math.round((completedAttempts / totalAttempts) * 100) : 0;

  // Đếm số lượng Task duy nhất mà worker này đã tham gia xử lý
  const uniqueTaskIds = new Set<string>();
  (attempts ?? []).forEach(a => {
    if (a.task?.taskId) uniqueTaskIds.add(a.task.taskId);
  });
  assignedTasks.forEach(t => uniqueTaskIds.add(t.taskId));
  const totalTasksWorked = uniqueTaskIds.size;

  // Thống kê phân bổ theo Job: Worker đã tham gia những Job nào và đã làm bao nhiêu task cho mỗi Job
  interface JobStats {
    jobId: string;
    jobName?: string;
    totalTasks: number;
    completedTasks: number;
    failedTasks: number;
  }
  const jobMap: Record<string, JobStats> = {};

  (attempts ?? []).forEach(a => {
    const jId = a.task?.job?.jobId;
    if (jId) {
      if (!jobMap[jId]) {
        jobMap[jId] = {
          jobId: jId,
          jobName: a.task?.job?.name,
          totalTasks: 0,
          completedTasks: 0,
          failedTasks: 0,
        };
      }
    }
  });

  assignedTasks.forEach(t => {
    const jId = t.job?.jobId;
    if (jId) {
      if (!jobMap[jId]) {
        jobMap[jId] = {
          jobId: jId,
          jobName: t.job?.name,
          totalTasks: 0,
          completedTasks: 0,
          failedTasks: 0,
        };
      }
    }
  });

  // Đếm số task riêng biệt của từng Job mà worker này xử lý
  Object.keys(jobMap).forEach(jId => {
    const tasksOfJob = (allTasks ?? []).filter(t => t.job?.jobId === jId);
    const workerTasksOfJob = tasksOfJob.filter(t => uniqueTaskIds.has(t.taskId));
    jobMap[jId].totalTasks = workerTasksOfJob.length;
    jobMap[jId].completedTasks = workerTasksOfJob.filter(t => t.status === 'COMPLETED').length;
    jobMap[jId].failedTasks = workerTasksOfJob.filter(t => t.status === 'FAILED').length;
  });

  const workerJobs = Object.values(jobMap);

  const handleApprove = async () => {
    try {
      setActionLoading(true);
      await workerApi.approveWorker(worker.workerId);
      await queryClient.invalidateQueries({ queryKey: ['worker', worker.workerId] });
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
    } catch (err) {
      console.error('Lỗi phê duyệt worker:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnapprove = async () => {
    try {
      setActionLoading(true);
      await workerApi.unapproveWorker(worker.workerId);
      await queryClient.invalidateQueries({ queryKey: ['worker', worker.workerId] });
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
      setActionNotice(`Đã hủy duyệt Worker ${worker.workerId}. Worker hiện đang chờ duyệt.`);
    } catch (err) {
      console.error('Lỗi hủy phê duyệt worker:', err);
      alert('Không thể hủy phê duyệt Worker. Vui lòng thử lại.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa Worker "${worker.workerId}" khỏi hệ thống không?`)) {
      return;
    }
    try {
      setActionLoading(true);
      await workerApi.deleteWorker(worker.workerId);
      await queryClient.invalidateQueries({ queryKey: ['workers'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      navigate('/workers');
    } catch (err) {
      console.error('Lỗi khi xóa worker:', err);
      alert('Không thể xóa Worker. Vui lòng thử lại!');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-none space-y-6">
      {actionNotice && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{actionNotice}</span>
          <button onClick={() => setActionNotice(null)} className="rounded p-1 hover:bg-emerald-100" aria-label="Đóng thông báo">
            <X size={15} />
          </button>
        </div>
      )}
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="p-2 bg-white border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors shadow-sm"
            aria-label="Back"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <Server className="text-blue-600" size={24} />
              <h1 className="text-2xl font-bold text-slate-900">{worker.workerId}</h1>
              <StatusBadge status={worker.status} />
              {isRejected ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                  <X size={13} /> Đã từ chối
                </span>
              ) : isApproved ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck size={13} /> Đã phê duyệt
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
                  <ShieldAlert size={13} /> Chờ Admin duyệt
                </span>
              )}
            </div>
            <p className="text-slate-500 text-xs mt-1">Chọn mục bên dưới để xem riêng thông tin và hoạt động của Worker.</p>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex items-center gap-2">
          {!isApproved ? (
            <button
              onClick={handleApprove}
              disabled={actionLoading}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
            >
              {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              {isRejected ? 'Cho phép lại Worker' : 'Phê duyệt Worker'}
            </button>
          ) : (
            <button
              onClick={handleUnapprove}
              disabled={actionLoading}
              className="flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
            >
              {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />}
              Hủy phê duyệt
            </button>
          )}

          {isOffline && (
            <button
              onClick={handleDelete}
              disabled={actionLoading}
              className="flex items-center gap-1.5 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 text-xs font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50"
              title="Xóa Worker này khỏi hệ thống"
            >
              {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              Xóa Worker
            </button>
          )}
        </div>
      </div>

      <nav className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm lg:grid-cols-4" aria-label="Các mục chi tiết Worker">
        {([
          { id: 'overview', label: 'Tổng quan', icon: Activity },
          { id: 'logs', label: 'Nhật ký hoạt động', icon: Terminal },
          { id: 'jobs', label: 'Job tham gia', icon: Briefcase, count: workerJobs.length },
          { id: 'history', label: 'Lịch sử thực thi', icon: ListTodo, count: totalAttempts },
        ] as const).map(section => {
          const Icon = section.icon;
          return (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              aria-current={activeSection === section.id ? 'page' : undefined}
              className={`inline-flex min-w-0 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${
                activeSection === section.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon size={16} />
              {section.label}
              {'count' in section && <span className={`rounded-full px-2 py-0.5 text-xs ${activeSection === section.id ? 'bg-white/20' : 'bg-slate-100 text-slate-500'}`}>{section.count}</span>}
            </button>
          );
        })}
      </nav>

      {activeSection === 'overview' && <>
      {/* 5 Thống kê Hoạt động của Worker */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="glass-card rounded-xl p-4 bg-white border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 uppercase font-medium">Tổng số Tasks</div>
            <div className="text-2xl font-bold text-blue-600 mt-1">{totalTasksWorked}</div>
          </div>
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
            <ListTodo size={22} />
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 bg-white border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 uppercase font-medium">Tổng lượt chạy</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">{totalAttempts}</div>
          </div>
          <div className="p-3 bg-slate-100 rounded-xl text-slate-700">
            <Layers size={22} />
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 bg-white border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 uppercase font-medium">Thành công</div>
            <div className="text-2xl font-bold text-emerald-600 mt-1">{completedAttempts}</div>
          </div>
          <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
            <CheckCircle2 size={22} />
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 bg-white border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 uppercase font-medium">Thất bại</div>
            <div className="text-2xl font-bold text-rose-600 mt-1">{failedAttempts}</div>
          </div>
          <div className="p-3 bg-rose-50 rounded-xl text-rose-600">
            <AlertTriangle size={22} />
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 bg-white border border-slate-200 shadow-sm flex items-center justify-between col-span-2 sm:col-span-1">
          <div>
            <div className="text-xs text-slate-500 uppercase font-medium">Tỷ lệ thành công</div>
            <div className="text-2xl font-bold text-indigo-600 mt-1">{successRate}%</div>
          </div>
          <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
            <Activity size={22} />
          </div>
        </div>
      </div>

      {/* Live Resource Metrics (CPU & RAM) */}
      <div className="grid gap-6 md:grid-cols-2">
        <MetricCard
          icon={Cpu}
          label="CPU Usage"
          value={`${cpuUsage.toFixed(1)}%`}
          percentage={cpuUsage}
          subtext={`${worker.cpuCores || 1} Cores`}
          barColor="bg-blue-600"
        />
        <MetricCard
          icon={MemoryStick}
          label="Memory Usage (RAM)"
          value={`${memoryUsage.toFixed(1)}%`}
          percentage={memoryUsage}
          subtext="RAM thực tế"
          barColor="bg-purple-600"
        />
      </div>

      {/* Worker Information Card */}
      <div className="glass-card rounded-xl p-6 bg-white border border-slate-200 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900 border-b border-slate-200 pb-3 flex items-center gap-2">
          <Server size={18} className="text-blue-600" />
          Thông số Nút Worker (Node Specifications)
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 text-xs">
          <InfoItem icon={Cpu} label="Số lượng CPU Cores" value={`${worker.cpuCores || 1} Cores`} />
          <InfoItem icon={Weight} label="Trọng số điều phối (Weight)" value={String(worker.weight || 1)} />
          <InfoItem icon={Activity} label="Tình trạng kết nối" value={isOffline ? 'Mất kết nối (Offline)' : 'Hoạt động tốt (Healthy)'} />
          <InfoItem icon={Clock} label="Nhịp tim cuối (Last Seen)" value={getRelativeTime(worker.updatedAt)} />
        </div>
      </div>
      </>}

      {/* Live Terminal & Hoạt động Kết nối Worker */}
      {activeSection === 'logs' && <WorkerTerminal
        worker={worker}
        attempts={attempts ?? []}
        assignedTasks={assignedTasks}
      />}

      {/* Phân bổ các Jobs mà Worker này đã tham gia */}
      {activeSection === 'jobs' && <div className="glass-card rounded-xl p-6 bg-white border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Briefcase size={18} className="text-blue-600" />
            Các Job đã tham gia xử lý ({workerJobs.length} Jobs)
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            Thống kê số lượng task worker đã làm cho từng Job
          </span>
        </div>

        {workerJobs.length === 0 ? (
          <div className="text-center py-6 text-slate-400 text-sm italic">
            Worker này chưa nhận tác vụ của Job nào.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {workerJobs.map(job => {
              const tasksForJob = (allTasks ?? []).filter(
                t => t.job?.jobId === job.jobId && uniqueTaskIds.has(t.taskId)
              );

              return (
                <div
                  key={job.jobId}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100/50 transition-colors space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <Link
                      to={`/jobs/${job.jobId}`}
                      className="font-bold text-sm text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1.5"
                    >
                      <Briefcase size={14} className="text-blue-500" />
                      {job.jobId}
                    </Link>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
                      {job.totalTasks} tasks
                    </span>
                  </div>

                  {job.jobName && (
                    <p className="text-xs text-slate-500 truncate" title={job.jobName}>
                      {job.jobName}
                    </p>
                  )}

                  <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs font-medium text-slate-600">
                    <span className="text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 size={12} /> {job.completedTasks} xong
                    </span>
                    {job.failedTasks > 0 && (
                      <span className="text-rose-600 flex items-center gap-1">
                        <AlertTriangle size={12} /> {job.failedTasks} lỗi
                      </span>
                    )}
                  </div>

                  {/* Danh sách các task con thuộc Job này do worker xử lý */}
                  {tasksForJob.length > 0 && (
                    <div className="pt-2 border-t border-slate-200 space-y-1.5">
                      <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                        Danh sách task ({tasksForJob.length}):
                      </div>
                      <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                        {tasksForJob.map(t => (
                          <div
                            key={t.taskId}
                            className="flex items-center justify-between text-xs py-1 px-2 rounded bg-white border border-slate-200/80 shadow-xs"
                          >
                            <Link
                              to={`/history/${t.taskId}`}
                              className="font-mono font-medium text-blue-600 hover:underline flex items-center gap-1"
                            >
                              {t.taskId}
                            </Link>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                                {t.type}
                              </span>
                              <StatusBadge status={t.status} size="sm" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>}

      {/* Lịch sử thực thi (Task Attempts by this worker) */}
      {activeSection === 'history' && <div className="glass-card rounded-xl p-6 bg-white border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ListTodo size={18} className="text-blue-600" /> Lịch sử Thực thi Tác vụ
          </h2>
          <span className="text-xs text-slate-500 font-medium">
            {totalAttempts > 0 ? `${totalAttempts} lượt thực thi` : `${assignedTasks.length} task hiện tại`}
          </span>
        </div>

        {attemptsLoading ? (
          <div className="text-center py-8 text-slate-400 text-sm">Đang tải lịch sử thực thi...</div>
        ) : totalAttempts > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-600">
              <thead className="text-xs uppercase bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Task ID</th>
                  <th className="px-4 py-3 font-semibold">Job</th>
                  <th className="px-4 py-3 font-semibold">Lần thử</th>
                  <th className="px-4 py-3 font-semibold">Trạng thái</th>
                  <th className="px-4 py-3 font-semibold">Thời lượng</th>
                  <th className="px-4 py-3 font-semibold">Bắt đầu</th>
                  <th className="px-4 py-3 font-semibold">Kết thúc</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts!.map(attempt => {
                  const jobId = attempt.task?.job?.jobId;
                  const jobName = attempt.task?.job?.name;

                  return (
                    <tr key={attempt.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-semibold text-blue-600">
                        <Link to={`/history/${attempt.task?.taskId || ''}`} className="hover:underline">
                          {attempt.task?.taskId || '-'}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {jobId ? (
                          <Link
                            to={`/jobs/${jobId}`}
                            className="font-semibold text-blue-600 hover:text-blue-800 hover:underline inline-flex items-center gap-1"
                            title={jobName}
                          >
                            <Briefcase size={12} className="text-blue-500" />
                            {jobId}
                            {jobName && <span className="text-slate-400 font-normal truncate max-w-[100px]">({jobName})</span>}
                          </Link>
                        ) : (
                          <span className="text-slate-400 italic">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-700">#{attempt.attemptNumber}</td>
                      <td className="px-4 py-3"><StatusBadge status={attempt.status} size="sm" /></td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Timer size={12} className="text-slate-400" />
                          {formatDuration(attempt.startedAt, attempt.completedAt)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{attempt.startedAt ? getRelativeTime(attempt.startedAt) : '-'}</td>
                      <td className="px-4 py-3 text-xs text-slate-500">{attempt.completedAt ? getRelativeTime(attempt.completedAt) : '-'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : assignedTasks.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-600">
              <thead className="text-xs uppercase bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 font-semibold">Task ID</th>
                  <th className="px-4 py-3 font-semibold">Loại</th>
                  <th className="px-4 py-3 font-semibold">Trạng thái</th>
                  <th className="px-4 py-3 font-semibold">Lần thử</th>
                  <th className="px-4 py-3 font-semibold text-right">Khởi tạo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assignedTasks.map(task => (
                  <tr key={task.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-blue-600">
                      <Link to={`/tasks/${task.taskId}`} className="hover:underline">
                        {task.taskId}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded font-mono font-semibold text-xs bg-purple-100 text-purple-700 border border-purple-200">
                        {task.type}
                      </span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={task.status} size="sm" /></td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">{task.retryCount} / {task.maxRetries}</td>
                    <td className="px-4 py-3 text-right text-xs text-slate-500">{getRelativeTime(task.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-slate-400 text-sm py-4 text-center italic">
            Chưa có task nào được thực thi hoặc đang gán cho worker này.
          </p>
        )}
      </div>}
    </motion.div>
  );
}

function MetricCard({ icon: Icon, label, value, percentage, subtext, barColor }: {
  icon: typeof Cpu;
  label: string;
  value: string;
  percentage: number;
  subtext?: string;
  barColor: string;
}) {
  return (
    <div className="glass-card rounded-xl p-5 bg-white border border-slate-200 shadow-sm space-y-3">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">
          <Icon size={16} className="text-slate-600" /> {label}
        </span>
        <span className="text-xl font-bold text-slate-900 font-mono">{value}</span>
      </div>
      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${barColor} rounded-full transition-all duration-500`} style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }} />
      </div>
      {subtext && <div className="text-[11px] text-slate-400 text-right">{subtext}</div>}
    </div>
  );
}

function InfoItem({ icon: Icon, label, value }: { icon: typeof Cpu; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200 p-3.5">
      <span className="flex items-center gap-2 text-slate-600 font-medium"><Icon size={15} className="text-blue-500" /> {label}</span>
      <span className="font-semibold text-slate-900">{value}</span>
    </div>
  );
}

interface LogEntry {
  id: string;
  timeStr: string;
  level: string;
  tag: string;
  message: string;
}

function WorkerTerminal({
  worker
}: {
  worker: any;
  attempts?: any[];
  assignedTasks?: any[];
}) {
  const [autoScroll, setAutoScroll] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');
  const [copied, setCopied] = useState(false);
  const [liveLogs, setLiveLogs] = useState<LogEntry[]>([]);
  const [logsLoadError, setLogsLoadError] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const isOffline = worker.status === 'OFFLINE';
  // Chỉ hiển thị sự kiện backend trả về từ dữ liệu đã lưu.
  useEffect(() => {
    let isMounted = true;
    setLogsLoadError(false);
    const loadWorkerLogs = () => workerApi.getWorkerLogs(worker.workerId)
      .then(dbLogs => {
        if (!isMounted) return;
        setLiveLogs(dbLogs.map((log, idx) => ({
          id: `db-${log.id ?? idx}`,
          timeStr: log.timestamp ? new Date(log.timestamp).toLocaleTimeString('vi-VN', { hour12: false }) : '--:--:--',
          level: log.level || 'INFO',
          tag: log.tag || 'SYSTEM',
          message: log.message,
        })));
      })
      .catch(() => {
        if (!isMounted) return;
        setLiveLogs([]);
        setLogsLoadError(true);
      });

    loadWorkerLogs();
    const poll = window.setInterval(loadWorkerLogs, 2000);

    return () => {
      isMounted = false;
      window.clearInterval(poll);
    };
  }, [worker.workerId]);

  // Tự động cuộn xuống dưới cùng khi có log mới
  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'auto',
      });
    }
  }, [liveLogs, autoScroll]);

  const handleTerminalScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 32;
    setAutoScroll(isNearBottom);
  };

  const handleJumpToBottom = () => {
    setAutoScroll(true);
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  };

  const handleClear = () => setLiveLogs([]);

  const handleCopyLogs = () => {
    const fullText = filteredLogs.map(l => `[${l.timeStr}] [${l.tag}] ${l.message}`).join('\n');
    navigator.clipboard.writeText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Lọc log theo từ khóa tìm kiếm
  const filteredLogs = useMemo(() => {
    const nonHeartbeatLogs = liveLogs.filter(log =>
      log.tag !== 'HEARTBEAT'
      && log.tag !== 'HEARTBEAT_ACK'
      && !log.message.startsWith('[METRICS]')
      && !log.message.includes('HEARTBEAT|')
      && !log.message.includes('HEARTBEAT_ACK')
      && !log.message.includes('Heartbeat ACK')
    );
    if (!searchFilter.trim()) return nonHeartbeatLogs;
    const q = searchFilter.toLowerCase();
    return nonHeartbeatLogs.filter(l => 
      l.message.toLowerCase().includes(q) || 
      l.tag.toLowerCase().includes(q) || 
      l.timeStr.includes(q)
    );
  }, [liveLogs, searchFilter]);

  return (
    <div className="glass-card w-full min-w-0 rounded-xl p-6 bg-white border border-slate-200 shadow-sm space-y-4">
      {/* Tiêu đề & Giới thiệu */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Terminal size={18} className="text-blue-600" />
            Nhật ký Hoạt động & Terminal Kết nối (Worker Activity Console)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Log thực tế từ tiến trình Worker, bao gồm kết nối Scheduler và trạng thái phê duyệt.
          </p>
        </div>

        {/* Trạng thái kết nối socket */}
        <div className="flex items-center gap-2">
          {!isOffline ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs">
              <Wifi size={13} className="text-emerald-500 animate-pulse" />
              WORKER ONLINE
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
              <WifiOff size={13} className="text-rose-400" />
              WORKER OFFLINE
            </span>
          )}
        </div>
      </div>

      {/* Thanh công cụ Terminal */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs">
        {/* Nút Về hiện tại & Tự động cuộn */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleJumpToBottom}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white font-semibold transition-all shadow-xs"
            title="Cuộn xuống dòng sự kiện mới nhất thời điểm hiện tại"
          >
            <ArrowDown size={13} />
            Về hiện tại
          </button>

          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border font-medium transition-all ${
              autoScroll 
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
            title="Tự động cuộn khi có nhịp tim hoặc sự kiện mới"
          >
            {autoScroll ? '● Tự động cuộn: BẬT' : '○ Tự động cuộn: TẮT'}
          </button>

          <button
            onClick={handleClear}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all font-medium"
            title="Làm sạch màn hình terminal"
          >
            <RotateCcw size={12} />
            Xóa màn hình
          </button>

          <button
            onClick={handleCopyLogs}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all font-medium"
            title="Sao chép toàn bộ nội dung terminal"
          >
            {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
            {copied ? 'Đã sao chép!' : 'Copy'}
          </button>
        </div>

        {/* Ô Tìm kiếm log */}
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Lọc log terminal..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="bg-white border border-slate-200 rounded-md pl-8 pr-7 py-1 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500 w-44 sm:w-56"
          />
          {searchFilter && (
            <button
              onClick={() => setSearchFilter('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Cửa sổ Màn hình Terminal Chuẩn CLI */}
      <div className="w-full min-w-0 rounded-xl overflow-hidden border border-slate-200 shadow-xl bg-slate-50 font-mono text-xs">
        {/* Thanh tiêu đề macOS Terminal */}
        <div className="bg-[#161B22] px-4 py-2 border-b border-black/10 flex items-center justify-between text-slate-400 select-none">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#ff5f56] inline-block shadow-xs" />
              <span className="w-3 h-3 rounded-full bg-[#ffbd2e] inline-block shadow-xs" />
              <span className="w-3 h-3 rounded-full bg-[#27c93f] inline-block shadow-xs" />
            </div>
            <span className="text-[11px] font-semibold text-slate-300 ml-2">
              Worker process · {worker.workerId}
            </span>
          </div>

          <div className="text-[11px] text-slate-500 font-mono">
            {filteredLogs.length} lines · UTF-8
          </div>
        </div>

        {/* Khung cuộn hiển thị log */}
        <div 
          ref={scrollRef}
          onScroll={handleTerminalScroll}
          className="px-4 py-5 h-[65vh] min-h-[360px] max-h-[600px] overflow-y-auto space-y-2 scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent bg-[#F8FAFC] text-slate-700 select-text [overflow-anchor:none]"
        >
          {logsLoadError ? (
            <div className="text-rose-600 py-12 text-center">Không tải được nhật ký từ máy chủ.</div>
          ) : filteredLogs.length === 0 ? (
            <div className="text-slate-500 py-12 text-center italic">
              {searchFilter ? `Không có dòng log nào phù hợp với bộ lọc "${searchFilter}".` : 'Chưa có nhật ký được lưu cho Worker này.'}
            </div>
          ) : (
            filteredLogs.map(log => {
              if (log.tag === 'WORKER_PROCESS') {
                return <div key={log.id} className="whitespace-pre-wrap break-all leading-relaxed px-1.5 py-0.5 font-mono text-slate-700">{log.message}</div>;
              }
              let tagColor = 'text-sky-600';
              if (log.tag.includes('TASK')) tagColor = 'text-purple-600';
              else if (log.tag.includes('DONE') || log.level === 'SUCCESS') tagColor = 'text-green-600';
              else if (log.tag.includes('WARN') || log.level === 'WARN') tagColor = 'text-amber-600';
              else if (log.tag.includes('ERROR') || log.tag.includes('DISCONNECT')) tagColor = 'text-rose-600';

              return (
                <div key={log.id} className="leading-relaxed hover:bg-slate-200/60 px-1.5 py-0.5 rounded transition-colors flex items-start gap-2.5 font-mono">
                  <span className="text-slate-500 shrink-0 select-none font-semibold">[{log.timeStr}]</span>
                  <span className={`shrink-0 font-bold ${tagColor}`}>[{log.tag}]</span>
                  <span className={log.level === 'ERROR' ? 'text-rose-700' : log.level === 'WARN' ? 'text-amber-700' : 'text-slate-600'}>
                    {log.message.replace(/^\[.*?\]\s*/, '')}
                  </span>
                </div>
              );
            })
          )}

        </div>
      </div>
    </div>
  );
}
