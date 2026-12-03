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
