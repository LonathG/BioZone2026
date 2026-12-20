import { getContent } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import HashScroll from "@/components/HashScroll";
import Navigation from "@/components/sections/Navigation";
import Landing from "@/components/sections/Landing";
import Video from "@/components/sections/Video";
import NewClass from "@/components/sections/NewClass";
import Map from "@/components/sections/Map";
import Gallery from "@/components/sections/Gallery";
import FAQ from "@/components/sections/FAQ";
import About from "@/components/sections/About";
import Advertisement from "@/components/sections/Advertisement";
import ContactUs from "@/components/sections/ContactUs";
import VortextComponent from "@/components/sections/VortextComponent";
import TextSection from "@/components/sections/TextSection";

export const revalidate = 60;

// Section types from the dashboard and the component that shows each one
const components = {
	hero: Landing,
	videos: Video,
	announcements: NewClass,
	locations: Map,
	galleryPreview: Gallery,
	faq: FAQ,
	about: About,
	highlights: Advertisement,
	contact: ContactUs,
	footer: VortextComponent,
	richText: TextSection,
};

export async function generateMetadata({ params }) {
	const { lang } = await params;
	const { pages, settings } = await getContent(lang);
	return pageMetadata(pages.home, settings, lang);
}

export default async function Home({ params }) {
	const { lang } = await params;
	const { pages } = await getContent(lang);

	return (
		<div className="flex flex-col max-w-[100vw] overflow-hidden">
			<HashScroll />
			<Navigation />
			<main>
				{pages.home.sections.map(({ key, type, content }) => {
					const Section = components[type];
					return Section ? (
						<div key={key} id={key}>
							<Section content={content} />
						</div>
					) : null;
				})}
			</main>
		</div>
	);
}
