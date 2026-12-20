import { notFound } from "next/navigation";
import { Poppins } from "next/font/google";
import localFont from "next/font/local";
import { CmsProvider } from "@/components/cms";
import { getContent } from "@/lib/content";
import { isLanguage, LANGUAGES } from "@/lib/localise";
import { structuredData } from "@/lib/seo";
import "../globals.css";

const poppins = Poppins({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], variable: "--font-poppins", display: "swap" });
const reddit = localFont({ src: "../fonts/RedditSans-SemiBold.ttf", variable: "--font-reddit", display: "swap" });

// Both languages are built ahead of time; any other first part is a 404.
export const dynamicParams = false;
export const revalidate = 60;
export const generateStaticParams = () => LANGUAGES.map((lang) => ({ lang }));

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#159D72" };

export default async function LanguageLayout({ children, params }) {
	const { lang } = await params;
	if (!isLanguage(lang)) notFound();
	const content = await getContent(lang);
	const jsonLd = JSON.stringify(structuredData(content, lang)).replace(/</g, "\\u003c");

	return (
		<html lang={lang} className={`${poppins.variable} ${reddit.variable}`}>
			<body className="app bg-primarybg text-primarytext">
				<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
				<CmsProvider content={content} language={lang}>
					{children}
				</CmsProvider>
			</body>
		</html>
	);
}
