import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, CheckCircle, Clock, ListTodo, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useJob, useTasks } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRelativeTime } from '@/utils';

export default function JobDetailPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const { data: job, isLoading: jobLoading, isError } = useJob(jobId);
  const { data: tasks } = useTasks();

  if (jobLoading) return <div className="p-8 text-gray-400">Loading job...</div>;
  if (isError || !job) return <div className="p-8 text-red-400">Job not found</div>;

  const jobTasks = tasks?.filter(task => task.job?.jobId === job.jobId) ?? [];
  const completed = jobTasks.filter(task => task.status === 'COMPLETED').length;
  const failed = jobTasks.filter(task => task.status === 'FAILED').length;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-6xl">
      <div className="flex items-center gap-4">
        <button onClick={() => navigate('/jobs')} className="p-2 rounded-lg border border-white/10 text-gray-400 hover:text-white" aria-label="Back to jobs">
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <Briefcase className="text-blue-400" size={24} /> {job.jobId}
            <StatusBadge status={job.status} />
          </h1>
          <p className="text-sm text-gray-400 mt-1">{job.name || 'Job details and task execution progress'}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <InfoCard icon={ListTodo} label="Total Tasks" value={String(job.taskCount ?? jobTasks.length)} />
        <InfoCard icon={CheckCircle} label="Completed" value={String(completed)} />
        <InfoCard icon={XCircle} label="Failed" value={String(failed)} />
        <InfoCard icon={Clock} label="Created" value={getRelativeTime(job.createdAt)} />
      </div>

      <div className="glass-card rounded-xl overflow-hidden">
        <div className="p-5 border-b border-white/10">
          <h2 className="text-lg font-semibold text-white">Job Tasks</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-black/20 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-5 py-3">Task ID</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Retries</th>
                <th className="px-5 py-3">Updated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {jobTasks.map(task => (
                <tr key={task.taskId} className="hover:bg-white/5 cursor-pointer" onClick={() => navigate(`/tasks/${encodeURIComponent(task.taskId)}`)}>
                  <td className="px-5 py-3 font-medium text-white">{task.taskId}</td>
                  <td className="px-5 py-3 text-gray-400">{task.type}</td>
                  <td className="px-5 py-3"><StatusBadge status={task.status} size="sm" /></td>
                  <td className="px-5 py-3 text-gray-400">{task.retryCount} / {task.maxRetries}</td>
                  <td className="px-5 py-3 text-gray-400">{getRelativeTime(task.updatedAt)}</td>
                </tr>
              ))}
              {jobTasks.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-8 text-center text-gray-500">No tasks found for this job.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}

function InfoCard({ icon: Icon, label, value }: { icon: typeof Briefcase; label: string; value: string }) {
  return (
    <div className="glass-card rounded-xl p-5">
      <div className="flex items-center gap-2 text-gray-400 text-sm"><Icon size={16} /> {label}</div>
      <div className="mt-2 text-xl font-semibold text-white">{value}</div>
    </div>
  );
}
