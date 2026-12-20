"use client";

import { motion } from "framer-motion";
import { useCms } from "@/components/cms";
import Picture from "@/components/Picture";

const NewClass = ({ content }) => {
	const { posts } = useCms();
	const announcements = posts.announcement.slice(0, content.limit);
	if (announcements.length === 0) return null;

	return (
		<div className="w-full h-fit flex flex-col items-center justify-center py-5 mt-5">
			<h3 className="text-green-600 font-reddit uppercase text-sm font-semibold mb-3">{content.eyebrow}</h3>
			<motion.div
				initial={{ opacity: 0, y: 50 }}
				whileInView={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.5, delay: 0.6 }}
				viewport={{ once: true, amount: 0.3 }}
			>
				<h2 className="w-fit text-center text-[25px] xl:text-[52px] mt-2 lg:mt-0 2xl:text-[64px] font-semibold leading-tight ease-linear mb-2">
					{content.title}
				</h2>
			</motion.div>
			{announcements.map((post) => (
				<article key={post.id} className="w-full flex flex-col items-center mb-8 last:mb-0">
					<Picture image={post.image} alt={post.title} sizes="(min-width: 1024px) 60vw, 100vw" className="h-auto w-full md:3/4 lg:w-3/5 rounded-3xl" />
					{post.showText && (
						<div className="w-full lg:w-3/5 px-6 lg:px-2 mt-4 text-center">
							<h2 className="font-reddit text-xl xl:text-2xl text-primarytext">{post.title}</h2>
							{post.body && <p className="text-gray-500 whitespace-pre-line mt-2 text-[14px] xl:text-[18px]">{post.body}</p>}
						</div>
					)}
				</article>
			))}
		</div>
	);
};

export default NewClass;
