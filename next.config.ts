import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Hide the floating "N" dev badge; compile and runtime errors still show.
  devIndicators: false,
  // Let phones on the same network use the dev server (iPhone hotspot and home Wi-Fi addresses).
  allowedDevOrigins: ["172.20.10.*", "192.168.*.*"],
  // pdf.js loads its worker from a path next to its own files, so it must not be bundled.
  serverExternalPackages: ["pdfjs-dist"],
  async headers() {
    const scriptSrc = process.env.NODE_ENV === "development" ? "'self' 'unsafe-inline' 'unsafe-eval'" : "'self' 'unsafe-inline'";
    return [{ source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Permissions-Policy", value: "camera=(self), microphone=(self), geolocation=(self)" },
      { key: "Content-Security-Policy", value: `default-src 'self'; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self' https: ws: wss:; style-src 'self' 'unsafe-inline'; script-src ${scriptSrc}; frame-ancestors 'self'` },
    ] }];
  },
};

export default nextConfig;
