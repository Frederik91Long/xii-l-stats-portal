import type { AdminRole } from '@/lib/admin/auth';

export type AdminNavigationIcon =
  | 'dashboard'
  | 'trophy'
  | 'landmark'
  | 'clipboard'
  | 'settings';

export type AdminNavigationItem = {
  id: string;
  label: string;
  href: string;
  description: string;
  icon: AdminNavigationIcon;
  enabled: boolean;
  superAdminOnly: boolean;
};

export const ADMIN_NAVIGATION: AdminNavigationItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    href: '/admin',
    description: 'Admin Center overview and system status.',
    icon: 'dashboard',
    enabled: true,
    superAdminOnly: false
  },
  {
    id: 'season-awards',
    label: 'Season Awards',
    href: '/admin/awards',
    description: 'Manage official XII-L Season Awards.',
    icon: 'trophy',
    enabled: false,
    superAdminOnly: false
  },
  {
    id: 'hall-of-fame',
    label: 'Hall of Fame',
    href: '/admin/hall-of-fame',
    description: 'Manage XII-L Hall of Fame inductees.',
    icon: 'landmark',
    enabled: false,
    superAdminOnly: false
  },
  {
    id: 'audit-log',
    label: 'Audit Log',
    href: '/admin/audit-log',
    description: 'Review administrative changes and audit history.',
    icon: 'clipboard',
    enabled: true,
    superAdminOnly: false
  },
  {
    id: 'league-management',
    label: 'League Management',
    href: '/admin/league',
    description: 'Manage league configuration and administrative settings.',
    icon: 'settings',
    enabled: false,
    superAdminOnly: true
  }
];

export function getAdminNavigation(
  role: AdminRole
): AdminNavigationItem[] {
  return ADMIN_NAVIGATION.filter(item => {
    if (
      item.superAdminOnly &&
      role !== 'super_admin'
    ) {
      return false;
    }

    return true;
  });
}
