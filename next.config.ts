import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Las pruebas de pantallas compilan aparte, sin tocar lo que se está usando.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  typescript: { tsconfigPath: process.env.NEXT_TSCONFIG ?? "tsconfig.json" },
  async redirects() {
    return [
      {
        source: "/usuarios",
        destination: "/administracion/usuarios",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/backend/:path*",
        destination: `${process.env.API_URL ?? "http://localhost:8080"}/:path*`,
      },
    ];
  },
};

export default nextConfig;
