'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';

// Dynamically import SwaggerUI to avoid SSR issues
const SwaggerUI = dynamic(() => import('swagger-ui-react'), {
  ssr: false,
  loading: () => <div className="p-8 text-center">Loading API documentation...</div>
});

// Import CSS in a way that works with Next.js
import 'swagger-ui-react/swagger-ui.css';

// Suppress console errors for UNSAFE_componentWillReceiveProps warnings
const suppressConsoleErrors = () => {
    const originalError = console.error;
    console.error = (...args: any[]) => {
        const message = args[0];
        if (
            typeof message === 'string' &&
            (message.includes('UNSAFE_componentWillReceiveProps') ||
                message.includes('ModelCollapse') ||
                message.includes('OperationContainer'))
        ) {
            return; // Suppress these specific warnings
        }
        originalError.apply(console, args);
    };

    return () => {
        console.error = originalError;
    };
};

interface SwaggerUIWrapperProps {
    url: string;
    docExpansion?: 'list' | 'full' | 'none';
    defaultModelsExpandDepth?: number;
    defaultModelExpandDepth?: number;
    displayOperationId?: boolean;
    displayRequestDuration?: boolean;
    filter?: boolean;
    showExtensions?: boolean;
    showCommonExtensions?: boolean;
    tryItOutEnabled?: boolean;
    requestInterceptor?: (request: any) => any;
    responseInterceptor?: (response: any) => any;
}

export default function SwaggerUIWrapper(props: SwaggerUIWrapperProps) {
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
        const cleanup = suppressConsoleErrors();
        return cleanup;
    }, []);

    if (!isClient) {
        return <div className="p-8 text-center">Loading...</div>;
    }

    return (
        <div className="swagger-ui-wrapper">
            <SwaggerUI {...props} />
        </div>
    );
} 