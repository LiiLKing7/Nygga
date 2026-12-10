import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

function analytics() {
  async function configure(server) {
    const { createStats } = await import("./server/stats.js");
    const stats = createStats();
    server.middlewares.use("/api/stats", stats.router);
    server.httpServer?.once("close", stats.close);
  }

  return {
    name: "invite-analytics",
    configureServer: configure,
    configurePreviewServer: configure,
  };
}

export default defineConfig({
  esbuild: { jsx: "automatic" },
  plugins: [tailwindcss(), analytics()],
});
