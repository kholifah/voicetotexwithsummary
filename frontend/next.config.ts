// import type { NextConfig } from "next";

// const nextConfig: NextConfig = {
//   /* config options here */
//   images: {
//     domains: ["i.pravatar.cc"],
//   },
// };

// export default nextConfig;

const path = require('path');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // This tells Next.js exactly where the project lives
  outputFileTracingRoot: path.join(__dirname, './'),
  
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://127.0.0.1:5000/api/:path*',
      },
    ]
  },
}

module.exports = nextConfig