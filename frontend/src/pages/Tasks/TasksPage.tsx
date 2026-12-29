import { useState } from "react";
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, ListTodo, Search, Plus, Trash2, XCircle, Server, AlertCircle } from 'lucide-react';
import { useTasks, useJobs, useCreateTask, useDeleteTask, useCancelTask } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { getRelativeTime } from '@/utils';
import type { TaskRequest } from '@/types';

export default function TasksPage() {
  const { data: tasks, isLoading } = useTasks();
  const { data: jobs } = useJobs();
  const createTaskMutation = useCreateTask();
  const deleteTaskMutation = useDeleteTask();
  const cancelTaskMutation = useCancelTask();

  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState<TaskRequest>({
    taskId: '',
    jobId: '',
    type: '',
    payload: '',
    maxRetries: 3,
    timeoutSeconds: 60,
    delaySeconds: 0
  });
  const [ioFileSizeKB, setIoFileSizeKB] = useState(1024);
  const [cpuLimit, setCpuLimit] = useState(10000000);
  const [formError, setFormError] = useState('');

  const filteredTasks = (tasks ?? [])
    .filter(task =>
      task.taskId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      task.status.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (task.job?.jobId && task.job.jobId.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (task.workerId && task.workerId.toLowerCase().includes(searchTerm.toLowerCase()))
    )
    .sort((a, b) => {
      const dateA = new Date(a.createdAt).getTime();
      const dateB = new Date(b.createdAt).getTime();
      if (dateB !== dateA) return dateB - dateA;
      return (b.id ?? 0) - (a.id ?? 0);
    });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.type.trim()) {
      setFormError('Task Type is required.');
      return;
    }
    if ((formData.maxRetries ?? 0) < 0) {
      setFormError('Max retries cannot be negative.');
      return;
    }

    setFormError('');
    let finalPayload = formData.payload;
    if (formData.type === 'IO') {
      finalPayload = JSON.stringify({ fileSizeKB: Number(ioFileSizeKB) || 1024 });
    } else if (formData.type === 'CPU') {
      finalPayload = JSON.stringify({ limit: Number(cpuLimit) || 10000000 });
    } else if (formData.type === 'FAIL') {
      finalPayload = '{"mock": "fail"}';
    }

    createTaskMutation.mutate({ ...formData, payload: finalPayload }, {
      onSuccess: () => {
        setIsModalOpen(false);
        setFormData({ taskId: '', jobId: '', type: '', payload: '', maxRetries: 3 });
        setIoFileSizeKB(1024);
        setCpuLimit(10000000);
      },
      onError: (err: any) => {
        setFormError(err.response?.data?.message || err.message || 'Failed to create task');
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this task?')) {
      deleteTaskMutation.mutate(id, {
        onError: (err: any) => {
          alert('Failed to delete task: ' + (err.response?.data?.message || err.message));
        }
      });
    }
  };

  const handleCancel = (taskId: string) => {
    if (confirm(`Bạn có chắc chắn muốn HỦY task ${taskId}?`)) {
      cancelTaskMutation.mutate(taskId, {
        onSuccess: () => alert(`Đã gửi yêu cầu hủy task ${taskId}`),
        onError: (err: any) => alert('Không thể hủy: ' + (err.response?.data || err.message))
      });
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-white">Task Management</h1>
          <p className="text-sm text-gray-400 mt-1">View and manage scheduled tasks across all workers.</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm text-white font-medium transition-colors shadow-lg shadow-blue-500/20"
        >
          <Plus className="h-4 w-4" /> Create Task
        </button>
      </div>

      <div className="glass-card rounded-xl overflow-hidden flex flex-col">
        <div className="p-4 border-b border-white/5 flex gap-4 items-center bg-white/5">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input
              type="text"
              placeholder="Search Task ID or Status..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-black/20 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-400">
            <thead className="text-xs uppercase bg-black/40 text-gray-500 border-b border-white/5">
              <tr>
                <th className="px-6 py-4 font-medium">Task ID</th>
                <th className="px-6 py-4 font-medium">Job</th>
                <th className="px-6 py-4 font-medium">Type</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Worker</th>
                <th className="px-6 py-4 font-medium">Retries</th>
                <th className="px-6 py-4 font-medium">Created</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={8} className="text-center py-8">Loading tasks...</td></tr>
              ) : filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12">
                    <ListTodo className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-500">No tasks found</p>
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => (
                  <tr key={task.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-6 py-4 font-medium text-white">{task.taskId}</td>
                    <td className="px-6 py-4 text-blue-400">{task.job?.jobId || '-'}</td>
                    <td className="px-6 py-4 text-purple-400">{task.type}</td>
                    <td className="px-6 py-4"><StatusBadge status={task.status} size="sm" /></td>
                    <td className="px-6 py-4 text-gray-400">
                      {task.workerId
                        ? <Link to={`/workers/${encodeURIComponent(task.workerId)}`} className="flex items-center gap-1 text-blue-400 hover:text-blue-300">
                            <Server size={13}/> {task.workerId}
                          </Link>
                        : <span className="text-gray-600">-</span>
                      }
                    </td>
                    <td className="px-6 py-4">{task.retryCount} / {task.maxRetries}</td>
                    <td className="px-6 py-4">{getRelativeTime(task.createdAt)}</td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      {['PENDING', 'ASSIGNED', 'RUNNING', 'SCHEDULED'].includes(task.status) && (
                        <button
                          onClick={() => handleCancel(task.taskId)}
                          className="inline-block p-1.5 text-gray-500 hover:text-amber-400 hover:bg-amber-500/10 rounded transition-colors mr-2"
                          title="Cancel Task (Hủy tác vụ)"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                      <Link
                        to={`/tasks/${task.taskId}`}
                        className="inline-block p-1.5 text-gray-500 hover:text-blue-400 hover:bg-blue-500/10 rounded transition-colors mr-2"
                        title="View Details"
                      >
                        <Eye className="h-4 w-4" />
                      </Link>
                      <button
                        onClick={() => handleDelete(task.id)}
                        className="inline-block p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                        title="Delete Task"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Tạo Task mới">
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-lg flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0 text-rose-500" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Liên kết Job <span className="text-slate-400">(tùy chọn)</span></label>
            <select
              value={formData.jobId || ''}
              onChange={e => {
                const selectedJobId = e.target.value;
                const selectedJob = jobs?.find(j => j.jobId === selectedJobId);

                // If a job is selected, auto-fill and lock the Task Type to match the Job
                if (selectedJob) {
                  let newPayload = formData.payload;
                  if (selectedJob.type === 'CPU') newPayload = '{"limit": 10000000}';
                  if (selectedJob.type === 'IO') newPayload = '{"fileSizeKB": 1024}';
                  if (selectedJob.type === 'FAIL') newPayload = '{"mock": "fail"}';
                  setFormData({...formData, jobId: selectedJobId, type: selectedJob.type, payload: newPayload});
                } else {
                  setFormData({...formData, jobId: selectedJobId});
                }
              }}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all"
            >
              <option value="">Không liên kết (Task độc lập)</option>
              {jobs?.map(job => (
                <option key={job.jobId} value={job.jobId}>
                  {job.jobId}{job.name ? ` — ${job.name}` : ''} [{job.type}]
                </option>
              ))}
            </select>
            {formData.jobId && (
              <p className="text-xs text-blue-500 mt-1.5 flex items-center gap-1">
                <span>🔗</span> Loại task tự động khớp theo Job ({jobs?.find(j => j.jobId === formData.jobId)?.type})
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">
                Loại tác vụ <span className="text-red-400">*</span>
                {formData.jobId && <span className="ml-1 text-amber-500">(cố định)</span>}
              </label>
              <select
                value={formData.type}
                disabled={Boolean(formData.jobId)}
                onChange={e => {
                  const newType = e.target.value;
                  let newPayload = formData.payload;
                  if (newType === 'CPU') newPayload = '{"limit": 1000000000}';
                  if (newType === 'IO') newPayload = '{"fileSizeKB": 1024}';
                  if (newType === 'FAIL') newPayload = '{"mock": "fail"}';
                  setFormData({...formData, type: newType, payload: newPayload});
                }}
                className={`w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all ${
                  formData.jobId ? 'opacity-60 cursor-not-allowed' : ''
                }`}
              >
                <option value="" disabled>Chọn loại...</option>
                <option value="CPU">⚡ CPU — Tính toán nặng</option>
                <option value="IO">📂 IO — Đọc/ghi tệp</option>
                <option value="FAIL">🧪 FAIL — Kiểm thử lỗi</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1.5">Max Retries</label>
              <input
                type="number"
                min="0"
                value={formData.maxRetries}
                onChange={e => setFormData({...formData, maxRetries: parseInt(e.target.value) || 0})}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all"
              />
            </div>
          </div>

          {/* Cấu hình trực quan theo loại Task */}
          {formData.type === 'IO' && (
            <div className="p-3 bg-blue-50/70 border border-blue-200/80 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-blue-900">
                  📂 Dung lượng tệp đọc/ghi (KB)
                </label>
                <span className="text-xs text-blue-600 font-mono font-medium">
                  {(Number(ioFileSizeKB) / 1024).toFixed(1)} MB
                </span>
              </div>
              <input
                type="number"
                min="1"
                max="1048576"
                value={ioFileSizeKB}
                onChange={e => setIoFileSizeKB(parseInt(e.target.value) || 0)}
                className="w-full bg-white border border-blue-200 rounded-lg px-3 py-2 text-sm text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
                placeholder="Nhập số KB..."
              />
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-[11px] text-slate-500">Chọn nhanh:</span>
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
                    onClick={() => setIoFileSizeKB(opt.val)}
                    className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
                      Number(ioFileSizeKB) === opt.val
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
                  {Number(cpuLimit).toLocaleString()}
                </span>
              </div>
              <input
                type="number"
                min="1000"
                value={cpuLimit}
                onChange={e => setCpuLimit(parseInt(e.target.value) || 0)}
                className="w-full bg-white border border-purple-200 rounded-lg px-3 py-2 text-sm text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/30 focus:border-purple-400"
                placeholder="Ví dụ: 10000000"
              />
              <div className="flex items-center gap-1.5 pt-1">
                <span className="text-[11px] text-slate-500">Chọn nhanh:</span>
                {[
                  { label: '1 Triệu', val: 1000000 },
                  { label: '5 Triệu', val: 5000000 },
                  { label: '10 Triệu', val: 10000000 },
                  { label: '50 Triệu', val: 50000000 },
                ].map(opt => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setCpuLimit(opt.val)}
                    className={`px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
                      Number(cpuLimit) === opt.val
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
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Timeout (giây)</label>
            <input
              type="number"
              min="1"
              value={formData.timeoutSeconds}
              onChange={e => setFormData({...formData, timeoutSeconds: parseInt(e.target.value) || 60})}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400 transition-all"
              placeholder="60"
            />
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
              type="submit"
              disabled={createTaskMutation.isPending}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm font-medium text-white transition-colors shadow-sm shadow-blue-500/30"
            >
              {createTaskMutation.isPending ? 'Đang tạo...' : '+ Tạo Task'}
            </button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
