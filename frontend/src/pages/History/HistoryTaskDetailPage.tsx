import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Server,
  Terminal,
  Copy,
  Check,
  Clock,
  AlertCircle,
  RotateCcw,
  Timer
} from 'lucide-react';
import { useTask, useTaskAttempts } from '@/hooks/useDashboard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { getRelativeTime } from '@/utils';

function formatDuration(startStr?: string | null, endStr?: string | null) {
  if (!startStr || !endStr) return null;
  const start = new Date(startStr).getTime();
  const end = new Date(endStr).getTime();
  const diffMs = Math.max(0, end - start);
  if (diffMs < 1000) return `${diffMs}ms`;
  if (diffMs < 60000) return `${(diffMs / 1000).toFixed(1)}s`;
  const mins = Math.floor(diffMs / 60000);
  const secs = Math.floor((diffMs % 60000) / 1000);
  return `${mins}m ${secs}s`;
}

function formatTime(dateStr?: string | null) {
  if (!dateStr) return '--:--:--';
  const d = new Date(dateStr);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export default function HistoryTaskDetailPage() {
  const { taskId } = useParams<{ taskId: string }>();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const { data: task, isLoading: taskLoading } = useTask(taskId);
  const { data: attempts, isLoading: attemptsLoading } = useTaskAttempts(taskId);

  if (taskLoading) return <div className="p-8 text-slate-500">Đang tải lịch sử thực thi task...</div>;
  if (!task) return <div className="p-8 text-rose-500">Không tìm thấy task</div>;

  // Sắp xếp các attempts theo số lần thử (attemptNumber)
  const sortedAttempts = (attempts ?? [])
    .slice()
    .sort((a, b) => (a.attemptNumber ?? 1) - (b.attemptNumber ?? 1));

  interface LogLine {
    time: string;
    level: 'INFO' | 'WARN' | 'ERROR' | 'SUCCESS';
    tag: string;
    text: string;
    subtext?: string;
  }

  const terminalTrace: LogLine[] = [];

  // 1. Giai đoạn nạp vào TaskQueue (Core)
  terminalTrace.push({
    time: formatTime(task.createdAt),
    level: 'INFO',
    tag: 'CORE:QUEUE',
    text: `Task ${task.taskId} được đưa vào hàng đợi TaskQueue (Job=${task.job?.jobId || 'Standalone'}, Type=${task.type}, Timeout=${task.timeoutSeconds || 60}s)`
  });

  if (task.payload && task.payload !== '{}') {
    terminalTrace.push({
      time: formatTime(task.createdAt),
      level: 'INFO',
      tag: 'CORE:PAYLOAD',
      text: `Dữ liệu Payload đầu vào: ${task.payload}`
    });
  }

  // 2. Các lượt điều phối, thực thi và Thử lại (Retry) trên Worker của đúng task này
  sortedAttempts.forEach((att) => {
    const attNum = att.attemptNumber ?? 1;
    const workerName = att.worker?.workerId || 'unknown-worker';
    const isRetry = attNum > 1;

    if (isRetry) {
      terminalTrace.push({
        time: formatTime(att.createdAt || att.startedAt),
        level: 'WARN',
        tag: 'CORE:RECOVERY',
        text: `RecoveryManager thu hồi task ${task.taskId} sau sự cố -> Kích hoạt Lượt thử lại (Retry #${attNum}/${task.maxRetries})`
      });
    }

    // Điều phối từ Scheduler
    terminalTrace.push({
      time: formatTime(att.startedAt || att.createdAt),
      level: 'INFO',
      tag: 'SCHEDULER',
      text: `Dispatcher giao task ${task.taskId} (Lần #${attNum}) -> Gửi qua TCP Socket :9000 tới '${workerName}'`
    });

    // Worker tiếp nhận
    terminalTrace.push({
      time: formatTime(att.startedAt || att.createdAt),
      level: 'INFO',
      tag: `WORKER:${workerName}`,
      text: `Worker '${workerName}' nhận gói tin TASK|${task.taskId}|${task.type} -> Đưa vào ThreadPool đa luồng để thực thi...`
    });

    // Kết quả của lượt thử này
    if (att.status === 'COMPLETED') {
      const duration = formatDuration(att.startedAt, att.completedAt);
      terminalTrace.push({
        time: formatTime(att.completedAt || att.startedAt),
        level: 'SUCCESS',
        tag: `WORKER:${workerName}`,
        text: `Worker '${workerName}' thực thi THÀNH CÔNG -> Gửi phản hồi TCP: TASK_COMPLETE|${task.taskId}`,
        subtext: duration ? `Thời gian xử lý: ${duration}` : undefined
      });
    } else if (att.status === 'FAILED') {
      terminalTrace.push({
        time: formatTime(att.completedAt || att.startedAt),
        level: 'ERROR',
        tag: `WORKER:${workerName}`,
        text: `Lần thử #${attNum} trên Worker '${workerName}' THẤT BẠI`,
        subtext: att.errorMessage ? `Nguyên nhân: ${att.errorMessage}` : 'Nguyên nhân: Worker mất kết nối Socket hoặc quá thời gian xử lý (Timeout)'
      });
    }
  });

  // 3. Kết thúc vòng đời của Task
  if (task.status === 'COMPLETED') {
    terminalTrace.push({
      time: formatTime(task.updatedAt),
      level: 'SUCCESS',
      tag: 'SYSTEM',
      text: `Task ${task.taskId} HOÀN TẤT THÀNH CÔNG -> Đã lưu kết quả TaskResult vào MySQL & Bắn WebSocket đồng bộ lên Dashboard`
    });
  } else if (task.status === 'FAILED') {
    terminalTrace.push({
      time: formatTime(task.updatedAt),
      level: 'ERROR',
      tag: 'SYSTEM',
      text: `Task ${task.taskId} THẤT BẠI VĨNH VIỄN sau ${task.retryCount} lần thử lại (đạt ngưỡng tối đa maxRetries=${task.maxRetries})`
    });
  } else if (task.status === 'RUNNING' || task.status === 'ASSIGNED') {
    terminalTrace.push({
      time: formatTime(task.updatedAt),
      level: 'INFO',
      tag: 'SYSTEM',
      text: `Task ${task.taskId} đang được thực thi trên Worker '${task.workerId || 'Worker'}'...`
    });
  }

  const copyTerminalText = () => {
    const raw = terminalTrace
      .map(l => `[${l.time}] [${l.level.padEnd(7)}] [${l.tag}] ${l.text} ${l.subtext ? `(${l.subtext})` : ''}`)
      .join('\n');
    navigator.clipboard.writeText(raw);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-none space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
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
              <Clock size={22} className="text-blue-600" />
              <h1 className="text-2xl font-bold text-slate-900">Lịch sử Thực thi: {task.taskId}</h1>
              <StatusBadge status={task.status} />
              <span className="text-xs px-2 py-0.5 rounded font-mono font-semibold bg-purple-100 text-purple-700 border border-purple-200">
                {task.type}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Chi tiết các lần thử (Attempts), điều phối qua TCP Socket và tiến trình khôi phục lỗi (Failover).
            </p>
          </div>
        </div>
      </div>

      {/* Terminal / Activity Log Console View (Light Theme Matching Rest of App) */}
      <div className="glass-card rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm flex flex-col">
        {/* Terminal Top Window Bar */}
        <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-rose-400 inline-block" />
            <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
            <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block" />
            <span className="ml-2 font-mono text-xs text-slate-700 flex items-center gap-1.5 font-semibold">
              <Terminal size={14} className="text-blue-600" />
              core-scheduler.log — task-trace://{task.taskId}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={copyTerminalText}
              className="text-slate-600 hover:text-slate-900 text-xs flex items-center gap-1 px-2.5 py-1 rounded bg-white hover:bg-slate-100 border border-slate-200 shadow-xs transition-colors"
              title="Sao chép toàn bộ log terminal"
            >
              {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
              <span className="font-mono">{copied ? 'Đã chép' : 'Copy'}</span>
            </button>
          </div>
        </div>

        {/* Terminal Output Stream */}
        <div className="p-4 font-mono text-xs overflow-y-auto space-y-2 min-h-[300px] max-h-[460px] custom-scrollbar bg-slate-900 text-slate-100">
          {attemptsLoading ? (
            <div className="text-slate-400 py-6 text-center">Đang tải nhật ký luồng từ Core...</div>
          ) : terminalTrace.length === 0 ? (
            <div className="text-slate-400 py-6 text-center">Chưa có nhật ký hoạt động cho task này.</div>
          ) : (
            terminalTrace.map((log, index) => {
              let tagClass = 'text-blue-400 font-bold';
              let levelClass = 'text-slate-400 font-semibold';

              if (log.level === 'SUCCESS') {
                tagClass = 'text-emerald-400 font-bold';
                levelClass = 'text-emerald-400 font-bold';
              } else if (log.level === 'ERROR') {
                tagClass = 'text-rose-400 font-bold';
                levelClass = 'text-rose-400 font-bold';
              } else if (log.level === 'WARN') {
                tagClass = 'text-amber-400 font-bold';
                levelClass = 'text-amber-400 font-bold';
              }

              return (
                <div key={index} className="flex items-start gap-2.5 leading-relaxed hover:bg-white/5 px-2 py-1 rounded transition-colors">
                  <span className="text-slate-500 select-none shrink-0 font-mono text-[11px] mt-0.5">{log.time}</span>
                  <span className={`shrink-0 text-[11px] font-mono ${levelClass}`}>[{log.level.padEnd(5)}]</span>
                  <span className={`shrink-0 text-[11px] font-mono ${tagClass}`}>[{log.tag}]</span>
                  <div className="flex-1 break-words">
                    <span className={
                      log.level === 'ERROR'
                        ? 'text-rose-200'
                        : log.level === 'SUCCESS'
                        ? 'text-emerald-200'
                        : log.level === 'WARN'
                        ? 'text-amber-200'
                        : 'text-slate-200'
                    }>
                      {log.text}
                    </span>
                    {log.subtext && (
                      <div className="text-[11px] text-slate-400 mt-1 pl-3 border-l-2 border-slate-700 italic">
                        ↳ {log.subtext}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Terminal Bottom Status Bar */}
        <div className="bg-slate-50 px-4 py-2.5 border-t border-slate-200 flex items-center justify-between text-xs font-mono text-slate-600">
          <div className="flex items-center gap-3">
            <span>Attempts: <strong className="text-slate-900">{sortedAttempts.length}</strong></span>
            <span>•</span>
            <span>Retries: <strong className="text-amber-600">{task.retryCount}/{task.maxRetries}</strong></span>
            <span>•</span>
            <span>Worker: <strong className="text-blue-600">{task.workerId || 'None'}</strong></span>
          </div>
          <div>
            Exit Status: <span className={
              task.status === 'COMPLETED'
                ? 'text-emerald-600 font-bold'
                : task.status === 'FAILED'
                ? 'text-rose-600 font-bold'
                : 'text-amber-600 font-bold'
            }>{task.status}</span>
          </div>
        </div>
      </div>

      {/* Chi tiết Lịch sử Thực thi & Lần thử (Task Attempts Card) */}
      <div className="glass-card rounded-xl p-5 border border-slate-200 bg-white shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
          <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <RotateCcw size={16} className="text-blue-600" />
            Chi tiết các Lần chạy (Attempts & Failovers)
          </h3>
          <span className="text-xs text-slate-500 font-mono">
            {sortedAttempts.length} lượt chạy
          </span>
        </div>

        {attemptsLoading ? (
          <div className="text-slate-500 text-xs py-4 text-center">Đang tải danh sách attempts...</div>
        ) : sortedAttempts.length === 0 ? (
          <div className="text-slate-400 text-xs py-4 text-center italic">
            Chưa có lượt chạy (attempt) nào được ghi nhận.
          </div>
        ) : (
          <div className="space-y-2.5">
            {sortedAttempts.map((att) => {
              const duration = formatDuration(att.startedAt, att.completedAt);
              const isSuccess = att.status === 'COMPLETED';
              const isFail = att.status === 'FAILED';
              return (
                <div
                  key={att.id}
                  className={`p-3.5 rounded-lg border text-xs transition-colors ${
                    isSuccess
                      ? 'bg-emerald-50/50 border-emerald-200 text-slate-800'
                      : isFail
                      ? 'bg-rose-50/50 border-rose-200 text-slate-800'
                      : 'bg-slate-50 border-slate-200 text-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded font-mono font-bold text-xs ${
                        isSuccess
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : isFail
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : 'bg-blue-100 text-blue-800 border border-blue-300'
                      }`}>
                        Lần thứ #{att.attemptNumber ?? 1} {att.attemptNumber === 1 ? '(Ban đầu)' : '(Retry)'}
                      </span>
                      <StatusBadge status={att.status} size="sm" />
                    </div>
                    <span className="text-slate-400 text-[11px]">{getRelativeTime(att.createdAt || att.startedAt || '')}</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-slate-600 mt-2 font-mono text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <Server size={13} className="text-blue-500 shrink-0" />
                      <span>Worker: <strong className="text-slate-900">{att.worker?.workerId || 'unknown'}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock size={13} className="text-amber-500 shrink-0" />
                      <span>Bắt đầu: {formatTime(att.startedAt)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Timer size={13} className="text-purple-500 shrink-0" />
                      <span>Thời lượng: <strong>{duration || '—'}</strong></span>
                    </div>
                  </div>

                  {att.errorMessage && (
                    <div className="mt-2.5 p-2 bg-rose-100/70 border border-rose-200 rounded text-rose-700 text-[11px] flex items-center gap-1.5">
                      <AlertCircle size={13} className="shrink-0 text-rose-600" />
                      <span>{att.errorMessage}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </motion.div>
  );
}
