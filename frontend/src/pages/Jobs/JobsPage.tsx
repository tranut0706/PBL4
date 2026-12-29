import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from 'framer-motion';
import {
  Briefcase,
  Search,
  Plus,
  Trash2,
  Play,
  Eye,
  CheckCircle2,
  Clock,
  Layers,
  Zap,
  Activity,
  AlertCircle
} from 'lucide-react';
import { useJobs, useCreateJob, useDeleteJob, useStartJob, useTasks } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { getRelativeTime } from '@/utils';
import type { Task } from '@/types';

// Helper render Priority badge
function PriorityBadge({ priority }: { priority?: string }) {
  const p = (priority || 'MEDIUM').toUpperCase();
  if (p === 'HIGH') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-red-500/10 text-red-400 border border-red-500/20">
        HIGH
      </span>
    );
  }
  if (p === 'LOW') {
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        LOW
      </span>
    );
  }
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
      MEDIUM
    </span>
  );
}

// Helper render Type badge
function TypeBadge({ type }: { type: string }) {
  const t = (type || 'CPU').toUpperCase();
  if (t === 'CPU') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-purple-500/10 text-purple-400 border border-purple-500/20">
        <Zap size={12} /> CPU
      </span>
    );
  }
  if (t === 'IO') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
        <Activity size={12} /> IO
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
      <AlertCircle size={12} /> FAIL
    </span>
  );
}

