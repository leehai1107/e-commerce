import { NextResponse } from 'next/server';

/**
 * @swagger
 * /api:
 *   get:
 *     summary: API Information
 *     description: Get general information about the E-commerce API
 *     tags: [API]
 *     responses:
 *       200:
 *         description: API information retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   description: API name
 *                   example: "E-commerce API"
 *                 version:
 *                   type: string
 *                   description: API version
 *                   example: "1.0.0"
 *                 endpoints:
 *                   type: object
 *                   description: Available API endpoints
 *                   properties:
 *                     users: { type: string }
 *                     products: { type: string }
 *                     categories: { type: string }
 *                     orders: { type: string }
 *                     promotions: { type: string }
 *                     reviews: { type: string }
 *                     variants: { type: string }
 *                 documentation:
 *                   type: string
 *                   description: Documentation information
 *                 swagger:
 *                   type: string
 *                   description: Swagger UI endpoint
 *                 openapi:
 *                   type: string
 *                   description: OpenAPI specification endpoint
 */
export async function GET() {
  return NextResponse.json({
    message: 'E-commerce API',
    version: '1.0.0',
    endpoints: {
      users: '/api/users',
      products: '/api/products',
      categories: '/api/categories',
      orders: '/api/orders',
      promotions: '/api/promotions',
      reviews: '/api/reviews',
      variants: '/api/variants',
    },
    documentation: 'Check individual endpoints for detailed usage',
    swagger: '/swagger',
    openapi: '/api/docs'
  });
} 