import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In development the API and uploaded files come from the backend server.
const backend = "http://127.0.0.1:3080";
const proxy = { "/api": backend, "/uploads": backend };

// https://vite.dev/config/
export default defineConfig({
	plugins: [react()],
	server: { proxy },
	preview: { proxy },
});
