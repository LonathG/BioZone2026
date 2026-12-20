import { getContent } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import GalleryPage from "@/components/GalleryPage";

export const revalidate = 60;

export async function generateMetadata({ params }) {
	const { lang } = await params;
	const { pages, settings } = await getContent(lang);
	return pageMetadata(pages.gallery, settings, lang);
}

export default function Gallery() {
	return <GalleryPage />;
}
