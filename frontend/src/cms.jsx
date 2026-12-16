import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import PreLoader from "./Components/PreLoader";

const CmsContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useCms = () => useContext(CmsContext);

const query = new URLSearchParams(window.location.search);
const preview = query.get("preview") === "1";
const isLanguage = (lang) => lang === "en" || lang === "si";

// Replaces every { en, si } pair with the text in the chosen language.
function localise(value, lang) {
	if (Array.isArray(value)) return value.map((v) => localise(v, lang));
	if (!value || typeof value !== "object") return value;
	if ("en" in value && "si" in value) return value[lang];
	return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localise(v, lang)]));
}

async function load() {
	if (preview) {
		const post = query.get("post");
		const res = await fetch(`/api/admin/preview${post ? `?post=${encodeURIComponent(post)}` : ""}`);
		if (!res.ok) throw new Error("Sign in to the dashboard to see the preview.");
		return res.json();
	}
	// The server places the current content inside the page.
	const embedded = document.getElementById("cms-content");
	if (embedded) return JSON.parse(embedded.textContent);
	try {
		const res = await fetch("/api/content");
		if (!res.ok) throw new Error(res.statusText);
		return await res.json();
	} catch {
		// Built-in copy, so visitors still see the website if the server is down.
		return (await import("./content/fallback.json")).default;
	}
}

function initialLanguage() {
	const requested = query.get("lang");
	if (isLanguage(requested)) {
		if (!preview) localStorage.setItem("language", requested);
		return requested;
	}
	const saved = localStorage.getItem("language");
	if (isLanguage(saved)) return saved;
	return preview ? "en" : null;
}

export function CmsProvider({ children }) {
	const [bundle, setBundle] = useState(null);
	const [error, setError] = useState("");
	// null until the visitor has chosen a language
	const [language, setLanguageState] = useState(initialLanguage);

	useEffect(() => {
		load().then(setBundle, (err) => setError(err.message));
	}, []);

	useEffect(() => {
		document.documentElement.lang = language || "en";
	}, [language]);

	const setLanguage = useCallback((lang) => {
		if (!preview) localStorage.setItem("language", lang);
		setLanguageState(lang);
	}, []);

	const value = useMemo(
		() => bundle && { ...localise(bundle, language || "en"), language, setLanguage, preview },
		[bundle, language, setLanguage]
	);

	if (error) return <p className="p-10 text-center text-gray-600">{error}</p>;
	if (!value) return <PreLoader />;
	return <CmsContext.Provider value={value}>{children}</CmsContext.Provider>;
}
