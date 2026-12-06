import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";

// Local only: serve /api/airdrop in dev and preview (Vercel serves api/airdrop.js in production).
function localApi() {
  const install = (server, preview) => {
    const local = `${homedir()}/.tripwire-keys/sponsor.json`;
    if (!process.env.SPONSOR_KEYPAIR && existsSync(local)) process.env.SPONSOR_KEYPAIR = readFileSync(local, "utf8");
    server.middlewares.use("/api/airdrop", async (req, res) => {
      let raw = "";
      for await (const chunk of req) raw += chunk;
      try {
        const { airdrop } = preview ? await import("./api/airdrop.js") : await server.ssrLoadModule("/api/airdrop.js");
        const r = await airdrop(JSON.parse(raw || "{}").address, req.socket.remoteAddress);
        res.statusCode = r.status;
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify(r.body));
      } catch (e) {
        res.statusCode = 500;
        res.end(JSON.stringify({ error: e.message }));
      }
    });
  };
  return {
    name: "tripwire-local-api",
    configureServer: (server) => install(server, false),
    configurePreviewServer: (server) => install(server, true),
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApi()],
  define: { "process.env": {} },
  build: { chunkSizeWarningLimit: 2000 },
});
