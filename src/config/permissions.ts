import { UserRole } from '../types';

export type Permission =
  | 'dashboard:admin'
  | 'dashboard:staff'
  | 'dashboard:client'
  | 'clients:view_all'
  | 'clients:view_assigned'
  | 'clients:create'
  | 'clients:edit'
  | 'clients:delete'
  | 'family:view'
  | 'family:manage'
  | 'policies:view_all'
  | 'policies:view_assigned'
  | 'policies:view_own'
  | 'policies:create'
  | 'policies:edit'
  | 'policies:delete'
  | 'renewals:view_all'
  | 'renewals:view_assigned'
  | 'renewals:view_own'
  | 'renewals:manage'
  | 'renewals:import_compare'
  | 'claims:view_all'
  | 'claims:view_assigned'
  | 'claims:view_own'
  | 'claims:create'
  | 'claims:manage'
  | 'insurers:view'
  | 'insurers:manage'
  | 'products:view'
  | 'products:manage'
  | 'documents:view_all'
  | 'documents:view_assigned'
  | 'documents:view_own'
  | 'documents:upload'
  | 'documents:delete'
  | 'staff:manage'
  | 'tasks:view_all'
  | 'tasks:view_assigned'
  | 'tasks:manage'
  | 'communications:view_all'
  | 'communications:view_assigned'
  | 'communications:create'
  | 'finance:view'
  | 'finance:manage'
  | 'reports:view'
  | 'settings:manage'
  | 'audit:view_all'
  | 'activity:view_own'
  | 'profile:edit_own';

export const ROLE_PERMISSIONS: Record<UserRole, Permission[]> = {
  admin: [
    'dashboard:admin',
    'clients:view_all',
    'clients:create',
    'clients:edit',
    'clients:delete',
    'family:view',
    'family:manage',
    'policies:view_all',
    'policies:create',
    'policies:edit',
    'policies:delete',
    'renewals:view_all',
    'renewals:manage',
    'renewals:import_compare',
    'claims:view_all',
    'claims:create',
    'claims:manage',
    'insurers:view',
    'insurers:manage',
    'products:view',
    'products:manage',
    'documents:view_all',
    'documents:upload',
    'documents:delete',
    'staff:manage',
    'tasks:view_all',
    'tasks:manage',
    'communications:view_all',
    'communications:create',
    'finance:view',
    'finance:manage',
    'reports:view',
    'settings:manage',
    'audit:view_all',
    'profile:edit_own',
  ],
  staff: [
    'dashboard:staff',
    'clients:view_assigned',
    'clients:create',
    'clients:edit',
    'family:view',
    'family:manage',
    'policies:view_assigned',
    'policies:create',
    'policies:edit',
    'renewals:view_assigned',
    'renewals:manage',
    'renewals:import_compare',
    'claims:view_assigned',
    'claims:create',
    'claims:manage',
    'insurers:view',
    'products:view',
    'documents:view_assigned',
    'documents:upload',
    'tasks:view_assigned',
    'tasks:manage',
    'communications:view_assigned',
    'communications:create',
    'activity:view_own',
    'profile:edit_own',
  ],
  client: [
    'dashboard:client',
    'family:view',
    'policies:view_own',
    'renewals:view_own',
    'claims:view_own',
    'claims:create',
    'documents:view_own',
    'documents:upload',
    'profile:edit_own',
  ],
};

export function hasPermission(role: UserRole | undefined, permission: Permission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function getHomePathForRole(role: UserRole): string {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'staff':
      return '/staff/dashboard';
    case 'client':
      return '/client/dashboard';
  }
}

export function getWorkspaceLabel(role: UserRole): string {
  switch (role) {
    case 'admin':
      return 'Admin Workspace';
    case 'staff':
      return 'Staff Workspace';
    case 'client':
      return 'Client Portal';
  }
}

export interface NavItemConfig {
  label: string;
  path: string;
  icon: string;
  badgeType?: 'notifications';
}

