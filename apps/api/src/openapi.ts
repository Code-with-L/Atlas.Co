export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'ATLAS API',
    version: '0.1.0-d1',
    summary: 'Versioned REST API foundation for ATLAS.',
  },
  servers: [{ url: '/', description: 'Same-origin deployment' }],
  paths: {
    '/v1': {
      get: {
        operationId: 'getApiFoundation',
        summary: 'Report versioned API foundation information.',
        responses: {
          '200': {
            description: 'API foundation information.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/ApiFoundation' } },
            },
          },
        },
      },
    },
    '/v1/openapi.json': {
      get: {
        operationId: 'getOpenApiDocument',
        summary: 'Return this OpenAPI document.',
        responses: { '200': { description: 'OpenAPI document.' } },
      },
    },
    '/v1/me/access': {
      get: {
        operationId: 'getMyAccess',
        summary: 'Return server-authorised shell navigation for the current principal.',
        responses: {
          '200': {
            description: 'Permitted navigation areas and active scope.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/AccessSummary' } },
            },
          },
          '401': { description: 'Authentication is required.' },
        },
      },
    },
    '/v1/crm/records': {
      get: {
        operationId: 'listCrmRecords',
        summary: 'List permitted typed CRM records with pagination and indexed filtering.',
        responses: {
          '200': { description: 'Permitted records.' },
          '401': { description: 'Authentication required.' },
          '403': { description: 'Access denied.' },
        },
      },
      post: {
        operationId: 'createCrmRecord',
        summary: 'Create a typed customer, company, lead or opportunity record.',
        responses: {
          '201': { description: 'Record created.' },
          '422': { description: 'Validation failed; record unchanged.' },
        },
      },
    },
    '/v1/crm/records/{id}': {
      get: {
        operationId: 'getCrmRecord',
        summary: 'Retrieve a permitted record and its labels associations.',
        responses: {
          '200': { description: 'Record and associations.' },
          '404': { description: 'Not found.' },
        },
      },
      patch: {
        operationId: 'updateCrmRecord',
        summary: 'Update permitted typed fields.',
        responses: {
          '200': { description: 'Record updated.' },
          '422': { description: 'Validation failed; record unchanged.' },
        },
      },
    },
    '/v1/crm/pipeline-stages': {
      get: {
        operationId: 'listPipelineStages',
        summary: 'List permitted pipeline stages.',
        responses: { '200': { description: 'Stages.' } },
      },
      post: {
        operationId: 'createPipelineStage',
        summary: 'Create a pipeline stage.',
        responses: { '201': { description: 'Stage created.' } },
      },
    },
    '/v1/crm/lists': {
      get: {
        operationId: 'listCrmLists',
        summary: 'List managed lists and filtered views.',
        responses: { '200': { description: 'Lists.' } },
      },
      post: {
        operationId: 'createCrmList',
        summary: 'Create a managed list or filtered view.',
        responses: { '201': { description: 'List created.' } },
      },
    },
    '/v1/crm/lists/{id}/records': {
      get: {
        operationId: 'getCrmListRecords',
        summary: 'List records from a managed list or computed filtered view.',
        responses: { '200': { description: 'List membership.' } },
      },
    },
    '/v1/work/tasks': {
      get: {
        operationId: 'listTasks',
        summary: 'List permitted tasks with derived overdue state.',
        responses: { '200': { description: 'Tasks.' }, '403': { description: 'Access denied.' } },
      },
      post: {
        operationId: 'createTask',
        summary: 'Create a PD-09 task.',
        responses: {
          '201': { description: 'Task created.' },
          '422': { description: 'Validation failed.' },
        },
      },
    },
    '/v1/work/tasks/{id}': {
      get: {
        operationId: 'getTask',
        summary: 'Retrieve a permitted task.',
        responses: { '200': { description: 'Task.' } },
      },
      patch: {
        operationId: 'updateTask',
        summary: 'Edit a permitted task.',
        responses: { '200': { description: 'Task updated.' } },
      },
    },
    '/v1/work/tasks/{id}/complete': {
      post: {
        operationId: 'completeTask',
        summary: 'Complete a permitted task.',
        responses: { '200': { description: 'Completed task.' } },
      },
    },
    '/v1/work/activities': {
      get: {
        operationId: 'listActivities',
        summary: 'List manually recorded activities chronologically.',
        responses: { '200': { description: 'Activities.' } },
      },
      post: {
        operationId: 'recordActivity',
        summary: 'Record a note, call, meeting or logged email interaction.',
        responses: { '201': { description: 'Activity recorded.' } },
      },
    },
    '/v1/work/records/{id}/activities': {
      get: {
        operationId: 'recordActivityHistory',
        summary: 'Chronological activity history for a related CRM record.',
        responses: { '200': { description: 'Activity history.' } },
      },
    },
    '/v1/dashboard': {
      get: {
        operationId: 'getDashboard',
        summary: 'Four permission-filtered PD-10 dashboard areas.',
        responses: {
          '200': { description: 'Dashboard read model.' },
          '403': { description: 'Access denied.' },
        },
      },
    },
    '/v1/durable/approvals': {
      get: {
        operationId: 'listApprovals',
        summary: 'List durable approval requests.',
        responses: { '200': { description: 'Approvals.' } },
      },
      post: {
        operationId: 'requestApproval',
        summary:
          'Create an exact-operation-bound approval request. Principal, tenant, workspace, decision reference and expiry are server-owned and must not be supplied.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/DurableApprovalRequest' },
            },
          },
        },
        responses: {
          '201': { description: 'Approval created.' },
          '409': { description: 'Conflicting idempotency key.' },
          '422': { description: 'Client attempted to override a server-owned binding field.' },
        },
      },
    },
    '/v1/durable/approvals/{id}/decide': {
      post: {
        operationId: 'decideApproval',
        summary: 'Approve or reject a pending approval once.',
        responses: { '200': { description: 'Decision recorded.' } },
      },
    },
    '/v1/durable/executions': {
      get: {
        operationId: 'listExecutions',
        summary: 'List durable executions.',
        responses: { '200': { description: 'Executions.' } },
      },
      post: {
        operationId: 'initiateExecution',
        summary:
          'Idempotently initiate an execution, optionally consuming an approval. Replaying an identical request returns the original execution without re-consuming its approval. Binding fields are server-owned.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/DurableExecutionRequest' },
            },
          },
        },
        responses: {
          '201': { description: 'Execution created or replayed.' },
          '409': { description: 'Idempotency key or approval identity conflict.' },
          '422': { description: 'Client attempted to override a server-owned binding field.' },
        },
      },
    },
    '/v1/durable/executions/{id}/cancel': {
      post: {
        operationId: 'cancelExecution',
        summary: 'Request cancellation of a non-terminal execution.',
        responses: { '200': { description: 'Cancellation requested.' } },
      },
    },
    '/v1/durable/executions/{id}/reconcile': {
      post: {
        operationId: 'reconcileExecution',
        summary: 'Resolve an UNKNOWN execution outcome.',
        responses: { '200': { description: 'Reconciliation resolved.' } },
      },
    },
    '/v1/agents': {
      get: {
        operationId: 'listAgents',
        summary: 'List permitted managed agents.',
        responses: { '200': { description: 'Agents.' } },
      },
      post: {
        operationId: 'createAgent',
        summary: 'Create a managed agent with an immutable version and named agent principal.',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/AgentDefinition' } },
          },
        },
        responses: { '201': { description: 'Agent and version created.' } },
      },
    },
    '/v1/agents/tools': {
      get: {
        operationId: 'listAgentTools',
        summary: 'List ATLAS-owned registered tools with normalized contracts.',
        responses: { '200': { description: 'Registered tools.' } },
      },
    },
    '/v1/agents/runs': {
      get: {
        operationId: 'listAgentRuns',
        summary: 'List permitted durable agent runs.',
        responses: { '200': { description: 'Agent runs.' } },
      },
    },
    '/v1/agents/runs/{id}': {
      get: {
        operationId: 'getAgentRun',
        summary: 'Inspect an agent run status, outcome, exact approval and trace.',
        responses: { '200': { description: 'Run detail.' } },
      },
    },
    '/v1/agents/runs/{id}/cancel': {
      post: {
        operationId: 'cancelAgentRun',
        summary: 'Activate the kill switch for an authorised run.',
        responses: { '200': { description: 'Run halted.' } },
      },
    },
    '/v1/agents/runs/{id}/resume': {
      post: {
        operationId: 'resumeAgentRun',
        summary: 'Resume an awaiting-approval run using the D.6 one-time approval.',
        responses: { '200': { description: 'Run resumed.' } },
      },
    },
    '/v1/agents/{id}/runs': {
      post: {
        operationId: 'startAgentRun',
        summary: 'Start a governed agent execution with a provider-neutral runtime.',
        responses: { '201': { description: 'Run created and outcome recorded.' } },
      },
    },
    '/health/live': {
      get: {
        operationId: 'getLiveness',
        summary: 'Report process liveness without dependency checks.',
        responses: { '200': { description: 'Process is live.' } },
      },
    },
    '/health/ready': {
      get: {
        operationId: 'getReadiness',
        summary: 'Report dependency readiness.',
        responses: { '200': { description: 'Readiness result.' } },
      },
    },
  },
  components: {
    schemas: {
      ApiFoundation: {
        type: 'object',
        required: ['name', 'apiVersion', 'status'],
        properties: {
          name: { type: 'string', enum: ['ATLAS'] },
          apiVersion: { type: 'string', enum: ['v1'] },
          status: { type: 'string', enum: ['foundation'] },
        },
      },
      AccessSummary: {
        type: 'object',
        required: ['areas', 'scope'],
        properties: {
          areas: {
            type: 'array',
            items: {
              type: 'object',
              required: ['id', 'label', 'path'],
              properties: {
                id: { type: 'string' },
                label: { type: 'string' },
                path: { type: 'string' },
              },
            },
          },
          scope: {
            type: 'object',
            properties: {
              organizationId: { type: 'string', nullable: true },
              workspaceId: { type: 'string', nullable: true },
            },
          },
        },
      },
      CrmRecord: {
        type: 'object',
        required: ['id', 'organization_id', 'workspace_id', 'record_type', 'name'],
        properties: {
          id: { type: 'string', format: 'uuid' },
          organization_id: { type: 'string', format: 'uuid' },
          workspace_id: { type: 'string', format: 'uuid' },
          record_type: { type: 'string', enum: ['customer', 'company', 'lead', 'opportunity'] },
          name: { type: 'string' },
          email: { type: 'string', nullable: true },
          phone: { type: 'string', nullable: true },
          company: { type: 'string', nullable: true },
          amount: { type: 'string', nullable: true },
          stage: { type: 'string', nullable: true },
          close_date: { type: 'string', nullable: true },
          lead_status: { type: 'string', enum: ['open', 'converted'], nullable: true },
        },
      },
      OperationIntent: {
        type: 'object',
        description:
          'Caller-owned operation intent only. principalId, tenantId, workspaceId, decisionReference and expiresAt are server-owned and rejected if supplied.',
        required: ['operationType', 'parameters', 'resourceType', 'resourceId', 'resourceVersion'],
        additionalProperties: false,
        properties: {
          operationType: { type: 'string' },
          parameters: { type: 'object' },
          resourceType: { type: 'string' },
          resourceId: { type: 'string', format: 'uuid' },
          resourceVersion: { type: 'string' },
          agentId: { type: 'string', format: 'uuid' },
          agentVersion: { type: 'string' },
          toolId: { type: 'string', format: 'uuid' },
          toolVersion: { type: 'string' },
        },
      },
      DurableApprovalRequest: {
        type: 'object',
        required: ['operation', 'idempotencyKey'],
        additionalProperties: false,
        properties: {
          operation: { $ref: '#/components/schemas/OperationIntent' },
          idempotencyKey: { type: 'string' },
          reason: { type: 'string' },
        },
      },
      DurableExecutionRequest: {
        type: 'object',
        required: ['operation', 'idempotencyKey'],
        additionalProperties: false,
        properties: {
          operation: { $ref: '#/components/schemas/OperationIntent' },
          idempotencyKey: { type: 'string' },
          approvalId: { type: 'string', format: 'uuid' },
        },
      },
      AgentDefinition: {
        type: 'object',
        required: ['name', 'instructions', 'toolKeys'],
        additionalProperties: false,
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
          instructions: { type: 'string' },
          toolKeys: { type: 'array', items: { type: 'string' } },
          budget: { $ref: '#/components/schemas/AgentBudget' },
          providerAdapter: { type: 'string', enum: ['mock-deterministic'] },
        },
      },
      AgentBudget: {
        type: 'object',
        additionalProperties: false,
        properties: {
          maxSteps: { type: 'integer' },
          maxToolCalls: { type: 'integer' },
          maxProviderCalls: { type: 'integer' },
        },
      },
      ApiError: {
        type: 'object',
        required: ['error', 'message', 'correlationId'],
        properties: {
          error: { type: 'string' },
          message: { type: 'string' },
          correlationId: { type: 'string' },
          details: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
} as const;
