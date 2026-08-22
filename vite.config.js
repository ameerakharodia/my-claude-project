export default defineConfig({
  base: './',
  plugins: [react()],
})
import react from "@vitejs/plugin-react";

// During local development, Vite runs on its own port and proxies
// /api/* calls through to the Express server (see server/index.js)
// so the browser only ever talks to one origin.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
    },
  },
});
