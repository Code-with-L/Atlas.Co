import type { Config } from '../config.js';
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
}

export function createServices(config: Config): Services {
  if (!config.DATABASE_URL) return {};
  const database = new Database(config.DATABASE_URL);
  const gateway = new TrustGateway(database);
  return {
    database,
    gateway,
    auth: new AuthService(config, database),
    organizations: new OrganizationService(database, gateway),
    workspaces: new WorkspaceService(database, gateway),
    memberships: new MembershipService(database, gateway),
    audit: new AuditService(database, gateway),
    crm: new CrmService(database, gateway),
    work: new WorkService(database, gateway),
    durable: new DurableService(database, gateway),
  };
}
