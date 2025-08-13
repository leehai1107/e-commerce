import { createSwaggerSpec } from 'next-swagger-doc';

const apiConfig = {
  openapi: '3.0.0',
  info: {
    title: 'E-commerce API',
    version: '1.0.0',
    description: 'A comprehensive REST API for e-commerce platform management with automatic route discovery',
    contact: {
      name: 'API Support',
      email: 'support@ecommerce.com'
    }
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Development server'
    },
    {
      url: 'https://your-domain.com',
      description: 'Production server'
    }
  ],
  tags: [
    { name: 'API', description: 'General API information' },
    { name: 'Users', description: 'User management operations' },
    { name: 'Products', description: 'Product catalog management' },
    { name: 'Categories', description: 'Product categorization' },
    { name: 'Orders', description: 'Order processing and management' },
    { name: 'Promotions', description: 'Discount and promotion management' },
    { name: 'Reviews', description: 'Product reviews and ratings' },
    { name: 'Variants', description: 'Product variant management' },
    { name: 'Search', description: 'Global search functionality' },
    { name: 'Statistics', description: 'Platform analytics and metrics' }
  ],
  components: {
    schemas: {
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email' },
          name: { type: 'string' },
          role: { type: 'string', enum: ['CUSTOMER', 'ADMIN'] },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        },
        required: ['email', 'name', 'role']
      },
      Product: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          description: { type: 'string' },
          price: { type: 'number', minimum: 0 },
          categoryId: { type: 'string', format: 'uuid' },
          images: { type: 'array', items: { type: 'string' } },
          attributes: { type: 'object' },
          variants: { type: 'array', items: { $ref: '#/components/schemas/Variant' } },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        },
        required: ['name', 'price', 'categoryId']
      },
      Category: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          description: { type: 'string' },
          parentId: { type: 'string', format: 'uuid', nullable: true },
          children: { type: 'array', items: { $ref: '#/components/schemas/Category' } },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        },
        required: ['name']
      },
      Order: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          userId: { type: 'string', format: 'uuid' },
          status: { type: 'string', enum: ['PENDING', 'CONFIRMED', 'SHIPPED', 'DELIVERED', 'CANCELLED'] },
          items: { type: 'array', items: { $ref: '#/components/schemas/OrderItem' } },
          total: { type: 'number', minimum: 0 },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' }
        },
        required: ['userId', 'status', 'items', 'total']
      },
      OrderItem: {
        type: 'object',
        properties: {
          productId: { type: 'string', format: 'uuid' },
          quantity: { type: 'integer', minimum: 1 },
          price: { type: 'number', minimum: 0 }
        },
        required: ['productId', 'quantity', 'price']
      },
      Variant: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          value: { type: 'string' },
          price: { type: 'number', minimum: 0 }
        },
        required: ['name', 'value']
      },
      Pagination: {
        type: 'object',
        properties: {
          page: { type: 'integer', minimum: 1 },
          limit: { type: 'integer', minimum: 1, maximum: 100 },
          total: { type: 'integer', minimum: 0 },
          totalPages: { type: 'integer', minimum: 0 }
        },
        required: ['page', 'limit', 'total', 'totalPages']
      },
      Error: {
        type: 'object',
        properties: {
          error: { type: 'string' },
          status: { type: 'integer' },
          timestamp: { type: 'string', format: 'date-time' }
        },
        required: ['error', 'status']
      }
    },
    parameters: {
      pageParam: {
        name: 'page',
        in: 'query',
        description: 'Page number for pagination',
        schema: { type: 'integer', default: 1, minimum: 1 }
      },
      limitParam: {
        name: 'limit',
        in: 'query',
        description: 'Number of items per page',
        schema: { type: 'integer', default: 10, minimum: 1, maximum: 100 }
      },
      searchParam: {
        name: 'search',
        in: 'query',
        description: 'Search term for filtering',
        schema: { type: 'string' }
      }
    },
    responses: {
      BadRequest: {
        description: 'Bad Request',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' }
          }
        }
      },
      NotFound: {
        description: 'Not Found',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' }
          }
        }
      },
      InternalError: {
        description: 'Internal Server Error',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' }
          }
        }
      },
      InternalServerError: {
        description: 'Internal Server Error',
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/Error' }
          }
        }
      }
    }
  }
};

export const getApiDocs = () => {
  return createSwaggerSpec({
    definition: apiConfig,
    apiFolder: 'app/api',
    // Enable automatic route discovery
    openapiVersion: '3.0.0',
    // Scan for route files
    routeFiles: [
      'app/api/**/*.ts',
      'app/api/**/*.js'
    ]
  });
}; 