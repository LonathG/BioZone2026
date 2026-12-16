import { motion } from "framer-motion";
import { useCms } from "../cms";
import Picture from "./Elements/Picture";

// Also shown before the content has arrived, so it has its own defaults.
const PreLoader = () => {
	const cms = useCms();
	const background = cms?.pages.splash?.sections.find((s) => s.type === "splash")?.content.background;
	return (
		<div className="flex items-center justify-center min-h-screen relative">
			<Picture image={background} className="absolute left-0 bottom-0 -z-10 animate-orbit" />
			<div className="text-center relative z-10">
				<motion.img
					alt=""
					className="mx-auto mb-4"
					height="100"
					src={cms?.settings.logo?.url || "/BioZoneLogo.png"}
					width="100"
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					transition={{ duration: 1 }}
				/>
				<h1 className="text-2xl font-bold text-green-600 mb-2">{cms?.settings.siteName || "BIOZONE"}</h1>
				<p className="text-gray-600 mb-6">{cms?.settings.loadingText || "Loading..."}</p>
			</div>
		</div>
	);
};

export default PreLoader;
