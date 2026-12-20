import { SITE_URL } from "./config";
import { LANGUAGES, sitePath } from "./localise";

const absolute = (url) => (url?.startsWith("/") ? SITE_URL + url : url);

// Title, description, sharing tags and language links for one page,
// from the SEO fields in the dashboard.
export function pageMetadata(page, settings, lang) {
	const { seo = {} } = page;
	const title = seo.title || settings.siteName;
	const description = seo.description || undefined;
	const path = sitePath(page.path, lang);
	const image = seo.ogImage?.url ? absolute(seo.ogImage.url) : undefined;
	return {
		metadataBase: new URL(SITE_URL),
		title,
		description,
		keywords: seo.keywords || undefined,
		robots: seo.noindex ? { index: false } : undefined,
		icons: settings.favicon?.url ? { icon: settings.favicon.url } : undefined,
		alternates: {
			canonical: path,
			languages: {
				...Object.fromEntries(LANGUAGES.map((l) => [l === "si" ? "si-LK" : "en", sitePath(page.path, l)])),
				"x-default": sitePath(page.path, "en"),
			},
		},
		openGraph: {
			type: "website",
			url: path,
			title: seo.ogTitle || title,
			description: seo.ogDescription || description,
			locale: lang === "si" ? "si_LK" : "en_US",
			images: image ? [image] : undefined,
		},
		twitter: { card: image ? "summary_large_image" : "summary" },
	};
}

// Structured data, so search engines know BioZone is a school with classes
// at these places, taught by Dr. Charitha Munasinghe.
export function structuredData(content, lang) {
	const { settings, locations, pages } = content;
	const hero = pages.home?.sections.find((s) => s.type === "hero")?.content;
	const url = `${SITE_URL}/${lang}`;
	return {
		"@context": "https://schema.org",
		"@type": "EducationalOrganization",
		"@id": `${SITE_URL}/#organization`,
		name: settings.siteName,
		url,
		logo: absolute(settings.logo?.url),
		email: settings.email,
		telephone: settings.phones?.map((p) => p.number),
		sameAs: settings.socials?.map((s) => s.url).filter(Boolean),
		founder: hero?.title ? { "@type": "Person", name: hero.title, jobTitle: "Biology teacher", image: absolute(hero.portrait?.url) } : undefined,
		location: locations
			.filter((l) => l.address && !/online/i.test(l.name))
			.map((l) => ({ "@type": "Place", name: l.name, address: { "@type": "PostalAddress", streetAddress: l.address, addressCountry: "LK" } })),
	};
}
