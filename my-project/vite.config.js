import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function mediaRangeCacheFix() {
  return {
    name: "media-range-cache-fix",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && /\.mp4(\?|$)/i.test(req.url)) {
          res.setHeader("Cache-Control", "no-store");
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), mediaRangeCacheFix()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          motion: ["framer-motion"],
          icons: ["react-icons"],
        },
      },
    },
  },
});
