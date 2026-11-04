import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Server, Clock, AlertCircle, CheckCircle, RotateCcw, Activity, XCircle } from 'lucide-react';
import { useTask, useTaskAttempts, useTaskResults, useCancelTask } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRelativeTime } from '@/utils';

export default function TaskDetailPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const cancelTaskMutation = useCancelTask();
  
  const { data: task, isLoading: taskLoading } = useTask(taskId);
  const { data: attempts, isLoading: attemptsLoading } = useTaskAttempts(taskId);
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

  if (taskLoading) return <div className="p-8 text-gray-400">Loading task...</div>;
  if (!task) return <div className="p-8 text-red-400">Task not found</div>;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-4 mb-2">
        <button onClick={() => navigate('/tasks')} className="p-2 bg-black/40 border border-white/10 rounded-lg text-gray-400 hover:text-white transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            Task: {task.taskId}
            <StatusBadge status={task.status} />
          </h1>
          {['PENDING', 'ASSIGNED', 'RUNNING', 'SCHEDULED'].includes(task.status) && (
            <button
              onClick={handleCancel}
              disabled={cancelTaskMutation.isPending}
              className="flex items-center gap-2 px-3 py-1.5 bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 text-red-400 rounded-lg text-sm font-medium transition-colors"
            >
              <XCircle size={16} />
              {cancelTaskMutation.isPending ? 'Đang hủy...' : 'Hủy tác vụ'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Task Info */}
        <div className="glass-card rounded-xl p-6 border border-white/5 space-y-4">
          <h3 className="text-lg font-medium text-white mb-4">Task Details</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Job ID</span>
              <span className="text-blue-400 font-medium">{task.job?.jobId || 'None'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Type</span>
              <span className="text-purple-400 font-medium">{task.type}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Timeout</span>
              <span className="text-amber-400 font-medium">{task.timeoutSeconds || 60}s</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Retries</span>
              <span className="text-gray-300">{task.retryCount} / {task.maxRetries}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Created</span>
              <span className="text-gray-300">{getRelativeTime(task.createdAt)}</span>
            </div>
          </div>
          
          <div className="pt-4 border-t border-white/5">
            <h4 className="text-gray-500 text-xs mb-2 uppercase tracking-wider">Payload</h4>
            <div className="bg-[#0f1219] p-3 rounded-lg border border-white/5 font-mono text-xs text-gray-400 overflow-x-auto">
              {task.payload || '{}'}
            </div>
          </div>
        </div>

        {/* Retry/Recovery Visualization */}
        <div className="md:col-span-2 glass-card rounded-xl p-6 border border-white/5">
          <h3 className="text-lg font-medium text-white mb-6 flex items-center gap-2">
            <RotateCcw size={18} className="text-blue-500" />
            Execution Timeline & Recovery
          </h3>
          
          {attemptsLoading ? (
            <div className="text-gray-500 text-sm">Loading attempts...</div>
          ) : attempts && attempts.length > 0 ? (
            <div className="space-y-0 relative before:absolute before:inset-0 before:ml-[1.15rem] before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-white/10 before:to-transparent">
              {attempts.sort((a,b) => a.attemptNumber - b.attemptNumber).map((attempt) => (
                <div key={attempt.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active py-4">
                  
                  {/* Timeline Dot */}
                  <div className={`flex items-center justify-center w-10 h-10 rounded-full border-4 border-[#0B0E14] shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 ${
                    attempt.status === 'COMPLETED' ? 'bg-green-500' :
                    attempt.status === 'FAILED' ? 'bg-red-500' : 'bg-blue-500'
                  }`}>
                    {attempt.status === 'COMPLETED' ? <CheckCircle size={14} className="text-white"/> :
                     attempt.status === 'FAILED' ? <AlertCircle size={14} className="text-white"/> : 
                     <Activity size={14} className="text-white"/>}
                  </div>
                  
                  {/* Card */}
                  <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] glass-card p-4 rounded-xl border border-white/5">
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-white">Attempt #{attempt.attemptNumber}</span>
                      <StatusBadge status={attempt.status} size="sm" />
                    </div>
                    
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center gap-2 text-gray-400">
                        <Server size={12} className="text-blue-400" /> {attempt.worker?.workerId || 'Unassigned'}
                      </div>
                      <div className="flex items-center gap-2 text-gray-400">
                        <Clock size={12} className="text-gray-500" /> 
                        {attempt.startedAt ? getRelativeTime(attempt.startedAt) : 'Pending'}
                      </div>
                      
                      {attempt.errorMessage && (
                        <div className="mt-2 p-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded">
                          {attempt.errorMessage}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-gray-500 text-sm">No execution attempts recorded yet.</div>
          )}
        </div>
        
        {/* Results */}
        <div className="md:col-span-3 glass-card rounded-xl p-6 border border-white/5">
          <h3 className="text-lg font-medium text-white mb-4">Task Results</h3>
          {resultsLoading ? (
            <div className="text-gray-500 text-sm">Loading results...</div>
          ) : results && results.length > 0 ? (
            <div className="space-y-4">
              {results.map(res => (
                <div key={res.id} className="bg-[#0f1219] p-4 rounded-xl border border-white/5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={res.status} size="sm" />
                      <span className="text-xs text-gray-500">by {res.worker?.workerId || 'Unknown'}</span>
                    </div>
                    <span className="text-xs text-gray-500">{getRelativeTime(res.createdAt)}</span>
                  </div>
                  
                  {res.errorMessage && (
                     <div className="mb-3 p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg">
                       {res.errorMessage}
                     </div>
                  )}
                  
                  {res.result && (
                    <div>
                      <h4 className="text-gray-500 text-xs mb-2 uppercase tracking-wider">Output Result</h4>
                      {(() => {
                        try {
                          const parsed = JSON.parse(res.result);
                          return (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-black/40 p-4 rounded-xl border border-white/5">
                              {Object.entries(parsed).map(([k, v]) => (
                                <div key={k}>
                                  <div className="text-xs text-gray-500 mb-1 font-medium">{k}</div>
                                  <div className="text-sm text-green-400 font-mono">
                                    {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                                  </div>
                                </div>
                              ))}
                            </div>
                          );
                        } catch (e) {
                          return (
                            <div className="bg-black/60 p-3 rounded-lg font-mono text-xs text-green-400 overflow-x-auto">
                              {res.result}
                            </div>
                          );
                        }
                      })()}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
             <div className="text-gray-500 text-sm">No final result available yet.</div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
