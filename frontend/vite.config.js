import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import Sitemap from "vite-plugin-sitemap";

// https://vite.dev/config/
export default defineConfig({
	plugins: [
		react(),
		Sitemap({
			hostname: "https://biozone2026.com", // Replace with actual domain when ready
			dynamicRoutes: ["/home", "/gallery"],
			exclude: ["/admin", "/admin/dashboard"],
		}),
	],
	optimizeDeps: {
		include: ["swiper"],
	},
});
