/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  output: "standalone",
  transpilePackages: ["@reprobug/shared", "@reprobug/ui"],
};

export default nextConfig;
