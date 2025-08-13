import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * @swagger
 * /api/categories:
 *   get:
 *     summary: Get all categories
 *     description: Retrieve a paginated list of categories with hierarchical structure
 *     tags: [Categories]
 *     parameters:
 *       - $ref: '#/components/parameters/pageParam'
 *       - name: limit
 *         in: query
 *         description: Number of items per page
 *         required: false
 *         schema:
 *           type: integer
 *           default: 50
 *           minimum: 1
 *           maximum: 100
 *       - name: parent
 *         in: query
 *         description: Filter by parent category ID (use 'null' for root categories)
 *         required: false
 *         schema:
 *           type: string
 *           example: "null"
 *       - name: status
 *         in: query
 *         description: Filter by category status
 *         required: false
 *         schema:
 *           type: string
 *           enum: [true, false]
 *       - name: includeProducts
 *         in: query
 *         description: Include sample products in response
 *         required: false
 *         schema:
 *           type: string
 *           enum: [true, false]
 *     responses:
 *       200:
 *         description: List of categories retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 categories:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Category'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const parent = searchParams.get('parent');
    const status = searchParams.get('status');
    const includeProducts = searchParams.get('includeProducts') === 'true';

    const where: any = {};
    
    if (parent === 'null' || parent === '0') {
      where.parent_id = null;
    } else if (parent) {
      where.parent_id = parseInt(parent);
    }
    
    if (status !== null) where.status = status === 'true';

    const categories = await prisma.category.findMany({
      where,
      include: {
        parent: true,
        children: {
          where: { status: true },
          include: {
            _count: {
              select: {
                children: true,
                products: true,
              },
            },
          },
        },
        _count: {
          select: {
            children: true,
            products: true,
          },
        },
        ...(includeProducts && {
          products: {
            where: { status: true },
            take: 5, // Limit products per category
            include: {
              variants: true,
              images: true,
            },
          },
        }),
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: [
        { parent_id: 'asc' },
        { name: 'asc' },
      ],
    });

    const total = await prisma.category.count({ where });

    return NextResponse.json({
      categories,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}

/**
 * @swagger
 * /api/categories:
 *   post:
 *     summary: Create a new category
 *     description: Create a new category with optional parent and attributes
 *     tags: [Categories]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Category name
 *                 example: "Electronics"
 *               slug:
 *                 type: string
 *                 description: Unique category slug
 *                 example: "electronics"
 *               parent_id:
 *                 type: integer
 *                 description: ID of the parent category (optional for root categories)
 *                 example: null
 *               attributes:
 *                 type: array
 *                 description: Category attributes
 *                 items:
 *                   type: object
 *                   properties:
 *                     attribute:
 *                       type: string
 *                       example: "Type"
 *                     value:
 *                       type: string
 *                       example: "Digital"
 *             required:
 *               - name
 *               - slug
 *     responses:
 *       201:
 *         description: Category created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Category'
 *       400:
 *         description: Bad request - validation error or slug already exists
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
    const { name, slug, parent_id, attributes } = body;

    // Validate required fields
    if (!name || !slug) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Check if slug already exists
    const existingCategory = await prisma.category.findUnique({
      where: { slug },
    });

    if (existingCategory) {
      return NextResponse.json(
        { error: 'Category slug already exists' },
        { status: 400 }
      );
    }

    // Validate parent_id if provided
    if (parent_id) {
      const parentCategory = await prisma.category.findUnique({
        where: { id: parseInt(parent_id) },
      });

      if (!parentCategory) {
        return NextResponse.json(
          { error: 'Parent category not found' },
          { status: 400 }
        );
      }
    }

    // Create category with attributes
    const category = await prisma.category.create({
      data: {
        name,
        slug,
        parent_id: parent_id ? parseInt(parent_id) : null,
        attributes: {
          create: attributes?.map((attr: any) => ({
            attribute: attr.attribute,
            value: attr.value,
          })),
        },
      },
      include: {
        parent: true,
        children: true,
        attributes: true,
      },
    });

    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    console.error('Error creating category:', error);
    return NextResponse.json(
      { error: 'Failed to create category' },
      { status: 500 }
    );
  }
} 