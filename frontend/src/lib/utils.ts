import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function timeAgo(date: string | Date): string {
  const d = new Date(date);
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / 1000);
  if (diff < 60) return 'ahora';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return d.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
}

export const CHANNEL_META: Record<string, { label: string; color: string; dot: string; textColor: string }> = {
  whatsapp:  { label: 'WhatsApp',  color: 'bg-green-50 border-green-200',  dot: 'bg-[#25D366]',  textColor: 'text-green-700'  },
  facebook:  { label: 'Facebook',  color: 'bg-blue-50 border-blue-200',    dot: 'bg-[#1877F2]',  textColor: 'text-blue-700'   },
  instagram: { label: 'Instagram', color: 'bg-pink-50 border-pink-200',    dot: 'bg-[#E1306C]',  textColor: 'text-pink-700'   },
  tiktok:    { label: 'TikTok',    color: 'bg-slate-50 border-slate-200',  dot: 'bg-slate-800',  textColor: 'text-slate-700'  },
  form:      { label: 'Formulario',color: 'bg-violet-50 border-violet-200',dot: 'bg-violet-500', textColor: 'text-violet-700' },
  organic:   { label: 'Orgánico',  color: 'bg-amber-50 border-amber-200',  dot: 'bg-amber-500',  textColor: 'text-amber-700'  },
  call:      { label: 'Llamada',   color: 'bg-cyan-50 border-cyan-200',    dot: 'bg-cyan-500',   textColor: 'text-cyan-700'   },
};

export const STATUS_META: Record<string, { label: string; color: string; bg: string }> = {
  new:       { label: 'Nuevo',      color: 'text-sky-700',     bg: 'bg-sky-50 border-sky-200'     },
  contacted: { label: 'Contactado', color: 'text-indigo-700',  bg: 'bg-indigo-50 border-indigo-200'},
  qualified: { label: 'Calificado', color: 'text-violet-700',  bg: 'bg-violet-50 border-violet-200'},
  proposal:  { label: 'Propuesta',  color: 'text-amber-700',   bg: 'bg-amber-50 border-amber-200'  },
  won:       { label: 'Ganado',     color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200'},
  lost:      { label: 'Perdido',    color: 'text-rose-700',    bg: 'bg-rose-50 border-rose-200'    },
};
