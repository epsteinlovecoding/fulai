/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // Allow remote image URLs that admins paste for menu items.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
};

export default nextConfig;
