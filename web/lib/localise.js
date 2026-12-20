// Content from the backend keeps every text as an { en, si } pair.
export const LANGUAGES = ["en", "si"];
export const isLanguage = (lang) => LANGUAGES.includes(lang);

// Replaces every { en, si } pair with the text in the chosen language.
export function localise(value, lang) {
	if (Array.isArray(value)) return value.map((v) => localise(v, lang));
	if (!value || typeof value !== "object") return value;
	if ("en" in value && "si" in value) return value[lang];
	return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localise(v, lang)]));
}

// A page address from the dashboard ("/home", "/gallery", "#locations")
// turned into its address in one language ("/si", "/si/gallery", "/si#locations").
export function sitePath(url, lang) {
	if (!url) return `/${lang}`;
	if (url.startsWith("#")) return `/${lang}${url}`;
	if (!url.startsWith("/")) return url;
	const [path, hash = ""] = url.split("#");
	const rest = path === "/" || path === "/home" ? "" : path;
	return `/${lang}${rest}${hash ? `#${hash}` : ""}`;
}
