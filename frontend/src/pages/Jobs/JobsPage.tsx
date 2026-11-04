import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from 'framer-motion';
import { Briefcase, Search, Plus, Trash2, Play } from 'lucide-react';
import { useJobs, useCreateJob, useDeleteJob, useStartJob } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal } from '@/components/ui/Modal';
import { getRelativeTime } from '@/utils';

export default function JobsPage() {
  const { data: jobs, isLoading } = useJobs();
  const createJobMutation = useCreateJob();
  const deleteJobMutation = useDeleteJob();
  const startJobMutation = useStartJob();
  const navigate = useNavigate();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ type: '', name: '', taskCount: 1 as number | '', priority: 'MEDIUM', delaySeconds: 0 });
  const [formError, setFormError] = useState('');

  const filteredJobs = jobs?.filter(job => 
    job.jobId.toLowerCase().includes(searchTerm.toLowerCase()) || 
    job.name?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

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
    createJobMutation.mutate({ ...formData, taskCount: formData.taskCount as number, autoStart }, {
      onSuccess: () => {
        setIsModalOpen(false);
        setFormData({
          type: '',
          name: '',
          taskCount: 1,
          priority: 'MEDIUM',
          delaySeconds: 0,
        });
      },
      onError: (err: any) => {
        setFormError(err.response?.data?.message || err.message || 'Failed to create job');
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm('Are you sure you want to delete this job?')) {
      deleteJobMutation.mutate(id, {
        onError: (err: any) => {
          alert('Failed to delete job: ' + (err.response?.data?.message || err.message));
        }
      });
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-white">Job Management</h1>
          <p className="text-sm text-gray-400 mt-1">Manage job workflows and track progress.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-sm text-white font-medium transition-colors shadow-lg shadow-blue-500/20"
        >
          <Plus className="h-4 w-4" /> Create Job
        </button>
      </div>

      <div className="glass-card rounded-xl overflow-hidden flex flex-col">
        <div className="p-4 border-b border-white/5 flex gap-4 items-center bg-white/5">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input 
              type="text" 
              placeholder="Search Job ID or Name..." 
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
                <th className="px-6 py-4 font-medium">Job ID</th>
                <th className="px-6 py-4 font-medium">Type</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Created</th>
                <th className="px-6 py-4 font-medium">Completed</th>
                <th className="px-6 py-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {isLoading ? (
                <tr><td colSpan={6} className="text-center py-8">Loading jobs...</td></tr>
              ) : filteredJobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12">
                    <Briefcase className="h-12 w-12 text-gray-600 mx-auto mb-3" />
                    <p className="text-gray-500">No jobs found</p>
                  </td>
                </tr>
              ) : (
                filteredJobs.map((job) => (
                  <tr
                    key={job.id}
                    className="hover:bg-white/5 transition-colors cursor-pointer"
                    onClick={() => navigate(`/jobs/${encodeURIComponent(job.jobId)}`)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        navigate(`/jobs/${encodeURIComponent(job.jobId)}`);
                      }
                    }}
                    tabIndex={0}
                    role="link"
                    aria-label={`View details for ${job.jobId}`}
                  >
                    <td className="px-6 py-4 font-medium text-white">{job.jobId}</td>
                    <td className="px-6 py-4">{job.type}</td>
                    <td className="px-6 py-4"><StatusBadge status={job.status} size="sm" /></td>
                    <td className="px-6 py-4">{getRelativeTime(job.createdAt)}</td>
                    <td className="px-6 py-4">{job.completedAt ? getRelativeTime(job.completedAt) : '-'}</td>
                    <td className="px-6 py-4 text-right flex justify-end gap-2">
                      {job.status === 'PENDING' && (
                        <button 
                          onClick={(event) => {
                            event.stopPropagation();
                            startJobMutation.mutate(job.id);
                          }}
                          disabled={startJobMutation.isPending}
                          className="p-1.5 text-gray-500 hover:text-green-400 hover:bg-green-500/10 rounded transition-colors disabled:opacity-50"
                          title="Start Job"
                        >
                          <Play className="h-4 w-4" />
                        </button>
                      )}
                      <button 
                        onClick={(event) => {
                          event.stopPropagation();
                          handleDelete(job.id);
                        }}
                        className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
                        title="Delete Job"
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

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Create New Job">
        <form onSubmit={e => e.preventDefault()} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg">
              {formError}
            </div>
          )}
          
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg text-sm text-blue-300">
            Job ID sẽ được hệ thống tự động tạo khi lưu.
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Job Name</label>
            <input 
              type="text" 
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
              className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              placeholder="e.g. Image Processing"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Job Type *</label>
            <select
              value={formData.type}
              onChange={e => setFormData({...formData, type: e.target.value})}
              className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 appearance-none"
            >
              <option value="" disabled>Select a job type</option>
              <option value="CPU">CPU (Compute intensive)</option>
              <option value="IO">IO (I/O intensive)</option>
              <option value="FAIL">FAIL (Force test failure)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">Number of Tasks</label>
            <input 
              type="number" 
              min="1"
              max="1000"
              value={formData.taskCount}
              onChange={e => {
                const value = e.target.value;
                setFormData({...formData, taskCount: value === '' ? '' : Number(value)});
              }}
              className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Priority</label>
              <select
                value={formData.priority}
                onChange={e => setFormData({...formData, priority: e.target.value})}
                className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500 appearance-none"
              >
                <option value="LOW">LOW</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HIGH">HIGH</option>
              </select>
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

          <div className="pt-4 flex justify-end gap-2">
            <button 
              type="button" 
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              Cancel
            </button>
            <button 
              type="button" 
              onClick={() => submitJob(false)}
              disabled={createJobMutation.isPending}
              className="px-4 py-2 bg-gray-600 hover:bg-gray-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm font-medium text-white transition-colors"
            >
              Save for Later
            </button>
            <button 
              type="button" 
              onClick={() => submitJob(true)}
              disabled={createJobMutation.isPending}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg text-sm font-medium text-white transition-colors flex items-center gap-2"
            >
              <Play className="h-4 w-4" />
              {createJobMutation.isPending ? 'Creating...' : 'Create & Run'}
            </button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
