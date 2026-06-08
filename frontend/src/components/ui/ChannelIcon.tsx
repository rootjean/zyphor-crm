import { MessageCircle, Facebook, Instagram, Phone, FileText, MapPin, Music } from 'lucide-react';
import { cn } from '@/lib/utils';

const ICONS: Record<string, React.ElementType> = {
  whatsapp: MessageCircle,
  facebook: Facebook,
  instagram: Instagram,
  tiktok: Music,
  form: FileText,
  organic: MapPin,
  call: Phone,
};

const COLORS: Record<string, string> = {
  whatsapp: 'text-[#25D366]',
  facebook: 'text-[#1877F2]',
  instagram: 'text-[#E1306C]',
  tiktok: 'text-slate-800',
  form: 'text-violet-600',
  organic: 'text-amber-600',
  call: 'text-cyan-600',
};

export default function ChannelIcon({
  channel,
  className,
  colored = true,
}: {
  channel: string;
  className?: string;
  colored?: boolean;
}) {
  const Icon = ICONS[channel] || MessageCircle;
  return <Icon className={cn(colored && COLORS[channel], className)} />;
}
