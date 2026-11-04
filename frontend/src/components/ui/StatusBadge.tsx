import { motion } from 'framer-motion';
import { cn, getStatusBgColor, getStatusDotColor } from '@/utils';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
  showDot?: boolean;
  className?: string;
}

export function StatusBadge({ status, size = 'md', showDot = true, className }: StatusBadgeProps) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 rounded-full border font-medium',
      size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs',
      getStatusBgColor(status),
      className
    )}>
      {showDot && (
        <motion.span
          className={cn('h-1.5 w-1.5 rounded-full', getStatusDotColor(status))}
          animate={{ opacity: ['RUNNING', 'BUSY', 'STARTING', 'RETRYING'].includes(status) ? [1, 0.4, 1] : 1 }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      )}
      {status}
    </span>
  );
}
