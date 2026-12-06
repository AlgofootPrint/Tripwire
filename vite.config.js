import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";

// Dev only: serve /api/airdrop locally (Vercel serves api/airdrop.js in production).
function devApi() {
  return {
    name: "tripwire-dev-api",
    configureServer(server) {
      const local = `${homedir()}/.tripwire-keys/sponsor.json`;
      if (!process.env.SPONSOR_KEYPAIR && existsSync(local)) process.env.SPONSOR_KEYPAIR = readFileSync(local, "utf8");
      server.middlewares.use("/api/airdrop", async (req, res) => {
        let raw = "";
        for await (const chunk of req) raw += chunk;
        const { airdrop } = await server.ssrLoadModule("/api/airdrop.js");
        try {
          const r = await airdrop(JSON.parse(raw || "{}").address, req.socket.remoteAddress);
          res.statusCode = r.status;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify(r.body));
        } catch (e) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: e.message }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
  define: { "process.env": {} },
  build: { chunkSizeWarningLimit: 2000 },
});
