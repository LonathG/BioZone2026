const backend = (process.env.BACKEND_URL || "http://127.0.0.1:3080").replace(/\/$/, "");
const imageOrigin = new URL(process.env.IMAGE_ORIGIN || process.env.SITE_URL || "https://charithamunasinghe.lk");

/** @type {import('next').NextConfig} */
const nextConfig = {
	poweredByHeader: false,
	turbopack: { root: import.meta.dirname },
	images: {
		remotePatterns: [{ protocol: imageOrigin.protocol.replace(":", ""), hostname: imageOrigin.hostname, pathname: "/uploads/**" }],
		formats: ["image/avif", "image/webp"],
		minimumCacheTTL: 31536000,
	},
	// On the server nginx sends these to the backend before they reach Next.js.
	// They matter when Next.js runs on its own, such as on a computer or in a preview.
	async rewrites() {
		return {
			fallback: [
				{ source: "/api/:path*", destination: `${backend}/api/:path*` },
				{ source: "/uploads/:path*", destination: `${backend}/uploads/:path*` },
			],
		};
	},
	async headers() {
		return [
			{
				source: "/:path*",
				headers: [
					{ key: "X-Frame-Options", value: "SAMEORIGIN" },
					{ key: "X-Content-Type-Options", value: "nosniff" },
					{ key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
				],
			},
		];
	},
};

export default nextConfig;
