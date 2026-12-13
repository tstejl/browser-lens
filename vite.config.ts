import path from "node:path";
import { defineConfig } from "vite";
import solid from "@solidjs/vite-plugin";
import tailwindcss from "@tailwindcss/vite";

const ROOT = import.meta.dirname;

export default defineConfig({
  root: path.join(ROOT, "src"),
  plugins: [solid(), tailwindcss()],
  build: {
    outDir: path.join(ROOT, "dist", "extension"),
    emptyOutDir: true,
    target: "chrome120",
    minify: false,
    sourcemap: true,
    modulePreload: false,
    rollupOptions: {
      input: {
        background: path.join(ROOT, "src", "background.ts"),
        options: path.join(ROOT, "src", "options", "options.html"),
        history: path.join(ROOT, "src", "history", "history.html")
      },
      output: {
        entryFileNames: "[name].js",
        chunkFileNames: "chunks/[name]-[hash].js",
        assetFileNames: "assets/[name]-[hash][extname]"
      }
    }
  }
});
