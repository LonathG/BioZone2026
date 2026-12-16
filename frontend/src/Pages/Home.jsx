import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useCms } from "../cms";
import { scrollToSection } from "../links";
import Navigation from "../Components/Navigation";
import Landing from "../Components/Landing";
import Video from "../Components/Video";
import NewClass from "../Components/NewClass";
import Map from "../Components/Map";
import Gallery from "../Components/Gallery";
import FAQ from "../Components/FAQ";
import About from "../Components/About";
import Advertisement from "../Components/Advertisement";
import ContactUs from "../Components/ContactUs";
import VortextComponent from "../Components/VortextComponent";
import TextSection from "../Components/TextSection";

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

const Home = () => {
	const { pages } = useCms();
	const { hash } = useLocation();

	useEffect(() => {
		if (!hash) return undefined;
		scrollToSection(hash.slice(1));
		// Once more when the images above have taken their space
		const timer = setTimeout(() => scrollToSection(hash.slice(1)), 1200);
		return () => clearTimeout(timer);
	}, [hash]);

	return (
		<div className="flex flex-col max-w-[100vw] overflow-hidden">
			<Navigation />
			{pages.home.sections.map(({ key, type, content }) => {
				const Section = components[type];
				return Section ? (
					<div key={key} id={key}>
						<Section content={content} />
					</div>
				) : null;
			})}
		</div>
	);
};

export default Home;
