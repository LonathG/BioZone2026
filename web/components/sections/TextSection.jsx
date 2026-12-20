"use client";

import { motion } from "framer-motion";
import Picture from "@/components/Picture";
import { useFollow } from "@/components/links";

// A general section the dashboard can add to the home page.
const TextSection = ({ content }) => {
	const follow = useFollow();
	const { eyebrow, title, body, image, layout, button, buttonUrl } = content;
	const beside = image && layout !== "below";

	return (
		<div className="container mx-auto px-6 lg:px-32 py-12 lg:py-16">
			<motion.div
				className={`flex flex-col items-center gap-8 ${beside ? "lg:gap-16" : ""} ${
					beside ? (layout === "left" ? "lg:flex-row-reverse" : "lg:flex-row") : ""
				}`}
				initial={{ opacity: 0, y: 50 }}
				whileInView={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5 }}
				viewport={{ once: true }}
			>
				<div className={`flex flex-col items-center text-center ${beside ? "lg:w-1/2 lg:items-start lg:text-left" : "max-w-3xl"}`}>
					{eyebrow && <p className="text-green-600 font-reddit uppercase text-sm font-semibold mb-3">{eyebrow}</p>}
					<h2 className="font-reddit text-[28px] xl:text-[40px] 2xl:text-[48px] leading-tight text-primarytext mb-2 font-medium">{title}</h2>
					{body && <p className="text-gray-500 whitespace-pre-line text-[14px] xl:text-[18px]">{body}</p>}
					{button && buttonUrl && (
						<button
							className="mt-6 text-primary1 border-2 bg-white border-primary1 hover:scale-[1.02] rounded-[8px] h-[48px] hover:text-primaryHover2 transition-all duration-200 px-4"
							onClick={() => follow(buttonUrl, /^https?:/.test(buttonUrl))}
						>
							{button}
						</button>
					)}
				</div>
				<Picture image={image} alt={title} className={`h-auto w-full rounded-3xl ${beside ? "lg:w-1/2" : "lg:w-3/5"}`} loading="lazy" />
			</motion.div>
		</div>
	);
};

export default TextSection;
