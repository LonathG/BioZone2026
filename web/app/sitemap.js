import { getBundle } from "@/lib/content";
import { SITE_URL } from "@/lib/config";
import { LANGUAGES, sitePath } from "@/lib/localise";

export const revalidate = 3600;

export default async function sitemap() {
	const { pages } = await getBundle();
	return Object.values(pages)
		.filter((page) => page.path !== "/" && !page.seo?.noindex)
		.flatMap((page) =>
			LANGUAGES.map((lang) => ({
				url: SITE_URL + sitePath(page.path, lang),
				alternates: { languages: Object.fromEntries(LANGUAGES.map((l) => [l, SITE_URL + sitePath(page.path, l)])) },
			}))
		);
}
