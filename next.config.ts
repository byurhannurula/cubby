import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Docker image runs the standalone server (node server.js).
  output: 'standalone',
  // The tracer matches run-time paths by name and would copy the real database
  // and photos into the server build. This covers the routes; the start-up
  // code needs the turbopackIgnore hints in src/server/db.
  outputFileTracingExcludes: {
    '/*': ['./data/**/*', './data-demo/**/*', './src/**/*'],
  },
  // It covers the bottom bar on phones.
  devIndicators: false,
  // Native module: keep it out of the server bundle.
  serverExternalPackages: ['better-sqlite3', 'sharp'],
  poweredByHeader: false,
  headers: async () => [
    {
      source: '/:path*',
      headers: [
        // No other site can show Cubby in a frame and steal clicks.
        {
          key: 'Content-Security-Policy',
          value:
            "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
        },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        // Shops do not see the address of the home server.
        { key: 'Referrer-Policy', value: 'same-origin' },
      ],
    },
  ],
  // The Data page moved into Settings.
  redirects: async () => [
    { source: '/data', destination: '/settings', permanent: false },
  ],
  experimental: {
    // The container's file system is read-only.
    isrFlushToDisk: false,
    // Phone photos go through a server action.
    serverActions: { bodySizeLimit: '25mb' },
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
