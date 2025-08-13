# Automatic API Route Discovery

This e-commerce API now features **automatic route discovery** that automatically generates Swagger documentation for all endpoints in the `/app/api` folder without requiring manual JSDoc annotations.

## 🚀 How It Works

### 1. **Route Scanning**

The system automatically scans your `/app/api` directory and discovers all `route.ts` files, including:

- Static routes (e.g., `/api/users`)
- Dynamic routes (e.g., `/api/users/[id]`)
- Nested routes (e.g., `/api/products/[id]/reviews`)

### 2. **HTTP Method Detection**

For each discovered route, the system automatically detects which HTTP methods are implemented by scanning the file content:

- `GET` - for retrieving data
- `POST` - for creating new resources
- `PUT` - for full updates
- `PATCH` - for partial updates
- `DELETE` - for removing resources

### 3. **Automatic Documentation Generation**

Based on the discovered routes and methods, the system generates comprehensive Swagger documentation including:

- Route summaries and descriptions
- Automatic parameter detection (path, query, body)
- Standard response schemas
- Proper tagging and categorization

## 📁 File Structure

```
app/
├── api/
│   ├── route.ts                    → /api (API info)
│   ├── users/
│   │   ├── route.ts               → /api/users
│   │   └── [id]/
│   │       └── route.ts           → /api/users/[id]
│   ├── products/
│   │   ├── route.ts               → /api/products
│   │   └── [id]/
│   │       └── route.ts           → /api/products/[id]
│   └── categories/
│       └── route.ts               → /api/categories
```

## 🔍 Discovering Routes

### Run the Discovery Script

```bash
# Install dependencies first
pnpm install

# Discover all API routes
pnpm tsx scripts/discover-routes.ts
```

This will show you exactly what routes are being discovered and documented.

### Example Output

```
🔍 Scanning API routes...

✅ Found 8 API route(s):

1. /api
   📁 File: app/api/route.ts
   🔗 Methods: GET

2. /api/users
   📁 File: app/api/users/route.ts
   🔗 Methods: GET, POST

3. /api/users/[id]
   📁 File: app/api/users/[id]/route.ts
   🔗 Methods: GET, PUT, DELETE
   🎯 Dynamic: Yes (id)

4. /api/products
   📁 File: app/api/products/route.ts
   🔗 Methods: GET, POST
...
```

## 🎯 Benefits

### ✅ **Zero Configuration Required**

- Just create your API routes in `/app/api`
- Documentation is automatically generated
- No need to write JSDoc annotations

### ✅ **Always Up-to-Date**

- Documentation automatically reflects your current API structure
- New routes are automatically discovered
- No manual maintenance required

### ✅ **Smart Detection**

- Automatically detects HTTP methods
- Handles dynamic routes with path parameters
- Generates appropriate request/response schemas

### ✅ **Consistent Documentation**

- Standardized response formats
- Consistent error handling
- Proper pagination parameters

## 🛠️ Customization

### Override Auto-Generated Docs

You can still add custom JSDoc annotations to override the auto-generated documentation:

```typescript
/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Custom summary
 *     description: Custom description
 *     tags: [Custom Tag]
 */
export async function GET() {
  // Your implementation
}
```

### Custom Schemas

Add custom schemas in `lib/swagger.ts` to enhance the auto-generated documentation.

## 🔧 Technical Details

### Core Components

- **`lib/api-scanner.ts`** - Route discovery and HTTP method detection
- **`lib/swagger.ts`** - Swagger configuration with auto-generated paths
- **`scripts/discover-routes.ts`** - Utility script for route discovery

### How Method Detection Works

The system scans route files for patterns like:

- `export async function GET`
- `export function POST`
- `export async function PUT`
- etc.

### Dynamic Route Handling

Dynamic routes like `[id]` automatically get:

- Path parameter documentation
- Proper parameter validation
- Appropriate response schemas

## 🚨 Limitations

### Current Limitations

1. **File Reading**: Requires file system access (server-side only)
2. **Pattern Matching**: Relies on specific export patterns
3. **Schema Inference**: Generates generic schemas (can be overridden)

### Future Enhancements

- TypeScript AST parsing for better method detection
- Automatic schema inference from Prisma models
- Support for middleware and authentication detection

## 📚 Usage Examples

### 1. **Create a New API Route**

```typescript
// app/api/orders/route.ts
export async function GET() {
  // List orders
}

export async function POST() {
  // Create order
}
```

This automatically generates documentation for both GET and POST methods.

### 2. **Create a Dynamic Route**

```typescript
// app/api/orders/[id]/route.ts
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  // Get specific order
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  // Update order
}
```

This automatically generates documentation with the `id` path parameter.

### 3. **View Generated Documentation**

- **Swagger UI**: Visit `/swagger`
- **OpenAPI Spec**: Visit `/api/docs`
- **Route Discovery**: Run `pnpm tsx scripts/discover-routes.ts`

## 🎉 Conclusion

With automatic route discovery, you can:

1. **Focus on building your API** instead of writing documentation
2. **Ensure documentation is always current** with your code
3. **Reduce maintenance overhead** for API documentation
4. **Provide consistent API documentation** for your team and users

The system automatically handles the complexity while giving you the flexibility to customize when needed.
