import { motion } from 'framer-motion';
import { Layers, Database, ArrowRight, Server, PlayCircle, CheckCircle, XCircle } from 'lucide-react';
import { useDashboard } from '@/hooks/useDashboard';
import { CardSkeleton } from '@/components/ui/LoadingState';

export default function TaskQueuePage() {
  const { data, isLoading } = useDashboard();

  if (isLoading || !data) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-white">Task Queue Pipeline</h1>
        <CardSkeleton className="h-64" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div>
        <h1 className="text-2xl font-bold text-white">Task Queue Pipeline</h1>
        <p className="text-sm text-gray-400 mt-1">Real-time flow of tasks through the distributed system.</p>
      </div>

      <div className="glass-card rounded-xl p-8 relative overflow-hidden">
        {/* Animated background grid */}
        <div className="absolute inset-0  opacity-20 mix-blend-overlay pointer-events-none"></div>
        
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 relative z-10">
          
          <PipelineNode 
            icon={Database} 
            title="PENDING" 
            count={data.pendingTasks} 
            color="border-gray-500 text-gray-300 shadow-gray-500/20"
          />
          <Arrow />
          
          <PipelineNode 
            icon={Layers} 
            title="SCHEDULER" 
            count="Active" 
            color="border-purple-500 text-purple-400 shadow-purple-500/20"
            isProcessing
          />
          <Arrow />

          <PipelineNode 
            icon={Server} 
            title="LOAD BALANCER" 
            count={data.totalWorkers - data.offlineWorkers}
            sub="Nodes"
            color="border-blue-500 text-blue-400 shadow-blue-500/20"
            isProcessing
          />
          <Arrow />

          <div className="flex flex-col gap-4">
            <PipelineNode 
              icon={PlayCircle} 
              title="RUNNING" 
              count={data.runningTasks} 
              color="border-cyan-500 text-cyan-400 shadow-cyan-500/20"
              isProcessing
            />
            <div className="flex gap-4">
              <PipelineNode 
                icon={CheckCircle} 
                title="SUCCESS" 
                count={data.completedTasks} 
                color="border-green-500 text-green-400 shadow-green-500/20"
                small
              />
              <PipelineNode 
                icon={XCircle} 
                title="FAILED" 
                count={data.failedTasks} 
                color="border-red-500 text-red-400 shadow-red-500/20"
                small
              />
            </div>
          </div>
          
        </div>
      </div>
    </motion.div>
  );
}

function PipelineNode({ icon: Icon, title, count, color, sub = "Tasks", isProcessing = false, small = false }: any) {
  return (
    <div className={`flex flex-col items-center bg-black/40 border ${color} rounded-2xl p-4 shadow-xl backdrop-blur-md relative ${small ? 'w-28' : 'w-40'}`}>
      {isProcessing && (
        <motion.div 
          className={`absolute -inset-1 border border-t-transparent border-r-transparent rounded-2xl ${color.split(' ')[0]} opacity-30`}
          animate={{ rotate: 360 }}
          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
        />
      )}
      <div className={`p-3 rounded-full bg-white/5 mb-3 ${color.split(' ')[1]}`}>
        <Icon className={small ? "h-6 w-6" : "h-8 w-8"} />
      </div>
      <div className="text-xs font-bold tracking-wider text-gray-400 mb-1">{title}</div>
      <div className={`font-mono font-bold ${small ? 'text-xl' : 'text-3xl'} text-white`}>
        {count}
      </div>
      {!small && <div className="text-xs text-gray-500">{sub}</div>}
    </div>
  );
}

function Arrow() {
  return (
    <div className="hidden md:flex flex-col items-center justify-center text-gray-600 px-2">
      <motion.div
        animate={{ x: [0, 10, 0] }}
        transition={{ duration: 1.5, repeat: Infinity }}
      >
        <ArrowRight className="h-6 w-6" />
      </motion.div>
    </div>
  );
}
