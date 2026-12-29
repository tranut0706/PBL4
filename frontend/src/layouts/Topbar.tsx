import { Users } from 'lucide-react';
import { useWorkers } from '@/hooks/useDashboard';

export interface TopbarProps {
  title: string;
  subtitle?: string;
}

export function Topbar({ title, subtitle }: TopbarProps) {
  const { data: workers } = useWorkers();
  const total = workers?.length ?? 0;
  const online = workers?.filter(w => w.status !== 'OFFLINE').length ?? 0;

  return (
    <div className="sticky top-0 z-40 flex h-16 items-center justify-between px-6 bg-white/90 backdrop-blur-xl border-b border-slate-200">
      {/* Left side */}
      <div className="flex flex-col">
        <h1 className="text-lg font-semibold text-slate-900 leading-tight">{title}</h1>
        {subtitle && <span className="text-sm text-slate-500 leading-tight">{subtitle}</span>}
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4">
        {/* System Status */}
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse" />
          <span className="text-xs font-medium text-green-500">System Operational</span>
        </div>

        {/* Workers Online */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200">
          <Users className="w-3.5 h-3.5 text-blue-500" />
          <span className="text-xs font-medium text-slate-700">{online} / {total} Online</span>
        </div>
      </div>
    </div>
  );
}