export default function JobsPage() {
  const { data: jobs, isLoading } = useJobs();
  const { data: tasks } = useTasks();
  const createJobMutation = useCreateJob();
  const deleteJobMutation = useDeleteJob();
  const startJobMutation = useStartJob();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    type: '',
    name: '',
    taskCount: 1 as number | '',
    priority: 'MEDIUM',
    delaySeconds: 0,
    ioFileSizeKB: 1024,
    cpuLimit: 10000000,
  });
  const [formError, setFormError] = useState('');

  const filteredJobs = jobs?.filter(job =>
    job.jobId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.status.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  // Group tasks by jobId để tính tiến độ và danh sách workers
  const tasksByJobId: Record<string, Task[]> = {};
  (tasks ?? []).forEach(task => {
    const jid = task.job?.jobId;
    if (jid) {
      if (!tasksByJobId[jid]) tasksByJobId[jid] = [];
      tasksByJobId[jid].push(task);
    }
  });

  // Thống kê tổng quan
  const totalJobs = jobs?.length ?? 0;
  const runningJobs = jobs?.filter(j => j.status === 'RUNNING').length ?? 0;
  const completedJobs = jobs?.filter(j => j.status === 'COMPLETED').length ?? 0;
  const pendingJobs = jobs?.filter(j => j.status === 'PENDING' || j.status === 'SCHEDULED').length ?? 0;

  const submitJob = (autoStart: boolean) => {
    if (!formData.type.trim()) {
      setFormError('Job Type is required.');
      return;
    }
    if (formData.taskCount === '' || formData.taskCount < 1 || formData.taskCount > 1000) {
      setFormError('Number of Tasks must be between 1 and 1000.');
      return;
    }
    setFormError('');
    let payload = '';
    if (formData.type === 'IO') {
      payload = JSON.stringify({ fileSizeKB: Number(formData.ioFileSizeKB) || 1024 });
    } else if (formData.type === 'CPU') {
      payload = JSON.stringify({ limit: Number(formData.cpuLimit) || 10000000 });
    } else if (formData.type === 'FAIL') {
      payload = '{"mock": "fail"}';
    }

    createJobMutation.mutate(
      { 
        type: formData.type,
        name: formData.name,
        taskCount: formData.taskCount as number,
        priority: formData.priority,
        autoStart,
        payload
      },
      {
        onSuccess: () => {
          setIsModalOpen(false);
          setFormData({ type: '', name: '', taskCount: 1, priority: 'MEDIUM', delaySeconds: 0, ioFileSizeKB: 1024, cpuLimit: 10000000 });
        },
        onError: (err: any) => {
          setFormError(err.response?.data?.message || err.message || 'Failed to create job');
        }
      }
    );
  };

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this job and its tasks?')) {
      deleteJobMutation.mutate(id, {
        onError: (err: any) => {
          alert('Failed to delete job: ' + (err.response?.data?.message || err.message));
        }
      });
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-white">Job Management</h1>
          <p className="text-sm text-gray-400 mt-1">
            Quản lý các công việc phân tán, theo dõi tiến độ hoàn thành và các Worker thực thi.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm text-white font-medium transition-colors shadow-lg shadow-blue-500/20"
        >
          <Plus className="h-4 w-4" /> Create Job
        </button>
      </div>

      {/* 4 Thẻ Thống kê Tổng quan của Jobs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-card rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-gray-400 uppercase font-medium">Tổng số Job</div>
            <div className="text-2xl font-bold text-white mt-1">{totalJobs}</div>
          </div>
          <div className="p-3 bg-blue-500/10 rounded-xl text-blue-400">
            <Briefcase size={22} />
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-gray-400 uppercase font-medium">Đang chạy (Running)</div>
            <div className="text-2xl font-bold text-amber-400 mt-1">{runningJobs}</div>
          </div>
          <div className="p-3 bg-amber-500/10 rounded-xl text-amber-400">
            <Activity size={22} />
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-gray-400 uppercase font-medium">Hoàn thành</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">{completedJobs}</div>
          </div>
          <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-400">
            <CheckCircle2 size={22} />
          </div>
        </div>

        <div className="glass-card rounded-xl p-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-gray-400 uppercase font-medium">Chờ xử lý (Pending)</div>
            <div className="text-2xl font-bold text-purple-400 mt-1">{pendingJobs}</div>
          </div>
          <div className="p-3 bg-purple-500/10 rounded-xl text-purple-400">
            <Clock size={22} />
          </div>
        </div>
      </div>

      {/* Job Table Container */}
      <div className="glass-card rounded-xl overflow-hidden flex flex-col">
        {/* Search Bar */}
        <div className="p-4 border-b border-white/5 flex gap-4 items-center bg-white/5">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              type="text"
              placeholder="Tìm kiếm Job ID, tên công việc, loại hoặc trạng thái..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-black/20 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
          <span className="text-xs text-gray-500 ml-auto">
            Hiển thị {filteredJobs.length} / {totalJobs} jobs
          </span>
        </div>

        {/* Detailed Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-400">
            <thead className="text-xs uppercase bg-black/40 text-gray-500 border-b border-white/5">
              <tr>
                <th className="px-5 py-4 font-medium">Job ID & Tên</th>
                <th className="px-4 py-4 font-medium">Loại</th>
                <th className="px-4 py-4 font-medium">Độ ưu tiên</th>
                <th className="px-4 py-4 font-medium">Trạng thái</th>
                <th className="px-5 py-4 font-medium">Tiến độ Tasks</th>
                <th className="px-4 py-4 font-medium">Khởi tạo</th>
                <th className="px-4 py-4 font-medium text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={7} className="text-center py-8">Loading jobs...</td></tr>
              ) : filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12">
                    <Briefcase className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-500">Chưa tìm thấy Job nào</p>
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job) => {
                  const jobTasks = tasksByJobId[job.jobId] ?? [];
                  const totalTaskCount = Math.max(job.taskCount ?? 0, jobTasks.length) || 1;
                  const completedTasksCount = jobTasks.filter(t => t.status === 'COMPLETED').length;
                  const failedTasksCount = jobTasks.filter(t => t.status === 'FAILED').length;
                  const progressPct = totalTaskCount > 0 ? Math.min(100, Math.round((completedTasksCount / totalTaskCount) * 100)) : 0;

                  return (
                    <tr
                      key={job.id}
                      className="hover:bg-white/5 transition-colors cursor-pointer"
                      onClick={() => navigate(`/jobs/${encodeURIComponent(job.jobId)}`)}
                    >
                      {/* Job ID & Name */}
                      <td className="px-5 py-4">
                        <div className="font-semibold text-white flex items-center gap-1.5">
                          <Briefcase size={14} className="text-blue-400 shrink-0" />
                          <span className="hover:text-blue-400 transition-colors">{job.jobId}</span>
                        </div>
                        {job.name ? (
                          <div className="text-xs text-gray-400 mt-0.5 truncate max-w-[200px]" title={job.name}>
                            {job.name}
                          </div>
                        ) : (
                          <div className="text-[11px] text-gray-600 italic">Không có tên</div>
                        )}
                      </td>

                      {/* Type */}
                      <td className="px-4 py-4">
                        <TypeBadge type={job.type} />
                      </td>

                      {/* Priority */}
                      <td className="px-4 py-4">
                        <PriorityBadge priority={job.priority} />
                      </td>

                      {/* Status */}
                      <td className="px-4 py-4">
                        <StatusBadge status={job.status} size="sm" />
                      </td>

                      {/* Tasks & Progress Bar */}
                      <td className="px-5 py-4 min-w-[160px]">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-white font-medium flex items-center gap-1">
                            <Layers size={12} className="text-purple-400" />
                            {completedTasksCount}/{totalTaskCount} tasks
                          </span>
                          <span className={progressPct === 100 ? 'text-emerald-400 font-semibold' : 'text-gray-400'}>
                            {progressPct}%
                          </span>
                        </div>
                        <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden flex">
                          <div
                            className={`h-full ${
                              job.status === 'FAILED'
                                ? 'bg-rose-500'
                                : progressPct === 100
                                ? 'bg-emerald-500'
                                : 'bg-blue-500'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(0, progressPct))}%` }}
                          />
                        </div>
                        {failedTasksCount > 0 && (
                          <div className="text-[10px] text-rose-400 mt-1 flex items-center gap-1">
                            <AlertCircle size={10} /> {failedTasksCount} tasks thất bại
                          </div>
                        )}
                      </td>

                      {/* Created */}
                      <td className="px-4 py-4 text-xs text-gray-400 whitespace-nowrap">
                        {getRelativeTime(job.createdAt)}
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {(job.status === 'PENDING' || job.status === 'SCHEDULED') && (
                            <button
                              onClick={(event) => {
                                event.stopPropagation();
                                startJobMutation.mutate(job.id);
                              }}
                              disabled={startJobMutation.isPending}
                              className="p-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors disabled:opacity-50 border border-emerald-200"
                              title="Chạy Job ngay lập tức (Run now)"
                            >
                              <Play className="h-4 w-4 fill-emerald-600" />
                            </button>
                          )}

                          <button
                            onClick={(event) => {
                              event.stopPropagation();
                              navigate(`/jobs/${encodeURIComponent(job.jobId)}`);
                            }}
                            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Xem chi tiết Job"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          <button
                            onClick={(event) => {
                              event.stopPropagation();
                              handleDelete(job.id);
                            }}
                            className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="Xóa Job"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Tạo Job */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Tạo Job mới">
        <form onSubmit={e => e.preventDefault()} className="space-y-4">
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-lg flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0 text-rose-500" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Tên Job <span className="text-slate-400">(tùy chọn)</span></label>
            <input
              type="text"
              placeholder="Xử lý video batch, Tính toán CPU..."
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Loại tác vụ <span className="text-red-400">*</span></label>
              <select
                value={formData.type}
                onChange={e => setFormData({ ...formData, type: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all"
              >
                <option value="" disabled>Chọn loại...</option>
                <option value="CPU">⚡ CPU — Tính toán nặng</option>
                <option value="IO">📂 IO — Đọc/ghi tệp</option>
                <option value="FAIL">🧪 FAIL — Kiểm thử lỗi</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Số Tasks <span className="text-red-400">*</span></label>
              <input
                type="number"
                min="1"
                max="1000"
                value={formData.taskCount}
                onChange={e => setFormData({ ...formData, taskCount: e.target.value === '' ? '' : parseInt(e.target.value) })}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all"
              />
            </div>
          </div>

          {/* Cấu hình đặc thù theo loại Job */}
          {formData.type === 'IO' && (
            <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-blue-900">
                  📂 Dung lượng tệp đọc/ghi (KB)
                </label>
                <span className="text-xs text-blue-600 font-mono font-medium">
                  {(Number(formData.ioFileSizeKB) / 1024).toFixed(1)} MB
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="1048576"
                  value={formData.ioFileSizeKB}
                  onChange={e => setFormData({ ...formData, ioFileSizeKB: parseInt(e.target.value) || 0 })}
                  className="flex-1 bg-white border border-blue-200 rounded-lg px-3 py-2 text-sm text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                  placeholder="Nhập số KB..."
                />
              </div>
              {/* Các nút chọn nhanh dung lượng */}
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-[11px] text-slate-500">Gợi ý nhanh:</span>
                {[
                  { label: '512 KB', val: 512 },
                  { label: '1 MB (1024)', val: 1024 },
                  { label: '2 MB (2048)', val: 2048 },
                  { label: '5 MB (5120)', val: 5120 },
                  { label: '10 MB (10240)', val: 10240 },
                ].map(opt => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setFormData({ ...formData, ioFileSizeKB: opt.val })}
                    className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
                      Number(formData.ioFileSizeKB) === opt.val
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {formData.type === 'CPU' && (
            <div className="p-3 bg-purple-50/70 border border-purple-200/80 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-purple-900">
                  ⚡ Giới hạn tìm số nguyên tố (Limit)
                </label>
                <span className="text-xs text-purple-700 font-mono font-medium">
                  {Number(formData.cpuLimit).toLocaleString()}
                </span>
              </div>
              <input
                type="number"
                min="1000"
                value={formData.cpuLimit}
                onChange={e => setFormData({ ...formData, cpuLimit: parseInt(e.target.value) || 0 })}
                className="w-full bg-white border border-purple-200 rounded-lg px-3 py-2 text-sm text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-400"
                placeholder="Ví dụ: 10000000"
              />
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-[11px] text-slate-500">Gợi ý nhanh:</span>
                {[
                  { label: '1 Triệu', val: 1000000 },
                  { label: '5 Triệu', val: 5000000 },
                  { label: '10 Triệu', val: 10000000 },
                  { label: '50 Triệu', val: 50000000 },
                ].map(opt => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setFormData({ ...formData, cpuLimit: opt.val })}
                    className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
                      Number(formData.cpuLimit) === opt.val
                        ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Độ ưu tiên</label>
            <select
              value={formData.priority}
              onChange={e => setFormData({ ...formData, priority: e.target.value })}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all"
            >
              <option value="HIGH">🔴 HIGH — Ưu tiên cao</option>
              <option value="MEDIUM">🟡 MEDIUM — Bình thường</option>
              <option value="LOW">🟢 LOW — Ưu tiên thấp</option>
            </select>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => submitJob(true)}
              disabled={createJobMutation.isPending}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm font-medium text-white transition-colors shadow-sm shadow-blue-500/30"
            >
              {createJobMutation.isPending ? 'Đang tạo...' : '▶ Tạo & Chạy ngay'}
            </button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
