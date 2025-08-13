import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * @swagger
 * /api/variants:
 *   get:
 *     summary: Get all variants
 *     description: Retrieve a paginated list of product variants with optional filtering
 *     tags: [Variants]
 *     parameters:
 *       - $ref: '#/components/parameters/pageParam'
 *       - $ref: '#/components/parameters/limitParam'
 *       - name: product_id
 *         in: query
 *         description: Filter by product ID
 *         required: false
 *         schema:
 *           type: integer
 *       - name: status
 *         in: query
 *         description: Filter by variant status
 *         required: false
 *         schema:
 *           type: string
 *           enum: [true, false]
 *       - name: minPrice
 *         in: query
 *         description: Minimum price filter
 *         required: false
 *         schema:
 *           type: number
 *           format: float
 *       - name: maxPrice
 *         in: query
 *         description: Maximum price filter
 *         required: false
 *         schema:
 *           type: number
 *           format: float
 *       - name: inStock
 *         in: query
 *         description: Filter for variants in stock
 *         required: false
 *         schema:
 *           type: string
 *           enum: [true, false]
 *     responses:
 *       200:
 *         description: List of variants retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 variants:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Variant'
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
    const product_id = searchParams.get('product_id');
    const status = searchParams.get('status');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const inStock = searchParams.get('inStock') === 'true';

    const where: any = {};
    
    if (product_id) where.product_id = parseInt(product_id);
    if (status !== null) where.status = status === 'true';
    if (minPrice) where.price = { gte: parseFloat(minPrice) };
    if (maxPrice) {
      if (where.price) {
        where.price.lte = parseFloat(maxPrice);
      } else {
        where.price = { lte: parseFloat(maxPrice) };
      }
    }
    if (inStock) where.stock = { gt: 0 };

    const variants = await prisma.variant.findMany({
      where,
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
        values: {
          include: {
            attribute_value: {
              include: {
                attribute: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        },
        _count: {
          select: {
            orderItems: true,
          },
        },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: {
        price: 'asc',
      },
    });

    const total = await prisma.variant.count({ where });

    return NextResponse.json({
      variants,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch variants' },
      { status: 500 }
    );
  }
}

/**
 * @swagger
 * /api/variants:
 *   post:
 *     summary: Create a new variant
 *     description: Create a new product variant with attributes and pricing
 *     tags: [Variants]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               product_id:
 *                 type: integer
 *                 description: ID of the product this variant belongs to
 *                 example: 1
 *               name:
 *                 type: string
 *                 description: Variant name (e.g., "128GB", "Black")
 *                 example: "128GB Black"
 *               price:
 *                 type: number
 *                 format: float
 *                 description: Variant price
 *                 example: 999.99
 *               promotion:
 *                 type: number
 *                 format: float
 *                 description: Promotion price (optional)
 *                 example: 899.99
 *               stock:
 *                 type: integer
 *                 description: Available stock quantity
 *                 example: 100
 *               attributes:
 *                 type: array
 *                 description: Array of attribute values for this variant
 *                 items:
 *                   type: object
 *                   properties:
 *                     attribute_id: { type: integer }
 *                     value_id: { type: integer }
 *             required:
 *               - product_id
 *               - name
 *               - price
 *               - stock
 *     responses:
 *       201:
 *         description: Variant created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Variant'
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
      product_id,
      name,
      price,
      promotion = 0,
      stock,
      attribute_values,
    } = body;

    // Validate required fields
    if (!product_id || !name || !price || stock === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate price and stock
    if (price <= 0) {
      return NextResponse.json(
        { error: 'Price must be greater than 0' },
        { status: 400 }
      );
    }

    if (stock < 0) {
      return NextResponse.json(
        { error: 'Stock cannot be negative' },
        { status: 400 }
      );
    }

    // Check if product exists
    const product = await prisma.product.findUnique({
      where: { id: parseInt(product_id) },
    });

    if (!product || !product.status) {
      return NextResponse.json(
        { error: 'Product not found or inactive' },
        { status: 400 }
      );
    }

    // Create variant with attribute values
    const variant = await prisma.variant.create({
      data: {
        product_id: parseInt(product_id),
        name,
        price: parseFloat(price),
        promotion: parseFloat(promotion),
        stock: parseInt(stock),
        values: {
          create: attribute_values?.map((attrValue: any) => ({
            attribute_value_id: parseInt(attrValue.attribute_value_id),
          })),
        },
      },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            category: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
        values: {
          include: {
            attribute_value: {
              include: {
                attribute: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return NextResponse.json(variant, { status: 201 });
  } catch (error) {
    console.error('Error creating variant:', error);
    return NextResponse.json(
      { error: 'Failed to create variant' },
      { status: 500 }
    );
  }
} 