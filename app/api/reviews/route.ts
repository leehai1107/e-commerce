import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * @swagger
 * /api/reviews:
 *   get:
 *     summary: Get all reviews
 *     description: Retrieve a paginated list of reviews with optional filtering and sorting
 *     tags: [Reviews]
 *     parameters:
 *       - $ref: '#/components/parameters/pageParam'
 *       - $ref: '#/components/parameters/limitParam'
 *       - name: user_id
 *         in: query
 *         description: Filter by user ID
 *         required: false
 *         schema:
 *           type: integer
 *       - name: product_id
 *         in: query
 *         description: Filter by product ID
 *         required: false
 *         schema:
 *           type: integer
 *       - name: rating
 *         in: query
 *         description: Filter by rating value
 *         required: false
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *       - name: sortBy
 *         in: query
 *         description: Sort field
 *         required: false
 *         schema:
 *           type: string
 *           enum: [created_at, rating, helpful_votes]
 *           default: created_at
 *       - name: sortOrder
 *         in: query
 *         description: Sort order
 *         required: false
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: List of reviews retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 reviews:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id: { type: integer }
 *                       rating: { type: integer }
 *                       content: { type: string }
 *                       user: { $ref: '#/components/schemas/User' }
 *                       product: { $ref: '#/components/schemas/Product' }
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *                 averageRating:
 *                   type: object
 *                   properties:
 *                     average: { type: number, format: float }
 *                     count: { type: integer }
 *       500:
 *         $ref: '#/components/responses/InternalServerError'
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const user_id = searchParams.get('user_id');
    const product_id = searchParams.get('product_id');
    const rating = searchParams.get('rating');
    const sortBy = searchParams.get('sortBy') || 'created_at';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    const where: any = {};
    
    if (user_id) where.user_id = parseInt(user_id);
    if (product_id) where.product_id = parseInt(product_id);
    if (rating) where.rating = parseInt(rating);

    const orderBy: any = {};
    orderBy[sortBy] = sortOrder;

    const reviews = await prisma.review.findMany({
      where,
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
            images: {
              take: 1,
            },
          },
        },
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy,
    });

    const total = await prisma.review.count({ where });

    // Calculate average rating if product_id is provided
    let averageRating = null;
    if (product_id) {
      const ratingStats = await prisma.review.aggregate({
        where: { product_id: parseInt(product_id) },
        _avg: {
          rating: true,
        },
        _count: {
          rating: true,
        },
      });
      averageRating = {
        average: ratingStats._avg.rating,
        count: ratingStats._count.rating,
      };
    }

    return NextResponse.json({
      reviews,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      ...(averageRating && { averageRating }),
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch reviews' },
      { status: 500 }
    );
  }
}

/**
 * @swagger
 * /api/reviews:
 *   post:
 *     summary: Create a new review
 *     description: Create a new product review with rating and content
 *     tags: [Reviews]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               user_id:
 *                 type: integer
 *                 description: ID of the user creating the review
 *                 example: 1
 *               product_id:
 *                 type: integer
 *                 description: ID of the product being reviewed
 *                 example: 5
 *               rating:
 *                 type: integer
 *                 description: Rating value (1-5)
 *                 minimum: 1
 *                 maximum: 5
 *                 example: 5
 *               content:
 *                 type: string
 *                 description: Review content/comment
 *                 example: "Great product, highly recommended!"
 *             required:
 *               - user_id
 *               - product_id
 *               - rating
 *     responses:
 *       201:
 *         description: Review created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id: { type: integer }
 *                 rating: { type: integer }
 *                 content: { type: string }
 *                 user_id: { type: integer }
 *                 product_id: { type: integer }
 *                 created_at: { type: string, format: date-time }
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
    const { user_id, product_id, rating, content } = body;

    // Validate required fields
    if (!user_id || !product_id || !rating) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate rating range
    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: 'Rating must be between 1 and 5' },
        { status: 400 }
      );
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: parseInt(user_id) },
    });

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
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

    // Check if user has already reviewed this product
    const existingReview = await prisma.review.findUnique({
      where: {
        user_id_product_id: {
          user_id: parseInt(user_id),
          product_id: parseInt(product_id),
        },
      },
    });

    if (existingReview) {
      return NextResponse.json(
        { error: 'User has already reviewed this product' },
        { status: 400 }
      );
    }

    // Create review
    const review = await prisma.review.create({
      data: {
        user_id: parseInt(user_id),
        product_id: parseInt(product_id),
        rating,
        content: content || null,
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
            images: {
              take: 1,
            },
          },
        },
      },
    });

    return NextResponse.json(review, { status: 201 });
  } catch (error) {
    console.error('Error creating review:', error);
    return NextResponse.json(
      { error: 'Failed to create review' },
      { status: 500 }
    );
  }
} 