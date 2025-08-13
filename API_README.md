# E-commerce API Documentation

## Overview

This is a comprehensive REST API for an e-commerce platform built with Next.js, Prisma, and PostgreSQL. The API provides endpoints for managing users, products, categories, orders, and more.

## Quick Start

### Accessing Documentation

- **Swagger UI**: Visit `/swagger` for interactive API documentation
- **OpenAPI Spec**: Access the raw OpenAPI specification at `/api/docs`

### API Base URL

```
http://localhost:3000/api
```

## Available Endpoints

### Core Resources

- **Users**: `/api/users` - User management (CRUD operations)
- **Products**: `/api/products` - Product catalog management
- **Categories**: `/api/categories` - Product categorization
- **Orders**: `/api/orders` - Order processing and management
- **Promotions**: `/api/promotions` - Discount and promotion management
- **Reviews**: `/api/reviews` - Product reviews and ratings
- **Variants**: `/api/variants` - Product variant management

### Utility Endpoints

- **Search**: `/api/search` - Global search across products, users, and orders
- **Statistics**: `/api/stats` - Platform analytics and metrics

## Authentication

Currently, the API does not implement authentication. All endpoints are publicly accessible for development purposes.

## Error Handling

The API uses standard HTTP status codes:

- `200` - Success
- `201` - Created
- `400` - Bad Request
- `404` - Not Found
- `500` - Internal Server Error

Error responses follow this format:

```json
{
  "error": "Error message",
  "status": 400
}
```

## Pagination

List endpoints support pagination with the following query parameters:

- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10, max: 100)

Response format:

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

## Data Models

### User

```json
{
  "id": "string",
  "email": "string",
  "name": "string",
  "role": "CUSTOMER|ADMIN",
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

### Product

```json
{
  "id": "string",
  "name": "string",
  "description": "string",
  "price": "number",
  "categoryId": "string",
  "images": ["string"],
  "attributes": "object",
  "variants": ["Variant"],
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

### Category

```json
{
  "id": "string",
  "name": "string",
  "description": "string",
  "parentId": "string|null",
  "children": ["Category"],
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

### Order

```json
{
  "id": "string",
  "userId": "string",
  "status": "PENDING|CONFIRMED|SHIPPED|DELIVERED|CANCELLED",
  "items": ["OrderItem"],
  "total": "number",
  "createdAt": "datetime",
  "updatedAt": "datetime"
}
```

## Development

### Adding New Endpoints

When adding new API endpoints, follow these guidelines:

1. **Use JSDoc annotations** for Swagger documentation:

```typescript
/**
 * @swagger
 * /api/example:
 *   get:
 *     summary: Get example data
 *     tags: [Examples]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *     responses:
 *       200:
 *         description: Success
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Example'
 */
```

2. **Reference shared schemas** from `lib/swagger.ts`
3. **Include proper error handling**
4. **Add pagination for list endpoints**
5. **Use consistent response formats**

### Database Schema

The API uses Prisma as the ORM. The schema is defined in `prisma/schema.prisma`.

### Running the API

```bash
# Install dependencies
pnpm install

# Set up database
pnpm prisma generate
pnpm prisma db push

# Start development server
pnpm dev
```

## Troubleshooting

### React Strict Mode Warnings

If you encounter `UNSAFE_componentWillReceiveProps` warnings in the Swagger UI:

**Cause**: This occurs when using React 19+ with `swagger-ui-react` which only supports React 18.

**Solution**: The project is configured to use React 18.3.1 to ensure compatibility with `swagger-ui-react`.

**Alternative Solutions**:

1. Use the `SwaggerUIWrapper` component in `components/ui/swagger-ui-wrapper.tsx` which suppresses these warnings
2. Disable React strict mode in `next.config.ts` (not recommended for production)

### Database Connection Issues

Ensure your PostgreSQL database is running and the connection string in your environment variables is correct.

### API Documentation Not Loading

1. Verify the `/api/docs` endpoint is accessible
2. Check that all JSDoc annotations are properly formatted
3. Ensure the `next-swagger-doc` package is installed

## Contributing

1. Follow the existing code structure and patterns
2. Add comprehensive JSDoc documentation for new endpoints
3. Include proper error handling and validation
4. Test endpoints thoroughly before submitting changes
