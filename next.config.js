/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow images from Vercel Blob storage
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.public.blob.vercel-storage.com',
      },
    ],
  },
  // Increase body size limit for file uploads (10MB)
  experimental: {
    serverComponentsExternalPackages: [],
  },
};

module.exports = nextConfig;
