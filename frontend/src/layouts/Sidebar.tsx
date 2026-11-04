import { NavLink,  } from 'react-router-dom';
import { motion,  } from 'framer-motion';
import {
  LayoutDashboard,
  ListTodo,
  Briefcase,
  Server,
  Scale,
  Network,
  Activity,
  Clock,
  Terminal,
  Settings,
  ChevronLeft,
  ChevronRight,
  
  Layers,
} from 'lucide-react';
import { cn } from '@/utils';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

interface NavItem {
  name: string;
  path: string;
  icon: React.ElementType;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    ],
  },
  {
    label: 'Scheduling',
    items: [
      { name: 'Jobs', path: '/jobs', icon: Briefcase },
      { name: 'Tasks', path: '/tasks', icon: ListTodo },
      { name: 'Task Queue', path: '/task-queue', icon: Layers },
    ],
  },
  {
    label: 'Infrastructure',
    items: [
      { name: 'Workers', path: '/workers', icon: Server },
      { name: 'Load Balancing', path: '/load-balancing', icon: Scale },
      { name: 'Network', path: '/network', icon: Network },
    ],
  },
  {
    label: 'Monitoring',
    items: [
      { name: 'System Metrics', path: '/monitoring', icon: Activity },
      { name: 'Execution History', path: '/history', icon: Clock },
      { name: 'Logs', path: '/logs', icon: Terminal },
    ],
  },
  {
    label: 'System',
    items: [
      { name: 'Settings', path: '/settings', icon: Settings },
    ],
  },
];

export function Sidebar({ collapsed, onToggleCollapse }: SidebarProps) {
  ;

  return (
    <motion.div
      initial={false}
      animate={{ width: collapsed ? 80 : 256 }}
      transition={{ duration: 0.3, ease: 'easeInOut' }}
      className="fixed left-0 top-0 bottom-0 z-50 flex flex-col bg-white border-r border-slate-200 overflow-hidden"
    >
      {/* Logo Area */}
      <div className="flex h-16 items-center px-6 border-b border-slate-200 shrink-0 whitespace-nowrap">
        {collapsed ? (
          <div className="flex w-full items-center justify-center font-bold text-xl text-white">
            P4
          </div>
        ) : (
          <div className="flex flex-col">
            <span className="font-bold text-xl text-slate-900">PBL4</span>
            <span className="text-xs text-slate-500">Distributed Scheduler</span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-6 flex flex-col gap-6 custom-scrollbar">
        {navGroups.map((group) => (
          <div key={group.label} className="flex flex-col">
            {/* Group Label */}
            {!collapsed && (
              <span className="px-6 mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
                {group.label}
              </span>
            )}
            
            {/* Nav Items */}
            <div className="flex flex-col gap-1 px-3">
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center h-10 rounded-md transition-colors whitespace-nowrap',
                      isActive
                        ? 'bg-blue-500/10 text-blue-400'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100',
                      collapsed ? 'justify-center px-0' : 'px-3'
                    )
                  }
                  title={collapsed ? item.name : undefined}
                >
                  {({ isActive }) => (
                    <>
                      {/* Active Indicator Left Border */}
                      {isActive && (
                        <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-blue-500 rounded-r-md" />
                      )}
                      
                      <item.icon
                        className={cn(
                          'shrink-0',
                          collapsed ? 'w-6 h-6' : 'w-5 h-5 mr-3'
                        )}
                      />
                      
                      {!collapsed && (
                        <span className="text-sm font-medium">{item.name}</span>
                      )}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Collapse Button */}
      <div className="p-4 border-t border-slate-200 shrink-0 flex items-center justify-center">
        <button
          onClick={onToggleCollapse}
          className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-none"
        >
          {collapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </button>
      </div>
    </motion.div>
  );
}
