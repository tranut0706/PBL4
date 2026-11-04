import { motion } from 'framer-motion';
import { cn, formatNumber } from '@/utils';
import type { ComponentType, SVGProps } from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

type IconComponent = ComponentType<SVGProps<SVGSVGElement> & { size?: number | string }>;

interface MetricCardProps {
  title: string;
  value: number | string;
  icon: IconComponent;
  trend?: { value: number; isPositive: boolean };
  subtitle?: string;
  color: 'blue' | 'green' | 'red' | 'yellow' | 'purple' | 'cyan';
  sparklineData?: number[];
  className?: string;
}

const colorMap = {
  blue: { bg: 'bg-blue-500/10', text: 'text-blue-400', stroke: '#60a5fa' },
  green: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', stroke: '#34d399' },
  red: { bg: 'bg-red-500/10', text: 'text-red-400', stroke: '#f87171' },
  yellow: { bg: 'bg-yellow-500/10', text: 'text-yellow-400', stroke: '#facc15' },
  purple: { bg: 'bg-purple-500/10', text: 'text-purple-400', stroke: '#c084fc' },
  cyan: { bg: 'bg-cyan-500/10', text: 'text-cyan-400', stroke: '#22d3ee' },
};

function MiniSparkline({ data, color }: { data: number[]; color: string }) {
  if (!data || data.length === 0) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const width = 100;
  const height = 30;

  const points = data
    .map((val, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * height;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg className="w-full h-8 mt-2" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
        className="opacity-70"
      />
    </svg>
  );
}

export function MetricCard({
  title,
  value,
  icon: Icon,
  trend,
  subtitle,
  color,
  sparklineData,
  className,
}: MetricCardProps) {
  const colors = colorMap[color];

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className={cn(
        'relative overflow-hidden rounded-xl bg-gray-900/50 p-6 border border-white/5 backdrop-blur-sm transition-colors hover:border-white/10',
        className
      )}
    >
      <div className="flex items-center justify-between mb-4">
        <div className={cn('p-2.5 rounded-full', colors.bg)}>
          <Icon className={cn('w-5 h-5', colors.text)} />
        </div>
        {trend && (
          <div
            className={cn(
              'flex items-center gap-1 text-xs font-medium',
              trend.isPositive ? 'text-emerald-400' : 'text-red-400'
            )}
          >
            {trend.isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
            {Math.abs(trend.value)}%
          </div>
        )}
      </div>

      <div className="space-y-1">
        <h3 className="text-sm font-medium text-gray-400">{title}</h3>
        <div className="text-2xl font-semibold text-gray-50">
          {typeof value === 'number' ? formatNumber(value) : value}
        </div>
        {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
      </div>

      {sparklineData && <MiniSparkline data={sparklineData} color={colors.stroke} />}
    </motion.div>
  );
}
