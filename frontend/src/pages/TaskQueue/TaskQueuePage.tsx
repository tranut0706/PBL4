import { motion } from 'framer-motion';
import { Layers, Database, ArrowRight, Server, PlayCircle, CheckCircle2, XCircle, ListFilter } from 'lucide-react';
import { useDashboard, useTasks } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRelativeTime } from '@/utils';
import { Link } from 'react-router-dom';

export default function TaskQueuePage() {
  const { data: dashboard, isLoading: dashLoading } = useDashboard();
  const { data: tasks, isLoading: tasksLoading } = useTasks();

  const isLoading = dashLoading || tasksLoading;

  // Tính toán số liệu thực tế chính xác từ danh sách tasks
  const pendingTasks = tasks?.filter(t => t.status === 'PENDING' || t.status === 'SCHEDULED').length ?? dashboard?.pendingTasks ?? 0;
  const runningTasks = tasks?.filter(t => t.status === 'RUNNING' || t.status === 'ASSIGNED').length ?? dashboard?.runningTasks ?? 0;
  const completedTasks = tasks?.filter(t => t.status === 'COMPLETED').length ?? dashboard?.completedTasks ?? 0;
  const failedTasks = tasks?.filter(t => t.status === 'FAILED').length ?? dashboard?.failedTasks ?? 0;

  const totalWorkers = dashboard?.totalWorkers ?? 0;
  const offlineWorkers = dashboard?.offlineWorkers ?? 0;
  const activeNodes = Math.max(0, totalWorkers - offlineWorkers);

  // Danh sách các task đang chờ hoặc đang xử lý trong pipeline
  const queueTasks = (tasks ?? []).filter(t => ['PENDING', 'SCHEDULED', 'ASSIGNED', 'RUNNING'].includes(t.status));

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2.5">
          <Layers className="text-blue-600 h-7 w-7" />
          Task Queue Pipeline
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Luồng điều phối tác vụ theo thời gian thực: Hàng đợi (Pending) → Scheduler → Load Balancer → Worker thực thi → Hoàn thành / Thất bại.
        </p>
      </div>

      {/* Pipeline Diagram Card */}
      <div className="glass-card rounded-2xl p-6 lg:p-8 bg-white border border-slate-200 shadow-sm relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4 relative z-10">
          {/* PENDING */}
          <PipelineNode
            icon={Database}
            title="PENDING QUEUE"
            count={isLoading ? '—' : pendingTasks}
            sub="Trong hàng đợi"
            color="border-amber-200 bg-amber-50 text-amber-700"
            iconBg="bg-amber-100 text-amber-600"
          />

          <Arrow />

          {/* SCHEDULER */}
          <PipelineNode
            icon={Layers}
            title="SCHEDULER CORE"
            count="Active"
            sub="TCP :9000"
            color="border-purple-200 bg-purple-50 text-purple-700"
            iconBg="bg-purple-100 text-purple-600"
            isProcessing
          />

          <Arrow />

          {/* WORKER */}
          <PipelineNode
            icon={Server}
            title="WORKER"
            count={isLoading ? '—' : activeNodes}
            sub="Active Nodes"
            color="border-blue-200 bg-blue-50 text-blue-700"
            iconBg="bg-blue-100 text-blue-600"
            isProcessing
          />

          <Arrow />

          {/* EXECUTION & RESULTS */}
          <div className="flex flex-col gap-3 w-full lg:w-auto items-center">
            {/* RUNNING */}
            <PipelineNode
              icon={PlayCircle}
              title="RUNNING"
              count={isLoading ? '—' : runningTasks}
              sub="Đang thực thi"
              color="border-cyan-200 bg-cyan-50 text-cyan-700"
              iconBg="bg-cyan-100 text-cyan-600"
              isProcessing={runningTasks > 0}
            />

            {/* RESULTS: SUCCESS & FAILED */}
            <div className="flex gap-3 w-full justify-center">
              <PipelineNode
                icon={CheckCircle2}
                title="SUCCESS"
                count={isLoading ? '—' : completedTasks}
                color="border-emerald-200 bg-emerald-50 text-emerald-700"
                iconBg="bg-emerald-100 text-emerald-600"
                small
              />
              <PipelineNode
                icon={XCircle}
                title="FAILED"
                count={isLoading ? '—' : failedTasks}
                color="border-rose-200 bg-rose-50 text-rose-700"
                iconBg="bg-rose-100 text-rose-600"
                small
              />
            </div>
          </div>
        </div>
      </div>

      {/* Danh sách Task đang trong hàng đợi xử lý */}
      <div className="glass-card rounded-xl p-6 bg-white border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
            <ListFilter size={18} className="text-blue-600" />
            Các Tác vụ Đang Xếp Hàng & Xử lý (Queue Items)
          </h3>
          <span className="text-xs text-slate-500 font-medium">
            {queueTasks.length} tác vụ đang hoạt động
          </span>
        </div>

        {queueTasks.length === 0 ? (
          <div className="text-center py-8 text-slate-400 text-sm italic">
            Hiện tại không có tác vụ nào đang chờ hoặc đang thực thi trong hàng đợi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 bg-slate-50">
                <tr>
                  <th className="px-4 py-3 font-semibold">Task ID</th>
                  <th className="px-4 py-3 font-semibold">Loại</th>
                  <th className="px-4 py-3 font-semibold">Trạng thái</th>
                  <th className="px-4 py-3 font-semibold">Worker</th>
                  <th className="px-4 py-3 font-semibold">Lần thử</th>
                  <th className="px-4 py-3 font-semibold text-right">Khởi tạo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {queueTasks.map(t => (
                  <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-blue-600">
                      <Link to={`/tasks/${t.taskId}`} className="hover:underline">{t.taskId}</Link>
                      {t.job?.jobId && <div className="text-[11px] text-slate-400 font-normal">Job: {t.job.jobId}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded font-mono font-semibold text-xs bg-purple-100 text-purple-700 border border-purple-200">
                        {t.type}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={t.status} size="sm" />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {t.workerId || <span className="text-slate-400 italic">Đang chờ điều phối</span>}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                      {t.retryCount} / {t.maxRetries}
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-slate-400">
                      {getRelativeTime(t.createdAt)}
                    </td>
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

function PipelineNode({ icon: Icon, title, count, color, iconBg, sub, isProcessing = false, small = false }: any) {
  return (
    <div className={`flex flex-col items-center border ${color} rounded-2xl p-4 shadow-sm relative transition-all ${small ? 'w-32 py-3' : 'w-44'}`}>
      <div className={`p-3 rounded-full ${iconBg} mb-2 shadow-xs`}>
        <Icon className={small ? "h-5 w-5" : "h-7 w-7"} />
      </div>
      <div className="text-[11px] font-bold tracking-wider uppercase mb-1 opacity-80 text-center">{title}</div>
      <div className={`font-mono font-extrabold ${small ? 'text-xl' : 'text-3xl'}`}>
        {count}
      </div>
      {sub && <div className="text-[11px] text-slate-500 mt-0.5 font-medium">{sub}</div>}

      {isProcessing && (
        <span className="absolute top-2 right-2 flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
        </span>
      )}
    </div>
  );
}

function Arrow() {
  return (
    <div className="hidden lg:flex flex-col items-center justify-center text-slate-400 px-1">
      <motion.div
        animate={{ x: [0, 6, 0] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        <ArrowRight className="h-5 w-5 text-slate-400" />
      </motion.div>
    </div>
  );
}
