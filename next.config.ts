import type { NextConfig } from "next";

const dev = process.env.NODE_ENV === "development";
const nextConfig: NextConfig = {
  // Cloudflare serves out/ and handles public/_redirects in production.
  output: dev ? undefined : "export",
  devIndicators: false,
  images: { unoptimized: true },
};

if (dev) {
  nextConfig.redirects = async () => [
    { source: "/resume", destination: "/Chinmay_Kudalkar_Resume.pdf", permanent: false },
  ];
}

export default nextConfig;
