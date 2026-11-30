import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/usaid-files-explorer/",
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "github-pages-spa",
      closeBundle() {
        const dist = path.resolve("dist");
        fs.copyFileSync(path.join(dist, "index.html"), path.join(dist, "404.html"));
      },
    },
  ],
});
