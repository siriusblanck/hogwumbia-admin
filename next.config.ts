import type { NextConfig } from "next";

// Only generated images from this project's public `generations` bucket may be optimized.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  // The README documents 127.0.0.1 as a local origin (with its own OAuth callback).
  allowedDevOrigins: ["127.0.0.1"],
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
  // Votes live inside the media library; chain steps and the mix live on each prompt chain.
  // Temporary (307) so browsers don't cache the moves while the layout is still settling.
  async redirects() {
    return [
      { source: "/votes", destination: "/media/votes", permanent: false },
      { source: "/prompt-chain-steps", destination: "/prompt-chains", permanent: false },
      { source: "/prompt-chain-mix", destination: "/prompt-chains", permanent: false },
      { source: "/prompt-chain-mix/:id", destination: "/prompt-chains/:id", permanent: false },
    ];
  },
  images: {
    remotePatterns: supabaseUrl
      ? [{
        protocol: "https",
        hostname: new URL(supabaseUrl).hostname,
        port: "",
        pathname: "/storage/v1/object/public/generations/**",
        search: "",
      }]
      : [],
  },
};

export default nextConfig;
