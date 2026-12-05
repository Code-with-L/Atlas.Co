export const APP_ROUTES = {
  foundation: '/',
  signIn: '/signin',
  callback: '/auth/callback',
  organizationOnboarding: '/onboarding/organization',
  organizationAccess: '/organization/access',
  workspaces: '/workspaces',
  context: '/context',
  account: '/account',
  accessDenied: '/access/denied',
  dashboard: '/dashboard',
  crm: '/crm',
  crmRecord: '/crm/records/:id',
  crmLists: '/crm/lists',
  pipelines: '/pipelines',
  tasks: '/tasks',
  taskDetail: '/tasks/:id',
  activities: '/activities',
  agents: '/agents',
  workflows: '/workflows',
  audit: '/audit',
} as const;

export type AppRoute = (typeof APP_ROUTES)[keyof typeof APP_ROUTES];
