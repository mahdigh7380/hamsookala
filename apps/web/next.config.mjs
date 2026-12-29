/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Arena previews are served from a per-session e2b origin. Allow those
  // origins for Next's development asset requests while keeping rewrites relative.
  allowedDevOrigins: ['*.e2b.app'],
  async rewrites() {
    const apiBase = process.env.API_INTERNAL_URL || 'http://localhost:4000';
    // Server components use the same internal endpoint as the rewrite. This
    // is development-only; production deployments should set API_INTERNAL_URL
    // explicitly instead of relying on a container-local default.
    if (process.env.NODE_ENV !== 'production') process.env.API_INTERNAL_URL = apiBase;
    return [
      {
        source: '/api/v1/:path*',
        destination: `${apiBase}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
