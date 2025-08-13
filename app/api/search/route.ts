import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * @swagger
 * /api/search:
 *   get:
 *     summary: Global search
 *     description: Search across products, categories, and users with optional type filtering
 *     tags: [Search]
 *     parameters:
 *       - name: q
 *         in: query
 *         description: Search query (minimum 2 characters)
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 2
 *           example: "iphone"
 *       - name: type
 *         in: query
 *         description: Type of entities to search
 *         required: false
 *         schema:
 *           type: string
 *           enum: [all, products, categories, users]
 *           default: all
 *           example: "all"
 *       - name: limit
 *         in: query
 *         description: Maximum number of results per type
 *         required: false
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 100
 *           example: 10
 *     responses:
 *       200:
 *         description: Search results retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 query:
 *                   type: string
 *                   description: The search query used
 *                   example: "iphone"
 *                 type:
 *                   type: string
 *                   description: The type of search performed
 *                   example: "all"
 *                 results:
 *                   type: object
 *                   description: Search results by entity type
 *                   properties:
 *                     products:
 *                       type: array
 *                       description: Array of matching products
 *                       items:
 *                         $ref: '#/components/schemas/Product'
 *                     categories:
 *                       type: array
 *                       description: Array of matching categories
 *                       items:
 *                         $ref: '#/components/schemas/Category'
 *                     users:
 *                       type: array
 *                       description: Array of matching users
 *                       items:
 *                         $ref: '#/components/schemas/User'
 *                     counts:
 *                       type: object
 *                       description: Total count of matches by type
 *                       properties:
 *                         products:
 *                           type: integer
 *                           example: 25
 *                         categories:
 *                           type: integer
 *                           example: 3
 *                         users:
 *                           type: integer
 *                           example: 5
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   description: When the search was performed
 *                   example: "2024-01-15T10:30:00.000Z"
 *       400:
 *         description: Bad request - search query too short
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');
    const type = searchParams.get('type'); // 'all', 'products', 'categories', 'users'
    const limit = parseInt(searchParams.get('limit') || '10');

    if (!query || query.trim().length < 2) {
      return NextResponse.json(
        { error: 'Search query must be at least 2 characters long' },
        { status: 400 }
      );
    }

    const searchQuery = query.trim();
    const results: any = {};

    // Search products
    if (type === 'all' || type === 'products') {
      const products = await prisma.product.findMany({
        where: {
          OR: [
            { name: { contains: searchQuery, mode: 'insensitive' } },
            { description: { contains: searchQuery, mode: 'insensitive' } },
            { manufacturer: { contains: searchQuery, mode: 'insensitive' } },
          ],
          status: true,
        },
        include: {
          category: true,
          variants: {
            where: { status: true },
            take: 1,
          },
          images: {
            take: 1,
          },
        },
        take: limit,
        orderBy: {
          id: 'desc',
        },
      });

      results.products = products;
    }

    // Search categories
    if (type === 'all' || type === 'categories') {
      const categories = await prisma.category.findMany({
        where: {
          OR: [
            { name: { contains: searchQuery, mode: 'insensitive' } },
          ],
          status: true,
        },
        include: {
          parent: true,
          _count: {
            select: {
              products: true,
              children: true,
            },
          },
        },
        take: limit,
        orderBy: {
          name: 'asc',
        },
      });

      results.categories = categories;
    }

    // Search users (admin only - consider adding authentication)
    if (type === 'all' || type === 'users') {
      const users = await prisma.user.findMany({
        where: {
          OR: [
            { username: { contains: searchQuery, mode: 'insensitive' } },
            { phone: { contains: searchQuery, mode: 'insensitive' } },
          ],
          status: true,
        },
        include: {
          role: true,
        },
        take: limit,
        orderBy: {
          username: 'asc',
        },
      });

      results.users = users;
    }

    // Get total counts for each type
    if (type === 'all') {
      const [productCount, categoryCount, userCount] = await Promise.all([
        prisma.product.count({
          where: {
            OR: [
              { name: { contains: searchQuery, mode: 'insensitive' } },
              { description: { contains: searchQuery, mode: 'insensitive' } },
              { manufacturer: { contains: searchQuery, mode: 'insensitive' } },
            ],
            status: true,
          },
        }),
        prisma.category.count({
          where: {
            name: { contains: searchQuery, mode: 'insensitive' },
            status: true,
          },
        }),
        prisma.user.count({
          where: {
            OR: [
              { username: { contains: searchQuery, mode: 'insensitive' } },
              { phone: { contains: searchQuery, mode: 'insensitive' } },
            ],
            status: true,
          },
        }),
      ]);

      results.counts = {
        products: productCount,
        categories: categoryCount,
        users: userCount,
      };
    }

    return NextResponse.json({
      query: searchQuery,
      type,
      results,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Search error:', error);
    return NextResponse.json(
      { error: 'Search failed' },
      { status: 500 }
    );
  }
} 