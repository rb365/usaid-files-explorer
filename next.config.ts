import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Money figures are read from DuckDB on each request. Do not prerender or cache them.
  serverExternalPackages: ["@duckdb/node-api", "@duckdb/node-bindings"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
