import { motion } from 'framer-motion';
import { Layers, Workflow, Scale, Server, CheckCircle, ArrowRight } from 'lucide-react';
import type { DashboardResponse } from '@/types';
import { cn, formatNumber } from '@/utils';
import type { ComponentType, SVGProps } from 'react';

interface TaskQueuePipelineProps {
  data: DashboardResponse | undefined;
}

interface PipelineNodeProps {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  title: string;
  value: string | number;
  iconColor: string;
  borderColor: string;
  valueColor: string;
  bgColor: string;
  delay: number;
}

function PipelineNode({ icon: Icon, title, value, iconColor, borderColor, valueColor, bgColor, delay }: PipelineNodeProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, duration: 0.4 }}
      className="flex flex-col items-center"
    >
      <div className={cn(
        'w-14 h-14 lg:w-16 lg:h-16 rounded-2xl flex items-center justify-center border shadow-lg',
        borderColor, bgColor
      )}>
        <Icon className={cn('w-6 h-6 lg:w-7 lg:h-7', iconColor)} />
      </div>
      <div className="text-center mt-3">
        <div className="text-[10px] lg:text-xs text-gray-500 font-medium tracking-wider uppercase">{title}</div>
        <div className={cn('text-sm lg:text-base font-bold mt-0.5', valueColor)}>
          {typeof value === 'number' ? formatNumber(value) : value}
        </div>
      </div>
    </motion.div>
  );
}

function AnimatedConnector({ delay, dotColor }: { delay: number; dotColor: string }) {
  return (
    <div className="flex-1 flex items-center justify-center px-1 lg:px-2 relative" style={{ marginTop: '-20px' }}>
      <div className="w-full h-[2px] bg-gray-800 relative overflow-hidden rounded-full">
        <motion.div
          className={cn('absolute top-0 left-0 h-full w-3 rounded-full', dotColor)}
          initial={{ x: '-100%' }}
          animate={{ x: '500%' }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear', delay }}
        />
      </div>
      <ArrowRight className="absolute right-0 w-3 h-3 text-gray-600" style={{ marginTop: '0px' }} />
    </div>
  );
}

export function TaskQueuePipeline({ data }: TaskQueuePipelineProps) {
  if (!data) {
    return (
      <div className="glass-card rounded-xl p-6">
        <div className="h-32 flex items-center justify-center">
          <div className="animate-pulse text-gray-600">Loading pipeline...</div>
        </div>
      </div>
    );
  }

  const nodes = [
    {
      icon: Layers, title: 'PENDING', value: data.pendingTasks,
      iconColor: 'text-yellow-400', borderColor: 'border-yellow-500/30',
      valueColor: 'text-yellow-400', bgColor: 'bg-yellow-500/5',
      dotColor: 'bg-yellow-400',
    },
    {
      icon: Workflow, title: 'SCHEDULER', value: 'Active',
      iconColor: 'text-purple-400', borderColor: 'border-purple-500/30',
      valueColor: 'text-purple-400', bgColor: 'bg-purple-500/5',
      dotColor: 'bg-purple-400',
    },
    {
      icon: Scale, title: 'LOAD BALANCER', value: 'Distributing',
      iconColor: 'text-cyan-400', borderColor: 'border-cyan-500/30',
      valueColor: 'text-cyan-400', bgColor: 'bg-cyan-500/5',
      dotColor: 'bg-cyan-400',
    },
    {
      icon: Server, title: 'WORKERS', value: `${data.busyWorkers} Busy`,
      iconColor: 'text-blue-400', borderColor: 'border-blue-500/30',
      valueColor: 'text-blue-400', bgColor: 'bg-blue-500/5',
      dotColor: 'bg-blue-400',
    },
    {
      icon: CheckCircle, title: 'COMPLETED', value: data.completedTasks,
      iconColor: 'text-emerald-400', borderColor: 'border-emerald-500/30',
      valueColor: 'text-emerald-400', bgColor: 'bg-emerald-500/5',
      dotColor: 'bg-emerald-400',
    },
  ];

  return (
    <div className="glass-card rounded-xl p-6">
      <h3 className="text-sm font-medium text-gray-400 mb-6">Task Flow Pipeline</h3>
      <div className="flex items-start justify-between gap-1">
        {nodes.map((node, i) => (
          <div key={node.title} className="contents">
            <PipelineNode {...node} delay={i * 0.1} />
            {i < nodes.length - 1 && (
              <AnimatedConnector delay={i * 0.3} dotColor={node.dotColor} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
