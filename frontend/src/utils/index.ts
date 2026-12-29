import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(num: number): string {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toLocaleString();
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  if (ms < 3600000) return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
  return `${Math.floor(ms / 3600000)}h ${Math.floor((ms % 3600000) / 60000)}m`;
}

function parseBackendDate(dateStr: string): Date {
  if (!dateStr) return new Date();
  const normalized = dateStr.includes(' ') ? dateStr.replace(' ', 'T') : dateStr;
  return new Date(normalized);
}

export function formatDateTime(dateStr: string): string {
  if (!dateStr) return '-';
  const date = parseBackendDate(dateStr);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatTime(dateStr: string): string {
  if (!dateStr) return '-';
  const date = parseBackendDate(dateStr);
  if (isNaN(date.getTime())) return '-';
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function getRelativeTime(dateStr: string): string {
  if (!dateStr) return '-';
  const now = new Date();
  const date = parseBackendDate(dateStr);
  if (isNaN(date.getTime())) return '-';
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    // Task statuses
    SCHEDULED: 'text-amber-400',
    PENDING: 'text-yellow-400',
    ASSIGNED: 'text-blue-400',
    RUNNING: 'text-blue-400',
    RETRYING: 'text-orange-400',
    COMPLETED: 'text-emerald-400',
    FAILED: 'text-red-400',
    // Worker statuses
    STARTING: 'text-purple-400',
    IDLE: 'text-emerald-400',
    BUSY: 'text-yellow-400',
    OFFLINE: 'text-red-400',
    // Job statuses
    QUEUED: 'text-gray-400',
    // Log levels
    INFO: 'text-blue-400',
    WARNING: 'text-yellow-400',
    ERROR: 'text-red-400',
    SUCCESS: 'text-emerald-400',
  };
  return colors[status] || 'text-gray-400';
}

export function getStatusBgColor(status: string): string {
  const colors: Record<string, string> = {
    SCHEDULED: 'bg-amber-400/10 text-amber-400 border-amber-400/20',
    PENDING: 'bg-yellow-400/10 text-yellow-400 border-yellow-400/20',
    ASSIGNED: 'bg-blue-400/10 text-blue-400 border-blue-400/20',
    RUNNING: 'bg-blue-400/10 text-blue-400 border-blue-400/20',
    RETRYING: 'bg-orange-400/10 text-orange-400 border-orange-400/20',
    COMPLETED: 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20',
    FAILED: 'bg-red-400/10 text-red-400 border-red-400/20',
    STARTING: 'bg-purple-400/10 text-purple-400 border-purple-400/20',
    IDLE: 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20',
    BUSY: 'bg-yellow-400/10 text-yellow-400 border-yellow-400/20',
    OFFLINE: 'bg-red-400/10 text-red-400 border-red-400/20',
    INFO: 'bg-blue-400/10 text-blue-400 border-blue-400/20',
    WARNING: 'bg-yellow-400/10 text-yellow-400 border-yellow-400/20',
    ERROR: 'bg-red-400/10 text-red-400 border-red-400/20',
    SUCCESS: 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20',
  };
  return colors[status] || 'bg-gray-400/10 text-gray-400 border-gray-400/20';
}

export function getStatusDotColor(status: string): string {
  const colors: Record<string, string> = {
    SCHEDULED: 'bg-amber-400',
    PENDING: 'bg-yellow-400',
    ASSIGNED: 'bg-blue-400',
    RUNNING: 'bg-blue-400',
    RETRYING: 'bg-orange-400',
    COMPLETED: 'bg-emerald-400',
    FAILED: 'bg-red-400',
    STARTING: 'bg-purple-400',
    IDLE: 'bg-emerald-400',
    BUSY: 'bg-yellow-400',
    OFFLINE: 'bg-red-400',
    ONLINE: 'bg-emerald-400',
  };
  return colors[status] || 'bg-gray-400';
}
