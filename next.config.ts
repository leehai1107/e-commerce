import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ['swagger-ui-react'],
  webpack: (config) => {
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
    };
    return config;
  },
};

export default nextConfig;
