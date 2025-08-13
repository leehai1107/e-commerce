#!/usr/bin/env tsx

import { scanApiRoutes } from '../lib/api-scanner';

/**
 * Utility script to discover and display all API routes
 * Run with: pnpm tsx scripts/discover-routes.ts
 */

console.log('🔍 Scanning API routes...\n');

const routes = scanApiRoutes();

if (routes.length === 0) {
  console.log('❌ No API routes found in /app/api directory');
  process.exit(1);
}

console.log(`✅ Found ${routes.length} API route(s):\n`);

routes.forEach((route, index) => {
  const methodColors = {
    GET: '\x1b[32m',    // Green
    POST: '\x1b[34m',   // Blue
    PUT: '\x1b[33m',    // Yellow
    PATCH: '\x1b[35m',  // Magenta
    DELETE: '\x1b[31m'  // Red
  };
  
  const resetColor = '\x1b[0m';
  
  console.log(`${index + 1}. ${route.path}`);
  console.log(`   📁 File: ${route.filePath}`);
  console.log(`   🔗 Methods: ${route.methods.map(method => 
    `${methodColors[method as keyof typeof methodColors]}${method}${resetColor}`
  ).join(', ')}`);
  
  if (route.isDynamic) {
    console.log(`   🎯 Dynamic: Yes (${route.dynamicParam})`);
  }
  
  console.log('');
});

console.log('📚 These routes will be automatically documented in Swagger UI');
console.log('🌐 Visit /swagger to see the complete API documentation');
console.log('📖 Visit /api/docs to see the OpenAPI specification'); 