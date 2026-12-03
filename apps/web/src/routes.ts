export const APP_ROUTES = {
  foundation: '/',
  dashboard: '/dashboard',
  crm: '/crm',
  pipelines: '/pipelines',
  tasks: '/tasks',
  activities: '/activities',
  agents: '/agents',
  workflows: '/workflows',
  audit: '/audit',
} as const;

export type AppRoute = (typeof APP_ROUTES)[keyof typeof APP_ROUTES];
