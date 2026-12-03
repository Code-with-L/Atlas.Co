export const APPROVED_MODULES = [
  'Platform Core',
  'Data Foundation',
  'CRM & Sales',
  'Work Management',
  'Workflow',
  'Intelligence',
  'Integration',
  'Governance',
  'Experience',
] as const;

export type ArchitectureModule = (typeof APPROVED_MODULES)[number];

export const FOUNDATION_MODULES = [
  'Platform Core',
  'Data Foundation',
  'API boundary',
  'Experience',
  'Governance',
] as const;
