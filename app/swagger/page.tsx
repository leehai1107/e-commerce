'use client';

import SwaggerUIWrapper from '@/components/ui/swagger-ui-wrapper';

export default function SwaggerPage() {
    return (
        <div className="min-h-screen bg-gray-50">
            <div className="container mx-auto px-4 py-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-6">E-commerce API Documentation</h1>
                <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                    <SwaggerUIWrapper
                        url="/api/docs"
                        docExpansion="list"
                        defaultModelsExpandDepth={2}
                        defaultModelExpandDepth={2}
                        displayOperationId={false}
                        displayRequestDuration={true}
                        filter={true}
                        showExtensions={true}
                        showCommonExtensions={true}
                        tryItOutEnabled={true}
                        requestInterceptor={(request: any) => {
                            // Add any custom request headers or modifications here
                            return request;
                        }}
                        responseInterceptor={(response: any) => {
                            // Add any custom response handling here
                            return response;
                        }}
                    />
                </div>
            </div>
        </div>
    );
} 