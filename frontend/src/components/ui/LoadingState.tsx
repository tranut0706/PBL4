import { Loader2 } from 'lucide-react';
import { cn } from '@/utils';

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('rounded-xl bg-gray-900/50 p-6 border border-white/5 animate-pulse', className)}>
      <div className="flex justify-between items-start mb-4">
        <div className="w-10 h-10 rounded-full bg-gray-800" />
        <div className="w-12 h-4 rounded bg-gray-800" />
      </div>
      <div className="space-y-3">
        <div className="w-24 h-4 rounded bg-gray-800" />
        <div className="w-16 h-8 rounded bg-gray-800" />
        <div className="w-full h-8 rounded bg-gray-800 mt-4" />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('w-full border border-white/5 rounded-lg overflow-hidden', className)}>
      <div className="border-b border-white/5 bg-gray-900/50 p-4">
        <div className="flex gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-4 bg-gray-800 rounded animate-pulse flex-1" />
          ))}
        </div>
      </div>
      <div className="bg-gray-900/30">
        {[...Array(rows)].map((_, i) => (
          <div key={i} className="border-b border-white/5 p-4 flex gap-4">
            {[...Array(4)].map((_, j) => (
              <div key={j} className="h-4 bg-gray-800/80 rounded animate-pulse flex-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PageLoader({ text = 'Loading...', className }: { text?: string; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center min-h-[400px] w-full', className)}>
      <Loader2 className="w-8 h-8 text-blue-500 animate-spin mb-4" />
      <p className="text-gray-400 font-medium">{text}</p>
    </div>
  );
}
