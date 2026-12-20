"use client";

import { useState } from "react";
import { PhotoProvider, PhotoView } from "react-photo-view";
import "react-photo-view/dist/react-photo-view.css";
import { motion } from "framer-motion";
import { useNavigate } from "@/components/links";
import { useCms } from "@/components/cms";
import TextSection from "@/components/sections/TextSection";
import Picture from "@/components/Picture";

const tileStyle = "bg-gray-100 shadow ring-1 ring-inset ring-gray-200 overflow-hidden";
const SPAN = { 1: "col-span-1", 3: "col-span-3", 4: "col-span-4", 7: "col-span-7" };

// The computer layout repeats these rows. Each number is a tile's width out of
// seven columns, and "stack" is a tile three wide that holds two photos.
const ROWS = [[3, 1, 3], [4, "stack"], [3, 4], [3, 3, 1], ["stack", 4]];
const size = (row) => row.reduce((n, width) => n + (width === "stack" ? 2 : 1), 0);

function arrange(photos) {
	const tiles = [];
	let rest = photos;
	for (let i = 0; rest.length > 0; i += 1) {
		let row = ROWS[i % ROWS.length];
		// The last row is filled whatever number of photos is left.
		if (rest.length < size(row)) row = rest.length === 1 ? [7] : [4, 3];
		for (const width of row) {
			const count = width === "stack" ? 2 : 1;
			tiles.push({ span: width === "stack" ? 3 : width, photos: rest.slice(0, count) });
			rest = rest.slice(count);
		}
	}
	return tiles;
}

const Photo = ({ photo, className = "" }) => {
	if (!photo.image) return null;
	const { crop, offset } = photo;
	const moved = crop === "top" || crop === "bottom";
	return (
		<PhotoView src={photo.image.url}>
			<img
				src={photo.image.url}
				alt={photo.image.alt}
				loading="lazy"
				className={`object-cover w-full rounded-xl cursor-pointer ${moved ? "absolute h-auto" : "h-full"} ${className}`}
				style={moved ? { [crop]: -offset, minHeight: `calc(100% + ${offset}px)` } : undefined}
			/>
		</PhotoView>
	);
};

const Reveal = (props) => (
	<motion.div
		initial={{ opacity: 0, y: 50 }}
		whileInView={{ opacity: 1, y: 0 }}
		transition={{ duration: 0.5, delay: 0.3 }}
		viewport={{ once: true, amount: 0.1 }}
		{...props}
	/>
);

function PhotoGallery({ content }) {
	const [hoveredIndex, setHoveredIndex] = useState(null);
	const photos = content.photos.filter((p) => p.image);
	// Some photos appear twice on computers; phones show each one once.
	const unique = photos.filter((p, i) => photos.findIndex((q) => q.image.url === p.image.url) === i);

	const textCard = (
		<Reveal
			key="text"
			className="min-h-[35vh] flex flex-col items-center justify-center p-6 text-white shadow ring-1 ring-inset rounded-xl bg-gradient-to-r from-primary1 to-primary2"
		>
			<p className="mb-5 text-[22px] font-semibold text-center">{content.inspiringMoments}</p>
			<p className="text-[16px] text-center font-thin">{content.description}</p>
		</Reveal>
	);

	return (
		<div className="relative overflow-hidden bg-white h-full lg:h-full">
			<div className="relative flex flex-col justify-center w-full h-full py-12 mx-auto gap-8 mt-5">
				<div className="py-2 flex flex-col  text-center justify-center items-center mt-5">
					<h3 className="text-green-600 font-reddit uppercase text-sm font-semibold mb-3">{content.gallery}</h3>
					<h1 className="font-reddit text-[28px] xl:text-[40px] 2xl:text-[48px] text-primarytext mb-2 font-medium w-auto lg:text-nowrap">
						{content.title}
					</h1>
					<p className="text-gray-500 mb-10 font-sans text-[14px] xl:text-[18px] 2xl:text-[18px]">{content.description}</p>
				</div>
				<div className="w-full pt-0 py-2 px-6 overflow-hidden mx-auto mt-0 text-gray-500  border-neutral-200 text-balance">
					{/* Desktop Gallery */}
					<PhotoProvider>
						<div className="hidden lg:grid gap-4 lg:grid-cols-7  grid-flow-row">
							{arrange(photos.filter((p) => !p.phoneOnly)).map((tile, index) => (
								<Reveal
									key={index}
									className={`relative lg:h-[35vh] rounded-xl ${tileStyle} ${SPAN[tile.span]} ${
										tile.photos.length === 2 ? "flex flex-col gap-4" : ""
									} ${hoveredIndex !== null && hoveredIndex !== index ? "blur-sm" : ""}`}
									onMouseEnter={() => setHoveredIndex(index)}
									onMouseLeave={() => setHoveredIndex(null)}
								>
									{tile.photos.length === 2
										? tile.photos.map((photo, i) => (
												<div key={i} className="relative h-1/2 rounded-xl overflow-hidden">
													<Photo photo={photo} />
												</div>
											))
										: <Photo photo={tile.photos[0]} />}
								</Reveal>
							))}
						</div>
					</PhotoProvider>

					{/* Mobile Gallery */}
					<PhotoProvider>
						<div className="flex lg:hidden gap-4 flex-col">
							{unique.flatMap((photo, index) => {
								const tile = (
									<Reveal key={index} className={`relative h-[35vh] rounded-[8px] ${tileStyle}`}>
										<Photo photo={{ image: photo.image }} />
									</Reveal>
								);
								return index === Math.min(4, unique.length - 1) ? [tile, textCard] : [tile];
							})}
						</div>
					</PhotoProvider>
				</div>
			</div>
		</div>
	);
}

export default function Gallery() {
	const { pages, settings } = useCms();
	const navigate = useNavigate();
	const { sections } = pages.gallery;
	const back = sections.find((s) => s.type === "galleryPage")?.content.back;

	return (
		<>
			<nav className="shadow-md w-screen overflow-hidden">
				<div className="navcard 2xl:px-56 xl:px-36 px-5 w-full h-16 lg:h-auto  bg-[#f9fefca9] backdrop-blur-[20px] py-3 pt-6 lg:flex items-center justify-between shadow-sm fixed top-0 left-0 z-50">
					<div className="flex flex-row justify-between z-50 -mt-3 w-full">
						<div className="flex items-center cursor-pointer w-auto">
							<Picture image={settings.logo} alt={settings.siteName} width={56} preload className="w-14 h-auto" />
						</div>
						<button
							className=" text-primary1 border-2 bg-white border-primary1  hover:scale-[1.02] rounded-[8px] h-[48px] w-auto hover:text-primaryHover2 transition-all duration-200 px-2"
							onClick={() => navigate("/home")}
						>
							{back}
						</button>
					</div>
				</div>
			</nav>
			{sections.map(({ key, type, content }) => {
				const Section = { galleryPage: PhotoGallery, richText: TextSection }[type];
				return Section ? (
					<div key={key} id={key}>
						<Section content={content} />
					</div>
				) : null;
			})}
		</>
	);
}
