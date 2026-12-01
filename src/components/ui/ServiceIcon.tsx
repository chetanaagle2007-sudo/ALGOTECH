import {
  Bot,
  Code2,
  Database,
  Globe,
  LayoutDashboard,
  PenTool,
  ShoppingBag,
  Smartphone,
  Wrench,
} from 'lucide-react';
import type { ServiceItem } from '@/data/services';

const iconMap = {
  Globe,
  LayoutDashboard,
  Smartphone,
  Code2,
  Bot,
  ShoppingBag,
  PenTool,
  Database,
  Wrench,
} as const;

interface ServiceIconProps {
  name: ServiceItem['iconName'];
  className?: string;
}

export function ServiceIcon({ name, className = 'h-5 w-5' }: ServiceIconProps) {
  const Icon = iconMap[name];
  return <Icon className={className} aria-hidden="true" />;
}
