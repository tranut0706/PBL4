import { useState } from "react";
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Eye, ListTodo, Search, Filter, Plus, Trash2, XCircle } from 'lucide-react';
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
  const [formError, setFormError] = useState('');

  const filteredTasks = tasks?.filter(task => 
    task.taskId.toLowerCase().includes(searchTerm.toLowerCase()) || 
    task.status.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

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
    createTaskMutation.mutate(formData, {
      onSuccess: () => {
        setIsModalOpen(false);
        setFormData({ taskId: '', jobId: '', type: '', payload: '', maxRetries: 3 });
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
          <button className="flex items-center gap-2 px-4 py-2 bg-black/20 border border-white/10 rounded-lg text-sm text-gray-300 hover:text-white hover:bg-white/5 transition-colors">
            <Filter className="h-4 w-4" /> Filter
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-400">
            <thead className="text-xs uppercase bg-black/40 text-gray-500 border-b border-white/5">
              <tr>
                <th className="px-6 py-4 font-medium">Task ID</th>
                <th className="px-6 py-4 font-medium">Job</th>
                <th className="px-6 py-4 font-medium">Type</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Retries</th>
                <th className="px-6 py-4 font-medium">Created</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={7} className="text-center py-8">Loading tasks...</td></tr>
              ) : filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-12">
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

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Task">
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg">
              {formError}
            </div>
          )}
          
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg text-sm text-blue-300">
              Task ID sẽ được hệ thống tự động tạo khi lưu.
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Job ID (Optional)</label>
              <select
                value={formData.jobId || ''}
                onChange={e => {
                  const selectedJobId = e.target.value;
                  const selectedJob = jobs?.find(j => j.jobId === selectedJobId);
                  
                  // If a job is selected, auto-fill the Task Type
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
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 appearance-none"
              >
                <option value="">-- None (Standalone Task) --</option>
                {jobs?.map(job => (
                  <option key={job.jobId} value={job.jobId}>
                    {job.jobId} {job.name ? `(${job.name})` : ''} - {job.type}
                  </option>
                ))}
              </select>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Task Type *</label>
              <select
                value={formData.type}
                onChange={e => {
                  const newType = e.target.value;
                  let newPayload = formData.payload;
                  if (newType === 'CPU') newPayload = '{"limit": 10000000}';
                  if (newType === 'IO') newPayload = '{"fileSizeKB": 1024}';
                  if (newType === 'FAIL') newPayload = '{"mock": "fail"}';
                  setFormData({...formData, type: newType, payload: newPayload});
                }}
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 appearance-none"
              >
                <option value="" disabled>Select task type</option>
                <option value="CPU">CPU (Compute intensive)</option>
                <option value="IO">IO (I/O intensive)</option>
                <option value="FAIL">FAIL (Force test failure)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Max Retries</label>
              <input 
                type="number"
                min="0"
                value={formData.maxRetries}
                onChange={e => setFormData({...formData, maxRetries: parseInt(e.target.value) || 0})}
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Timeout (Giây)</label>
              <input 
                type="number"
                min="1"
                value={formData.timeoutSeconds}
                onChange={e => setFormData({...formData, timeoutSeconds: parseInt(e.target.value) || 60})}
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                placeholder="60"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Hẹn giờ trễ (Delay giây)</label>
              <input 
                type="number"
                min="0"
                value={formData.delaySeconds}
                onChange={e => setFormData({...formData, delaySeconds: parseInt(e.target.value) || 0})}
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                placeholder="0 (Chạy ngay)"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Payload (JSON)</label>
            <textarea 
              value={formData.payload}
              onChange={e => setFormData({...formData, payload: e.target.value})}
              className="w-full h-24 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 font-mono text-xs"
              placeholder="{}"
            />
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <button 
              type="button" 
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={createTaskMutation.isPending}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm font-medium text-white transition-colors"
            >
              {createTaskMutation.isPending ? 'Creating...' : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
