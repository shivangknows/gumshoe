/** @type {import('next').NextConfig} */

// Where the FastAPI server runs. Set API_PROXY_URL to the Render address when deploying.
const API_PROXY_URL = process.env.API_PROXY_URL ?? "http://localhost:8000";

module.exports = {
  // The browser only talks to the website, which passes /api/* on to the server.
  // This keeps the login cookie on one domain.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_PROXY_URL}/:path*` }];
  },
  experimental: {
    proxyTimeout: 120_000, // writing a new case with AI can take longer than the 30s default
  },
};