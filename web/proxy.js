import { NextResponse } from "next/server";

const LANGUAGES = ["en", "si"];

// Chooses a language for addresses without one: the visitor's earlier choice,
// then their browser's language, then English.
function chooseLanguage(request) {
	const saved = request.cookies.get("language")?.value;
	if (LANGUAGES.includes(saved)) return saved;
	const requested = request.nextUrl.searchParams.get("lang");
	if (LANGUAGES.includes(requested)) return requested;
	const accepted = request.headers.get("accept-language") || "";
	return /(^|,)\s*si\b/i.test(accepted) ? "si" : "en";
}

// "/", the old "/home" and "/gallery", and any other address without a
// language are sent to the same page in the chosen language.
export function proxy(request) {
	const { pathname } = request.nextUrl;
	const first = pathname.split("/")[1];
	if (LANGUAGES.includes(first)) return NextResponse.next();

	const url = request.nextUrl.clone();
	const lang = request.nextUrl.searchParams.get("lang");
	const chosen = LANGUAGES.includes(lang) ? lang : chooseLanguage(request);
	url.searchParams.delete("lang");
	const rest = pathname === "/" || pathname === "/home" ? "" : pathname;
	url.pathname = `/${chosen}${rest}`;
	return NextResponse.redirect(url, 307);
}

export const config = {
	// Not for Next.js files, the refresh endpoint, files with an extension,
	// or the addresses nginx gives to the backend.
	matcher: ["/((?!_next|revalidate|api|admin|uploads|assets|.*\\.[a-zA-Z0-9]+$).*)"],
};
