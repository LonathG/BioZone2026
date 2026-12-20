import "server-only";
import probe from "probe-image-size";
import fallback from "@/content/fallback.json";
import { localise } from "./localise";
import { BACKEND_URL, IMAGE_ORIGIN } from "./config";

// Pages are rebuilt in the background at most this often, and at once when the
// dashboard publishes a change (see app/revalidate/route.js).
export const REVALIDATE_SECONDS = 60;
export const CONTENT_TAG = "content";

const IMAGE = /\.(jpe?g|png|webp|avif|gif)$/i;
const sizes = new Map();

async function measure(url) {
	if (!sizes.has(url)) {
		sizes.set(
			url,
			probe(`${BACKEND_URL}${url}`, { timeout: 15000 })
				.then(({ width, height }) => ({ width, height }))
				.catch(() => null)
		);
	}
	return sizes.get(url);
}

// Gives every uploaded image its size and full address, so next/image can
// make small modern copies of it and keep its space while it loads.
async function addImageSizes(value) {
	if (Array.isArray(value)) return Promise.all(value.map(addImageSizes));
	if (!value || typeof value !== "object") return value;
	const entries = await Promise.all(Object.entries(value).map(async ([k, v]) => [k, await addImageSizes(v)]));
	const out = Object.fromEntries(entries);
	if (typeof out.url === "string" && out.url.startsWith("/uploads/") && IMAGE.test(out.url)) {
		const size = await measure(out.url);
		if (size) Object.assign(out, size, { src: `${IMAGE_ORIGIN}${out.url}` });
	}
	return out;
}

async function fetchBundle() {
	try {
		const res = await fetch(`${BACKEND_URL}/api/content`, {
			next: { revalidate: REVALIDATE_SECONDS, tags: [CONTENT_TAG] },
		});
		if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
		return await res.json();
	} catch (err) {
		// Built-in copy, so the website still builds and shows if the backend is down.
		console.error("Content could not be loaded, using the built-in copy:", err.message);
		return fallback;
	}
}

export async function getBundle() {
	return addImageSizes(await fetchBundle());
}

export async function getContent(lang) {
	return localise(await getBundle(), lang);
}
