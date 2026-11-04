import type { ComponentType, SVGProps } from 'react';
import { cn } from '@/utils';

type IconComponent = ComponentType<SVGProps<SVGSVGElement> & { size?: number | string }>;

interface EmptyStateProps {
  title: string;
  message: string;
  icon: IconComponent;
  className?: string;
}

export function EmptyState({ title, message, icon: Icon, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center p-12 text-center border border-dashed border-white/10 rounded-xl bg-gray-900/20', className)}>
      <div className="mb-4 text-gray-600">
        <Icon className="w-12 h-12" strokeWidth={1.5} />
      </div>
      <h3 className="text-lg font-medium text-gray-200 mb-1">{title}</h3>
      <p className="text-sm text-gray-500 max-w-sm">{message}</p>
    </div>
  );
}
