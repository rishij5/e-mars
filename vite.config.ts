import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const REPO = "neon-arcade"; // GitHub repo name; "/" for a user/custom-domain site

export default defineConfig({
  plugins: [react()],
  base: process.env.NODE_ENV === "production" ? `/${REPO}/` : "/",
});
