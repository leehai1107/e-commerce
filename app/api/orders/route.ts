import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Get all orders
 *     description: Retrieve a paginated list of orders with optional filtering
 *     tags: [Orders]
 *     parameters:
 *       - $ref: '#/components/parameters/pageParam'
 *       - $ref: '#/components/parameters/limitParam'
 *       - name: user_id
 *         in: query
 *         description: Filter by user ID
 *         required: false
 *         schema:
 *           type: integer
 *       - name: status
 *         in: query
 *         description: Filter by order status
 *         required: false
 *         schema:
 *           type: string
 *           enum: [pending, processing, shipped, delivered, cancelled]
 *       - name: startDate
 *         in: query
 *         description: Filter orders from this date (YYYY-MM-DD)
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *       - name: endDate
 *         in: query
 *         description: Filter orders until this date (YYYY-MM-DD)
 *         required: false
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: List of orders retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 orders:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Order'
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
    const user_id = searchParams.get('user_id');
    const status = searchParams.get('status');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    const where: any = {};
    
    if (user_id) where.user_id = parseInt(user_id);
    if (status) where.status = status;
    if (startDate || endDate) {
      where.created_at = {};
      if (startDate) where.created_at.gte = new Date(startDate);
      if (endDate) where.created_at.lte = new Date(endDate);
    }

    const orders = await prisma.order.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            phone: true,
          },
        },
        items: {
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
            variant: {
              select: {
                id: true,
                name: true,
                price: true,
              },
            },
          },
        },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: {
        created_at: 'desc',
      },
    });

    const total = await prisma.order.count({ where });

    return NextResponse.json({
      orders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Create a new order
 *     description: Create a new order with items and calculate total
 *     tags: [Orders]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               user_id:
 *                 type: integer
 *                 description: ID of the user placing the order
 *                 example: 1
 *               items:
 *                 type: array
 *                 description: Array of order items
 *                 items:
 *                   type: object
 *                   properties:
 *                     product_id:
 *                       type: integer
 *                       description: ID of the product
 *                       example: 1
 *                     variant_id:
 *                       type: integer
 *                       description: ID of the product variant (optional)
 *                       example: 1
 *                     quantity:
 *                       type: integer
 *                       description: Quantity of the item
 *                       example: 2
 *                     name:
 *                       type: string
 *                       description: Product name
 *                       example: "iPhone 15 Pro"
 *                     price:
 *                       type: number
 *                       format: float
 *                       description: Unit price
 *                       example: 999.99
 *                     promotion:
 *                       type: number
 *                       format: float
 *                       description: Promotion discount (optional)
 *                       example: 50.00
 *               status:
 *                 type: string
 *                 description: Order status
 *                 enum: [pending, processing, shipped, delivered, cancelled]
 *                 default: pending
 *                 example: "pending"
 *             required:
 *               - user_id
 *               - items
 *     responses:
 *       201:
 *         description: Order created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Order'
 *       400:
 *         description: Bad request - validation error or insufficient stock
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
    const { user_id, items, status = 'pending' } = body;

    // Validate required fields
    if (!user_id || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate user exists
    const user = await prisma.user.findUnique({
      where: { id: parseInt(user_id) },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 400 }
      );
    }

    // Calculate total and validate items
    let total = 0;
    const orderItems = [];

    for (const item of items) {
      const { product_id, variant_id, quantity, name, price, promotion = 0 } = item;

      if (!product_id || !quantity || !name || !price) {
        return NextResponse.json(
          { error: 'Invalid item data' },
          { status: 400 }
        );
      }

      // Validate product exists
      const product = await prisma.product.findUnique({
        where: { id: parseInt(product_id) },
      });

      if (!product || !product.status) {
        return NextResponse.json(
          { error: `Product ${name} not found or inactive` },
          { status: 400 }
        );
      }

      // Validate variant if provided
      if (variant_id) {
        const variant = await prisma.variant.findUnique({
          where: { id: parseInt(variant_id) },
        });

        if (!variant || !variant.status) {
          return NextResponse.json(
            { error: `Variant not found or inactive` },
            { status: 400 }
          );
        }

        // Check stock
        if (variant.stock < quantity) {
          return NextResponse.json(
            { error: `Insufficient stock for ${name}` },
            { status: 400 }
          );
        }
      }

      const itemTotal = (parseFloat(price) - parseFloat(promotion)) * quantity;
      total += itemTotal;

      orderItems.push({
        product_id: parseInt(product_id),
        variant_id: variant_id ? parseInt(variant_id) : null,
        name,
        quantity,
        price: parseFloat(price),
        promotion: parseFloat(promotion),
      });
    }

    // Create order with items
    const order = await prisma.order.create({
      data: {
        user_id: parseInt(user_id),
        status,
        total,
        items: {
          create: orderItems,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            phone: true,
          },
        },
        items: {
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
            variant: {
              select: {
                id: true,
                name: true,
                price: true,
              },
            },
          },
        },
      },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json(
      { error: 'Failed to create order' },
      { status: 500 }
    );
  }
} 