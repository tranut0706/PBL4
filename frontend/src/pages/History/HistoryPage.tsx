import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Filter, Server } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTaskAttempts } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRelativeTime } from '@/utils';

export default function HistoryPage() {
  const { data: attempts, isLoading } = useTaskAttempts();
  const [searchTerm, setSearchTerm] = useState('');

  const filtered = attempts?.filter(a => 
    a.task.taskId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    a.worker?.workerId.toLowerCase().includes(searchTerm.toLowerCase())
  ).sort((a, b) => {
    const dateDifference = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    return dateDifference || b.attemptNumber - a.attemptNumber;
  }) || [];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-6xl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Global Execution Timeline</h1>
          <p className="text-sm text-gray-400 mt-1">Audit log of all task execution attempts and recoveries.</p>
        </div>
        
        <div className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <input 
              type="text" 
              placeholder="Search Task ID or Worker..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-64 bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500 transition-colors"
            />
          </div>
          <button className="flex items-center gap-2 px-4 py-2 bg-black/40 border border-white/10 rounded-lg text-sm text-gray-300 hover:text-white transition-colors">
            <Filter className="h-4 w-4" /> Filter
          </button>
        </div>
      </div>

      <div className="glass-card rounded-xl p-6">
        {isLoading ? (
          <div className="text-center py-12 text-gray-500">Loading timeline...</div>
        ) : filtered.length === 0 ? (
           <div className="text-center py-12 text-gray-500">No execution history found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-white/10 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Task</th>
                  <th className="px-4 py-3 font-medium">Attempt</th>
                  <th className="px-4 py-3 font-medium">Worker</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Started</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filtered.map((attempt) => (
                  <tr key={attempt.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-4 py-4">
                      <Link to={`/tasks/${attempt.task.taskId}`} className="font-medium text-blue-600 hover:text-blue-500">
                        {attempt.task.taskId}
                      </Link>
                      {attempt.errorMessage && <div className="mt-1 max-w-xs truncate text-xs text-red-500" title={attempt.errorMessage}>{attempt.errorMessage}</div>}
                    </td>
                    <td className="px-4 py-4 text-gray-500">#{attempt.attemptNumber}</td>
                    <td className="px-4 py-4 text-gray-500">
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <Server size={14} className="text-blue-400" /> {attempt.worker?.workerId || 'Unassigned'}
                      </span>
                    </td>
                    <td className="px-4 py-4"><StatusBadge status={attempt.status} size="sm" /></td>
                    <td className="px-4 py-4 text-gray-500">{attempt.startedAt ? getRelativeTime(attempt.startedAt) : 'Pending'}</td>
                    <td className="px-4 py-4 text-gray-500">{getRelativeTime(attempt.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
}
