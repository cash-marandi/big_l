import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // These packages use Node.js built-ins / dynamic requires and should not be
  // bundled by Turbopack — keep them external (important on Vercel).
  serverExternalPackages: ["mongodb", "nodemailer", "pdf-lib"],
};

export default nextConfig;