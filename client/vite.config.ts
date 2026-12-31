import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "VITE_");
  return {
    server: { host: "0.0.0.0", port: 5173, proxy: { "/api": env.VITE_LIBRARY_API_TARGET || "http://localhost:5294" } }
  };
});
