import {
  Activity,
  Apple,
  Bot,
  Droplet,
  FileText,
  LayoutDashboard,
  Pill,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export type ModuleId =
  'glucose' | 'nutrition' | 'medication' | 'activity' | 'reports' | 'assistant';
export type Availability = 'available' | 'phase3' | 'phase4' | 'phase5';

export interface NavItem {
  id: 'overview' | ModuleId | 'settings';
  to: string;
  icon: LucideIcon;
  availability: Availability;
}

/**
 * The product's information architecture. `availability` is shown to users, so it must match
 * reality: only change a module to `available` when it is implemented and tested.
 */
export const primaryNav: NavItem[] = [
  { id: 'overview', to: '/app', icon: LayoutDashboard, availability: 'available' },
  { id: 'glucose', to: '/app/glucose', icon: Droplet, availability: 'available' },
  { id: 'nutrition', to: '/app/nutrition', icon: Apple, availability: 'phase4' },
  { id: 'medication', to: '/app/medication', icon: Pill, availability: 'phase4' },
  { id: 'activity', to: '/app/activity', icon: Activity, availability: 'phase4' },
  { id: 'reports', to: '/app/reports', icon: FileText, availability: 'phase4' },
  { id: 'assistant', to: '/app/assistant', icon: Bot, availability: 'phase5' },
];

export const secondaryNav: NavItem[] = [
  { id: 'settings', to: '/app/settings', icon: Settings, availability: 'available' },
];

export const moduleNav = primaryNav.filter(
  (item): item is NavItem & { id: ModuleId } => item.id !== 'overview',
);
