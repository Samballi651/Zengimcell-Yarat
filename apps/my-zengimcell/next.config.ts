import type { NextConfig } from 'next';

// The app is built to live as a section of zengim.az (default: zengim.az/my).
// Set NEXT_PUBLIC_BASE_PATH="" to serve it from the root (e.g. a standalone test host).
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '/my';

const config: NextConfig = {
  basePath: basePath || undefined,
  poweredByHeader: false,
  reactStrictMode: true,
  async redirects() {
    // When mounted under a base path, send the bare host root to the section on standalone hosts.
    return basePath
      ? [{ source: '/', destination: basePath, permanent: false, basePath: false }]
      : [];
  },
};

export default config;
