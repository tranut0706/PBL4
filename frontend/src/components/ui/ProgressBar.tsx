import { motion } from 'framer-motion';
import { cn } from '@/utils';

interface ProgressBarProps {
  value: number;
  color: 'blue' | 'green' | 'red' | 'yellow' | 'purple' | 'cyan';
  size?: 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

const colorMap = {
  blue: 'bg-blue-500',
  green: 'bg-emerald-500',
  red: 'bg-red-500',
  yellow: 'bg-yellow-500',
  purple: 'bg-purple-500',
  cyan: 'bg-cyan-500',
};

export function ProgressBar({ value, color, size = 'sm', showLabel = false, className }: ProgressBarProps) {
  const clampedValue = Math.min(100, Math.max(0, value));
  
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className="flex-1 rounded-full bg-gray-800 overflow-hidden">
        <motion.div
          className={cn(
            'rounded-full',
            colorMap[color],
            size === 'sm' ? 'h-1.5' : 'h-2.5'
          )}
          initial={{ width: 0 }}
          animate={{ width: `${clampedValue}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>
      {showLabel && (
        <span className="text-xs font-medium text-gray-400 w-8 text-right">
          {Math.round(clampedValue)}%
        </span>
      )}
    </div>
  );
}