export const ROLE_NAV_ITEMS: Record<UserRole, NavItemConfig[]> = {
  admin: [
    { label: 'Dashboard', path: '/admin/dashboard', icon: 'Home' },
    { label: 'Clients', path: '/admin/clients', icon: 'Users' },
    { label: 'Client Details', path: '/admin/client-details', icon: 'UserCheck' },
    { label: 'Family Management', path: '/admin/family', icon: 'UsersRound' },
    { label: 'Policies', path: '/admin/policies', icon: 'Shield' },
    { label: 'Policy Details', path: '/admin/policy-details', icon: 'FileText' },
    { label: 'Renewals', path: '/admin/renewals', icon: 'RefreshCw' },
    { label: 'Renewal Comparison', path: '/admin/renewal-comparison', icon: 'GitCompare' },
    { label: 'Claims', path: '/admin/claims', icon: 'ClipboardList' },
    { label: 'Insurers', path: '/admin/insurers', icon: 'Building2' },
    { label: 'Products', path: '/admin/products', icon: 'Package' },
    { label: 'Documents', path: '/admin/documents', icon: 'FolderOpen' },
    { label: 'Communications', path: '/admin/communications', icon: 'MessageSquare' },
    { label: 'Finance & Commissions', path: '/admin/finance', icon: 'BadgeIndianRupee' },
    { label: 'Reports & Analytics', path: '/admin/reports', icon: 'BarChart3' },
    { label: 'Settings & Audit Logs', path: '/admin/settings', icon: 'Settings' },
  ],
  staff: [
    { label: 'Dashboard', path: '/staff/dashboard', icon: 'Home' },
    { label: 'My Clients', path: '/staff/clients', icon: 'Users' },
    { label: 'Client Details', path: '/staff/client-details', icon: 'UserCheck' },
    { label: 'Family Management', path: '/staff/family', icon: 'UsersRound' },
    { label: 'Policies', path: '/staff/policies', icon: 'Shield' },
    { label: 'Policy Details', path: '/staff/policy-details', icon: 'FileText' },
    { label: 'Renewals', path: '/staff/renewals', icon: 'RefreshCw' },
    { label: 'Renewal Comparison', path: '/staff/renewal-comparison', icon: 'GitCompare' },
    { label: 'Claims', path: '/staff/claims', icon: 'ClipboardList' },
    { label: 'Documents', path: '/staff/documents', icon: 'FolderOpen' },
    { label: 'Communications', path: '/staff/communications', icon: 'MessageSquare' },
    { label: 'Notifications', path: '/staff/notifications', icon: 'Bell', badgeType: 'notifications' },
    { label: 'My Activity', path: '/staff/activity', icon: 'History' },
  ],
  client: [
    { label: 'Dashboard', path: '/client/dashboard', icon: 'Home' },
    { label: 'My Profile', path: '/client/profile', icon: 'User' },
    { label: 'My Family', path: '/client/family', icon: 'UsersRound' },
    { label: 'My Policies', path: '/client/policies', icon: 'Shield' },
    { label: 'My Renewals', path: '/client/renewals', icon: 'CalendarClock' },
    { label: 'My Claims & Documents', path: '/client/claims-documents', icon: 'FolderCheck' },
  ],
};

export const RBAC_MATRIX_ROWS = [
  { module: 'Clients & Client 360', admin: 'Full CRUD (All Clients)', staff: 'View / Create / Edit (Assigned Only)', client: 'Own Profile Only (Permitted Fields)' },
  { module: 'Family Management', admin: 'Full CRUD & Promote to Client', staff: 'View / Manage (Assigned Families)', client: 'View Own Family & Coverage' },
  { module: 'Policies & History', admin: 'Full CRUD & Period History', staff: 'View / Create / Edit (Assigned)', client: 'View Own Policies & Schedules' },
  { module: 'Renewals & Comparison', admin: 'Full Management, Import & Assign', staff: 'Manage Assigned & Review Discrepancies', client: 'View Own Upcoming & History' },
  { module: 'Claims Management', admin: 'Full Tracking & Staff Assignment', staff: 'Track Assigned Claims & Checklists', client: 'View Own Claims & Raise Request' },
  { module: 'Documents & KYC', admin: 'All Documents + Internal Legal/Finance', staff: 'Assigned Client/Policy Docs (No Internal)', client: 'Own Visible Docs & Upload Requested' },
  { module: 'Insurers & Products', admin: 'Full Master CRUD', staff: 'Read-Only Reference', client: 'Restricted (Shown via Own Policies)' },
  { module: 'Communications', admin: 'All Client Interactions', staff: 'Assigned Client Interactions', client: 'No Access (Internal Notes)' },
  { module: 'Finance & Commissions', admin: 'Full Commissions, Income, Expenses', staff: 'No Access', client: 'No Access' },
  { module: 'Reports & Analytics', admin: 'All Business Reports & Exports', staff: 'No Access (Dashboard Overview Only)', client: 'No Access' },
  { module: 'Settings & Audit Logs', admin: 'Full Config, Audit Trail & Reset', staff: 'Personal Activity & Account Only', client: 'Own Account Settings Only' },
];
