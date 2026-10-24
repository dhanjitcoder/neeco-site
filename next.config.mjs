/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  experimental: {
    serverActions: { bodySizeLimit: '12mb' },
    optimizePackageImports: ['lucide-react'],
  },
};
export default nextConfig;
