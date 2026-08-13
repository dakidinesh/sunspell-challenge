import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // FFmpeg.wasm loads core from CDN via blob URLs in the browser
  serverExternalPackages: ["@ffmpeg/ffmpeg", "@ffmpeg/util"],
};

export default nextConfig;
