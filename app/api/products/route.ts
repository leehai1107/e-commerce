import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: Get all products
 *     description: Retrieve a paginated list of products with optional filtering and search
 *     tags: [Products]
 *     parameters:
 *       - $ref: '#/components/parameters/pageParam'
 *       - $ref: '#/components/parameters/limitParam'
 *       - $ref: '#/components/parameters/searchParam'
 *       - name: category
 *         in: query
 *         description: Filter by category ID
 *         required: false
 *         schema:
 *           type: integer
 *       - name: status
 *         in: query
 *         description: Filter by product status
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
 *     responses:
 *       200:
 *         description: List of products retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 products:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Product'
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
    const category = searchParams.get('category');
    const search = searchParams.get('search');
    const status = searchParams.get('status');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');

    const where: any = {};
    
    if (category) where.category_id = parseInt(category);
    if (status !== null) where.status = status === 'true';
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { manufacturer: { contains: search, mode: 'insensitive' } },
      ];
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        variants: {
          where: {
            ...(minPrice && { price: { gte: parseFloat(minPrice) } }),
            ...(maxPrice && { price: { lte: parseFloat(maxPrice) } }),
          },
        },
        images: true,
        attributes: {
          include: {
            values: true,
          },
        },
        reviews: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
              },
            },
          },
        },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy: {
        id: 'desc',
      },
    });

    const total = await prisma.product.count({ where });

    return NextResponse.json({
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    );
  }
}

/**
 * @swagger
 * /api/products:
 *   post:
 *     summary: Create a new product
 *     description: Create a new product with variants, attributes, and images
 *     tags: [Products]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Product name
 *                 example: "iPhone 15 Pro"
 *               description:
 *                 type: string
 *                 description: Product description
 *                 example: "Latest iPhone with advanced features"
 *               manufacturer:
 *                 type: string
 *                 description: Product manufacturer
 *                 example: "Apple Inc."
 *               slug:
 *                 type: string
 *                 description: Unique product slug
 *                 example: "iphone-15-pro"
 *               category_id:
 *                 type: integer
 *                 description: ID of the product category
 *                 example: 1
 *               attributes:
 *                 type: array
 *                 description: Product attributes
 *                 items:
 *                   type: object
 *                   properties:
 *                     name:
 *                       type: string
 *                       example: "Color"
 *                     values:
 *                       type: array
 *                       items:
 *                         type: string
 *                       example: ["Black", "White", "Gold"]
 *               variants:
 *                 type: array
 *                 description: Product variants
 *                 items:
 *                   type: object
 *                   properties:
 *                     name:
 *                       type: string
 *                       example: "128GB"
 *                     price:
 *                       type: number
 *                       format: float
 *                       example: 999.99
 *                     promotion:
 *                       type: number
 *                       format: float
 *                       example: 0
 *                     stock:
 *                       type: integer
 *                       example: 100
 *               images:
 *                 type: array
 *                 description: Product image URLs
 *                 items:
 *                   type: string
 *                   example: "https://example.com/image1.jpg"
 *             required:
 *               - name
 *               - description
 *               - manufacturer
 *               - slug
 *               - category_id
 *     responses:
 *       201:
 *         description: Product created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Product'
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
    const {
      name,
      description,
      manufacturer,
      slug,
      category_id,
      attributes,
      variants,
      images,
    } = body;

    // Validate required fields
    if (!name || !description || !manufacturer || !slug || !category_id) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Check if slug already exists
    const existingProduct = await prisma.product.findUnique({
      where: { slug },
    });

    if (existingProduct) {
      return NextResponse.json(
        { error: 'Product slug already exists' },
        { status: 400 }
      );
    }

    // Create product with related data
    const product = await prisma.product.create({
      data: {
        name,
        description,
        manufacturer,
        slug,
        category_id: parseInt(category_id),
        attributes: {
          create: attributes?.map((attr: any) => ({
            name: attr.name,
            values: {
              create: attr.values?.map((value: string) => ({
                value,
              })),
            },
          })),
        },
        variants: {
          create: variants?.map((variant: any) => ({
            name: variant.name,
            price: variant.price,
            promotion: variant.promotion || 0,
            stock: variant.stock,
          })),
        },
        images: {
          create: images?.map((image: string) => ({
            url: image,
          })),
        },
      },
      include: {
        category: true,
        attributes: {
          include: {
            values: true,
          },
        },
        variants: true,
        images: true,
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error('Error creating product:', error);
    return NextResponse.json(
      { error: 'Failed to create product' },
      { status: 500 }
    );
  }
} 