/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["*"],
  experimental: {
    optimizePackageImports: ['antd', '@ant-design/icons'],
    serverComponentsExternalPackages: ['@prisma/client'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'api.dicebear.com',
      },
      {
        protocol: 'https',
        hostname: 'xtqvtkrwogqjvsjbtjjz.supabase.co',
      }
    ],
  }
};

export default nextConfig;

