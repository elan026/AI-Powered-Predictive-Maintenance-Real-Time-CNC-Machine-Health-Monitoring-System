import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type {
  AlertSeverity,
  MachineStatus,
  OperationalStatus,
} from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatFullDateTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getOperationalBadgeStyle(status: OperationalStatus): {
  dot: string;
  text: string;
  pill: string;
} {
  switch (status) {
    case 'PASS':
      return {
        dot: 'bg-emerald-600',
        text: 'text-emerald-700 dark:text-emerald-400',
        pill: 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/15 dark:border-emerald-500/30 dark:text-emerald-400',
      };
    case 'INSPECT':
      return {
        dot: 'bg-amber-500',
        text: 'text-amber-600 dark:text-amber-400',
        pill: 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-500/15 dark:border-amber-500/30 dark:text-amber-400',
      };
    case 'HOLD':
      return {
        dot: 'bg-red-600',
        text: 'text-red-600 dark:text-red-400',
        pill: 'bg-red-50 border-red-200 text-red-700 dark:bg-red-500/15 dark:border-red-500/30 dark:text-red-400',
      };
  }
}

export function getStatusColor(status: MachineStatus): {
  badge: string;
  dot: string;
  bar: string;
  text: string;
} {
  switch (status) {
    case 'Healthy':
      return {
        badge:
          'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30',
        dot: 'bg-emerald-600 dark:bg-emerald-400',
        bar: 'bg-[#0D7A78] dark:bg-teal-400',
        text: 'text-emerald-700 dark:text-emerald-400',
      };
    case 'At Risk':
      return {
        badge:
          'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30',
        dot: 'bg-amber-500',
        bar: 'bg-amber-500',
        text: 'text-amber-600 dark:text-amber-400',
      };
    case 'Critical':
      return {
        badge:
          'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30',
        dot: 'bg-red-600 dark:bg-red-400',
        bar: 'bg-red-600',
        text: 'text-red-600 dark:text-red-400',
      };
  }
}

export function getSeverityStyle(severity: AlertSeverity): {
  text: string;
  badge: string;
  barColor: string;
  borderLeft: string;
} {
  switch (severity) {
    case 'CRITICAL':
      return {
        text: 'text-red-600 dark:text-red-400',
        badge:
          'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-400 dark:border-red-500/30',
        barColor: 'bg-red-600',
        borderLeft: 'border-l-red-600',
      };
    case 'WARNING':
      return {
        text: 'text-amber-600 dark:text-amber-400',
        badge:
          'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30',
        barColor: 'bg-amber-500',
        borderLeft: 'border-l-amber-500',
      };
    case 'INFO':
      return {
        text: 'text-teal-700 dark:text-teal-400',
        badge:
          'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-400 dark:border-teal-500/30',
        barColor: 'bg-teal-600',
        borderLeft: 'border-l-teal-600',
      };
  }
}

export function getProbabilityColor(prob: number): string {
  if (prob <= 30) return 'text-emerald-700 dark:text-emerald-400';
  if (prob <= 60) return 'text-amber-600 dark:text-amber-400';
  if (prob <= 80) return 'text-orange-600 dark:text-orange-400';
  return 'text-red-600 dark:text-red-400';
}

export function getRiskZoneLabel(prob: number): {
  label: string;
  color: string;
} {
  if (prob <= 30)
    return { label: 'Low Risk', color: 'text-emerald-700 dark:text-emerald-400' };
  if (prob <= 60)
    return { label: 'Medium Risk', color: 'text-amber-600 dark:text-amber-400' };
  if (prob <= 80)
    return { label: 'High Risk', color: 'text-orange-600 dark:text-orange-400' };
  return { label: 'Critical Risk', color: 'text-red-600 dark:text-red-400' };
}
