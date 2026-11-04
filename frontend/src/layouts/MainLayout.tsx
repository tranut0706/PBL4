import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { useWebSocket } from '@/hooks/useWebSocket';

export function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);

  useWebSocket();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      <Sidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed(!collapsed)} />
      
      <motion.div
        initial={false}
        animate={{ marginLeft: collapsed ? 80 : 256 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="flex flex-col min-h-screen"
      >
        <Topbar title="Overview" subtitle="Monitor your distributed job scheduling system" />
        
        <main className="flex-1 p-6 max-w-full overflow-x-hidden">
          <Outlet />
        </main>
      </motion.div>
    </div>
  );
}
