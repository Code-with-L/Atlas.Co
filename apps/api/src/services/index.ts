import type { Config } from '../config.js';
import { AgentService } from '../agent/service.js';
import { createProvider } from '../agent/provider.js';
import { WorkflowService } from '../workflow/service.js';
import { TrustGateway } from '../authorization/gateway.js';
import { CrmService } from '../crm/service.js';
import { WorkService } from '../work/service.js';
import { DurableService } from '../d6/service.js';
import { Database } from '../db/database.js';
import { AuthService } from './auth-service.js';
import {
  AuditService,
  MembershipService,
  OrganizationService,
  WorkspaceService,
} from './tenant-services.js';

export interface Services {
  database?: Database;
  gateway?: TrustGateway;
  auth?: AuthService;
  organizations?: OrganizationService;
  workspaces?: WorkspaceService;
  memberships?: MembershipService;
  audit?: AuditService;
  crm?: CrmService;
  work?: WorkService;
  durable?: DurableService;
  agents?: AgentService;
  workflows?: WorkflowService;
}

export function createServices(config: Config): Services {
  if (!config.DATABASE_URL) return {};
  const database = new Database(config.DATABASE_URL);
  const gateway = new TrustGateway(database);
  const crm = new CrmService(database, gateway);
  const work = new WorkService(database, gateway);
  const durable = new DurableService(database, gateway);
  return {
    database,
    gateway,
    auth: new AuthService(config, database),
    organizations: new OrganizationService(database, gateway),
    workspaces: new WorkspaceService(database, gateway),
    memberships: new MembershipService(database, gateway),
    audit: new AuditService(database, gateway),
    crm,
    work,
    durable,
    agents: new AgentService(database, gateway, durable, crm, work, (id) => createProvider(id)),
    workflows: new WorkflowService(database, gateway, durable, crm, work),
  };
}
