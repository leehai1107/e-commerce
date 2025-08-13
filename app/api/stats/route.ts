import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * @swagger
 * /api/stats:
 *   get:
 *     summary: Get platform statistics
 *     description: Retrieve comprehensive platform statistics and analytics for dashboard
 *     tags: [Stats]
 *     parameters:
 *       - name: period
 *         in: query
 *         description: Time period for statistics in days
 *         required: false
 *         schema:
 *           type: string
 *           default: "30"
 *           example: "30"
 *     responses:
 *       200:
 *         description: Statistics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 overview:
 *                   type: object
 *                   description: Basic platform counts
 *                   properties:
 *                     totalUsers:
 *                       type: integer
 *                       description: Total number of users
 *                       example: 1250
 *                     totalProducts:
 *                       type: integer
 *                       description: Total number of products
 *                       example: 450
 *                     totalCategories:
 *                       type: integer
 *                       description: Total number of categories
 *                       example: 25
 *                     totalOrders:
 *                       type: integer
 *                       description: Total number of orders
 *                       example: 3200
 *                     totalReviews:
 *                       type: integer
 *                       description: Total number of reviews
 *                       example: 1800
 *                     activeUsers:
 *                       type: integer
 *                       description: Number of active users
 *                       example: 1100
 *                     activeProducts:
 *                       type: integer
 *                       description: Number of active products
 *                       example: 400
 *                     activeCategories:
 *                       type: integer
 *                       description: Number of active categories
 *                       example: 22
 *                 period:
 *                   type: string
 *                   description: Time period for the statistics
 *                   example: "30 days"
 *                 orders:
 *                   type: object
 *                   description: Order-related statistics
 *                   properties:
 *                     recent:
 *                       type: array
 *                       description: Recent orders
 *                       items:
 *                         $ref: '#/components/schemas/Order'
 *                     stats:
 *                       type: object
 *                       properties:
 *                         total:
 *                           type: number
 *                           format: float
 *                           description: Total order value
 *                           example: 125000.50
 *                         count:
 *                           type: integer
 *                           description: Number of orders
 *                           example: 150
 *                         average:
 *                           type: number
 *                           format: float
 *                           description: Average order value
 *                           example: 833.34
 *                 reviews:
 *                   type: object
 *                   description: Review-related statistics
 *                   properties:
 *                     recent:
 *                       type: array
 *                       description: Recent reviews
 *                       items:
 *                         type: object
 *                         properties:
 *                           id: { type: integer }
 *                           rating: { type: integer }
 *                           comment: { type: string }
 *                           user: { $ref: '#/components/schemas/User' }
 *                           product: { $ref: '#/components/schemas/Product' }
 *                     stats:
 *                       type: object
 *                       properties:
 *                         averageRating:
 *                           type: number
 *                           format: float
 *                           description: Average review rating
 *                           example: 4.2
 *                         count:
 *                           type: integer
 *                           description: Number of reviews
 *                           example: 85
 *                 topProducts:
 *                   type: array
 *                   description: Top products by review count
 *                   items:
 *                     type: object
 *                     properties:
 *                       id: { type: integer }
 *                       name: { type: string }
 *                       slug: { type: string }
 *                       averageRating: { type: number, format: float }
 *                       _count: { type: object }
 *                 topCategories:
 *                   type: array
 *                   description: Top categories by product count
 *                   items:
 *                     type: object
 *                     properties:
 *                       id: { type: integer }
 *                       name: { type: string }
 *                       slug: { type: string }
 *                       _count: { type: object }
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *                   description: When the statistics were generated
 *                   example: "2024-01-15T10:30:00.000Z"
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || '30'; // days
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    // Get basic counts
    const [
      totalUsers,
      totalProducts,
      totalCategories,
      totalOrders,
      totalReviews,
      activeUsers,
      activeProducts,
      activeCategories,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.product.count(),
      prisma.category.count(),
      prisma.order.count(),
      prisma.review.count(),
      prisma.user.count({ where: { status: true } }),
      prisma.product.count({ where: { status: true } }),
      prisma.category.count({ where: { status: true } }),
    ]);

    // Get recent orders
    const recentOrders = await prisma.order.findMany({
      where: {
        created_at: { gte: startDate },
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
        items: {
          take: 1,
        },
      },
      take: 5,
      orderBy: {
        created_at: 'desc',
      },
    });

    // Get recent reviews
    const recentReviews = await prisma.review.findMany({
      where: {
        created_at: { gte: startDate },
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
          },
        },
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
      take: 5,
      orderBy: {
        created_at: 'desc',
      },
    });

    // Get order statistics
    const orderStats = await prisma.order.aggregate({
      where: {
        created_at: { gte: startDate },
      },
      _sum: {
        total: true,
      },
      _count: {
        id: true,
      },
      _avg: {
        total: true,
      },
    });

    // Get review statistics
    const reviewStats = await prisma.review.aggregate({
      where: {
        created_at: { gte: startDate },
      },
      _avg: {
        rating: true,
      },
      _count: {
        id: true,
      },
    });

    // Get top products by reviews
    const topProducts = await prisma.product.findMany({
      where: {
        status: true,
        reviews: {
          some: {
            created_at: { gte: startDate },
          },
        },
      },
      include: {
        _count: {
          select: {
            reviews: true,
          },
        },
        reviews: {
          select: {
            rating: true,
          },
        },
        images: {
          take: 1,
        },
      },
      take: 5,
      orderBy: {
        reviews: {
          _count: 'desc',
        },
      },
    });

    // Calculate average ratings for top products
    const topProductsWithAvg = topProducts.map(product => {
      const avgRating = product.reviews.reduce((sum, review) => sum + review.rating, 0) / product.reviews.length;
      return {
        ...product,
        averageRating: Math.round(avgRating * 10) / 10,
        reviews: undefined, // Remove reviews array to avoid large response
      };
    });

    // Get category statistics
    const categoryStats = await prisma.category.findMany({
      where: {
        status: true,
      },
      include: {
        _count: {
          select: {
            products: true,
            children: true,
          },
        },
      },
      take: 10,
      orderBy: {
        products: {
          _count: 'desc',
        },
      },
    });

    return NextResponse.json({
      overview: {
        totalUsers,
        totalProducts,
        totalCategories,
        totalOrders,
        totalReviews,
        activeUsers,
        activeProducts,
        activeCategories,
      },
      period: `${period} days`,
      orders: {
        recent: recentOrders,
        stats: {
          total: orderStats._sum.total || 0,
          count: orderStats._count.id,
          average: orderStats._avg.total || 0,
        },
      },
      reviews: {
        recent: recentReviews,
        stats: {
          averageRating: reviewStats._avg.rating || 0,
          count: reviewStats._count.id,
        },
      },
      topProducts: topProductsWithAvg,
      topCategories: categoryStats,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Stats error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch statistics' },
      { status: 500 }
    );
  }
} 