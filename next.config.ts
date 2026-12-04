import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Bat buoc cho Dockerfile tren VPS: build ra .next/standalone
  output: "standalone",
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.cloudinary.com',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'images.pexels.com',
      },
      {
        protocol: 'https',
        hostname: 'api.dicebear.com',
      },
    ],
  },

  experimental: {
    optimizePackageImports: [
      'lucide-react',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-popover',
      '@radix-ui/react-scroll-area',
      '@tiptap/react',
      '@tiptap/core',
      '@tiptap/starter-kit',
      'date-fns',
      'framer-motion'
    ],
  },

  // Giữ các gói nặng ở ngoài bundle server: webpack không phải parse/bundle lại
  // mỗi lần build, server bundle nhỏ hơn và khởi động nhanh hơn.
  serverExternalPackages: ["ioredis", "@prisma/client", "prisma", "bcrypt", "cloudinary", "isomorphic-dompurify", "jsdom"],

  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },

  webpack: (config, { isServer }) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      "node:diagnostics_channel": "diagnostics_channel",
    };
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        module: false,
      };
    }
    return config;
  },
};

export default nextConfig;
