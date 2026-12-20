"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Toaster } from "react-hot-toast";
import { localise } from "@/lib/localise";

const CmsContext = createContext(null);

export const useCms = () => useContext(CmsContext);

// The visitor's choice, read by the proxy when someone opens "/" again.
const rememberLanguage = (lang) => {
	document.cookie = `language=${lang}; path=/; max-age=31536000; samesite=lax`;
};

// Holds the content of the page in one language. The server renders it into
// the page; the dashboard's Preview loads unpublished content in the browser.
export function CmsProvider({ content, language, children }) {
	const router = useRouter();
	const pathname = usePathname();
	const [preview, setPreview] = useState(null);
	const [previewError, setPreviewError] = useState("");

	useEffect(() => {
		const query = new URLSearchParams(window.location.search);
		if (query.get("preview") !== "1") return;
		const post = query.get("post");
		fetch(`/api/admin/preview${post ? `?post=${encodeURIComponent(post)}` : ""}`)
			.then((res) => {
				if (!res.ok) throw new Error("Sign in to the dashboard to see the preview.");
				return res.json();
			})
			.then((bundle) => setPreview(bundle), (err) => setPreviewError(err.message));
	}, []);

	useEffect(() => {
		rememberLanguage(language);
	}, [language]);

	const setLanguage = useCallback(
		(lang) => {
			if (lang === language) return;
			rememberLanguage(lang);
			const rest = pathname.replace(/^\/(en|si)(?=\/|$)/, "");
			router.push(`/${lang}${rest}${window.location.search}${window.location.hash}`, { scroll: false });
		},
		[language, pathname, router]
	);

	const value = useMemo(
		() => ({ ...(preview ? localise(preview, language) : content), language, setLanguage, preview: Boolean(preview) }),
		[content, preview, language, setLanguage]
	);

	return (
		<CmsContext.Provider value={value}>
			<Toaster position="top-center" containerStyle={{ top: 60 }} />
			{children}
			{(preview || previewError) && (
				<p className="fixed bottom-3 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-gray-900 px-4 py-2 text-sm text-white">
					{previewError || "Preview, includes changes that are not published"}
				</p>
			)}
		</CmsContext.Provider>
	);
}
