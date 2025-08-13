import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * @swagger
 * /api/promotions:
 *   get:
 *     summary: Get all promotions
 *     description: Retrieve a paginated list of promotions with optional filtering
 *     tags: [Promotions]
 *     parameters:
 *       - $ref: '#/components/parameters/pageParam'
 *       - $ref: '#/components/parameters/limitParam'
 *       - name: type
 *         in: query
 *         description: Filter by promotion type
 *         required: false
 *         schema:
 *           type: string
 *           enum: [percentage, fixed, buy_get]
 *       - name: status
 *         in: query
 *         description: Filter by promotion status
 *         required: false
 *         schema:
 *           type: string
 *           enum: [true, false]
 *       - name: active
 *         in: query
 *         description: Filter for currently active promotions
 *         required: false
 *         schema:
 *           type: string
 *           enum: [true, false]
 *     responses:
 *       200:
 *         description: List of promotions retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 promotions:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id: { type: integer }
 *                       name: { type: string }
 *                       description: { type: string }
 *                       discount_type: { type: string }
 *                       discount_value: { type: number }
 *                       start_date: { type: string, format: date-time }
 *                       end_date: { type: string, format: date-time }
 *                       status: { type: boolean }
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const type = searchParams.get('type');
    const status = searchParams.get('status');
    const active = searchParams.get('active') === 'true';

    const where: any = {};
    
    if (type) where.discount_type = type;
    if (status !== null) where.status = status === 'true';
    if (active) {
      const now = new Date();
      where.start_date = { lte: now };
      where.end_date = { gte: now };
      where.status = true;
    }

    const promotions = await prisma.promotion.findMany({
      where,
      include: {
        product_promotions: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                images: {
                  take: 1,
                },
              },
            },
          },
        },
        category_promotions: {
          include: {
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
        buy_get_promotions: {
          include: {
            buy_product: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
            get_product: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
        _count: {
          select: {
            product_promotions: true,
            category_promotions: true,
            buy_get_promotions: true,
          },
        },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: {
        created_at: 'desc',
      },
    });

    const total = await prisma.promotion.count({ where });

    return NextResponse.json({
      promotions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch promotions' },
      { status: 500 }
    );
  }
}

/**
 * @swagger
 * /api/promotions:
 *   post:
 *     summary: Create a new promotion
 *     description: Create a new promotion with optional product, category, or buy-get associations
 *     tags: [Promotions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Promotion name
 *                 example: "Summer Sale 20% Off"
 *               description:
 *                 type: string
 *                 description: Promotion description
 *                 example: "Get 20% off on all summer items"
 *               discount_type:
 *                 type: string
 *                 description: Type of discount
 *                 enum: [percentage, fixed, free, buy_x_get_y]
 *                 example: "percentage"
 *               discount_value:
 *                 type: number
 *                 description: Discount value (percentage, fixed amount, or quantity)
 *                 example: 20
 *               start_date:
 *                 type: string
 *                 format: date-time
 *                 description: Promotion start date
 *                 example: "2024-06-01T00:00:00.000Z"
 *               end_date:
 *                 type: string
 *                 format: date-time
 *                 description: Promotion end date
 *                 example: "2024-08-31T23:59:59.000Z"
 *               product_ids:
 *                 type: array
 *                 description: Array of product IDs for product-specific promotions
 *                 items:
 *                   type: integer
 *                 example: [1, 2, 3]
 *               category_ids:
 *                 type: array
 *                 description: Array of category IDs for category-wide promotions
 *                 items:
 *                   type: integer
 *                 example: [5, 6]
 *               buy_get_promotions:
 *                 type: array
 *                 description: Buy X Get Y promotion rules
 *                 items:
 *                   type: object
 *                   properties:
 *                     buy_product_id: { type: integer }
 *                     buy_quantity: { type: integer }
 *                     get_product_id: { type: integer }
 *                     get_quantity: { type: integer }
 *             required:
 *               - name
 *               - discount_type
 *               - start_date
 *               - end_date
 *     responses:
 *       201:
 *         description: Promotion created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id: { type: integer }
 *                 name: { type: string }
 *                 description: { type: string }
 *                 discount_type: { type: string }
 *                 discount_value: { type: number }
 *                 start_date: { type: string, format: date-time }
 *                 end_date: { type: string, format: date-time }
 *                 status: { type: boolean }
 *       400:
 *         description: Bad request - validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      name,
      description,
      discount_type,
      discount_value,
      start_date,
      end_date,
      product_ids,
      category_ids,
      buy_get_promotions,
    } = body;

    // Validate required fields
    if (!name || !discount_type || !start_date || !end_date) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate discount_type
    const validTypes = ['percentage', 'fixed', 'free', 'buy_x_get_y'];
    if (!validTypes.includes(discount_type)) {
      return NextResponse.json(
        { error: 'Invalid discount type' },
        { status: 400 }
      );
    }

    // Validate dates
    const start = new Date(start_date);
    const end = new Date(end_date);
    
    if (start >= end) {
      return NextResponse.json(
        { error: 'End date must be after start date' },
        { status: 400 }
      );
    }

    // Validate discount_value for non-free promotions
    if (discount_type !== 'free' && discount_type !== 'buy_x_get_y' && !discount_value) {
      return NextResponse.json(
        { error: 'Discount value is required for this discount type' },
        { status: 400 }
      );
    }

    // Create promotion with related data
    const promotion = await prisma.promotion.create({
      data: {
        name,
        description,
        discount_type,
        discount_value: discount_value ? parseFloat(discount_value) : null,
        start_date: start,
        end_date: end,
        product_promotions: {
          create: product_ids?.map((id: number) => ({
            product_id: id,
          })),
        },
        category_promotions: {
          create: category_ids?.map((id: number) => ({
            category_id: id,
          })),
        },
        buy_get_promotions: {
          create: buy_get_promotions?.map((promo: any) => ({
            buy_product_id: promo.buy_product_id,
            get_product_id: promo.get_product_id,
            get_quantity: promo.get_quantity,
            auto_add: promo.auto_add !== false,
          })),
        },
      },
      include: {
        product_promotions: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
        category_promotions: {
          include: {
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
        buy_get_promotions: {
          include: {
            buy_product: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
            get_product: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json(promotion, { status: 201 });
  } catch (error) {
    console.error('Error creating promotion:', error);
    return NextResponse.json(
      { error: 'Failed to create promotion' },
      { status: 500 }
    );
  }
} 