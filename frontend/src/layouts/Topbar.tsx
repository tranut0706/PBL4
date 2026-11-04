import { Bell, Search, Users } from 'lucide-react';

export interface TopbarProps {
  title: string;
  subtitle?: string;
}

export function Topbar({ title, subtitle }: TopbarProps) {
  return (
    <div className="sticky top-0 z-40 flex h-16 items-center justify-between px-6 bg-white/90 backdrop-blur-xl border-b border-slate-200">
      {/* Left side */}
      <div className="flex flex-col">
        <h1 className="text-lg font-semibold text-slate-900 leading-tight">{title}</h1>
        {subtitle && <span className="text-sm text-slate-500 leading-tight">{subtitle}</span>}
      </div>

      {/* Right side */}
      <div className="flex items-center gap-6">
        {/* System Status */}
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] animate-pulse" />
          <span className="text-xs font-medium text-green-500">System Operational</span>
        </div>

        {/* Workers Online */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200">
          <Users className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-xs font-medium text-slate-600">4 / 5 Online</span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 border-l border-slate-200 pl-6">
          <button className="p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-none">
            <Search className="w-5 h-5" />
          </button>
          <button className="relative p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-none">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 border-2 border-[#0a0e1a]" />
          </button>
        </div>
      </div>
    </div>
  );
}
