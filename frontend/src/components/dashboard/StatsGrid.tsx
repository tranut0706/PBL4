import React from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Zap, CheckCircle, XCircle, Server, Layers } from 'lucide-react';
import { MetricCard } from '@/components/ui/MetricCard';
import { CardSkeleton } from '@/components/ui/LoadingState';
import type { DashboardResponse } from '@/types';

interface StatsGridProps {
  data: DashboardResponse | undefined;
  isLoading: boolean;
}

export const StatsGrid: React.FC<StatsGridProps> = ({ data, isLoading }) => {
  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    );
  }

  const workersOnline = data.totalWorkers - data.offlineWorkers;
  
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <motion.div 
      className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
      variants={container}
      initial="hidden"
      animate="show"
    >
      <motion.div variants={item}>
        <MetricCard
          title="Total Jobs"
          value={data.totalJobs}
          icon={Briefcase}
          color="purple"
          trend={{ value: 12.5, isPositive: true }}
          sparklineData={[30,45,28,55,43,65,48,72,55,80,65,92]}
        />
      </motion.div>
      <motion.div variants={item}>
        <MetricCard
          title="Running Tasks"
          value={data.runningTasks}
          icon={Zap}
          color="blue"
          trend={{ value: 8.2, isPositive: true }}
          sparklineData={[5,12,8,15,22,18,25,20,27,22,30,27]}
        />
      </motion.div>
      <motion.div variants={item}>
        <MetricCard
          title="Completed"
          value={data.completedTasks}
          icon={CheckCircle}
          color="green"
          trend={{ value: 15.3, isPositive: true }}
          sparklineData={[100,120,140,130,160,150,180,170,200,190,220,210]}
        />
      </motion.div>
      <motion.div variants={item}>
        <MetricCard
          title="Failed"
          value={data.failedTasks}
          icon={XCircle}
          color="red"
          trend={{ value: 3.1, isPositive: false }}
          sparklineData={[8,12,6,10,4,8,3,6,5,4,3,5]}
        />
      </motion.div>
      <motion.div variants={item}>
        <MetricCard
          title="Workers Online"
          value={`${workersOnline} / ${data.totalWorkers}`}
          icon={Server}
          color="cyan"
          subtitle={`${data.busyWorkers} busy, ${data.idleWorkers} idle`}
        />
      </motion.div>
      <motion.div variants={item}>
        <MetricCard
          title="Queue Size"
          value={data.queueSize ?? data.pendingTasks}
          icon={Layers}
          color="yellow"
          trend={{ value: data.retryRate ?? 5.2, isPositive: false }}
          subtitle={data.throughputPerMinute ? `${data.throughputPerMinute.toFixed(1)} tasks/min` : undefined}
        />
      </motion.div>
    </motion.div>
  );
};
