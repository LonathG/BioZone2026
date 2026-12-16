import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useLocation, useNavigate } from "react-router-dom";
import { useCms } from "../cms";
import Picture from "./Elements/Picture";

const buttonStyle =
	"text-primary1 border-2 bg-white border-primary1  hover:scale-[1.02] rounded-[8px] h-[48px] w-60 hover:text-primaryHover2 transition-all duration-200 px-2";

const SplashScreen = () => {
	const { pages, settings, setLanguage } = useCms();
	const [chosen, setChosen] = useState(null);
	const navigate = useNavigate();
	const { pathname } = useLocation();
	const content = pages.splash?.sections.find((s) => s.type === "splash")?.content;

	useEffect(() => {
		if (!chosen) return undefined;
		const timer = setTimeout(() => {
			setLanguage(chosen);
			// Someone who opened another page directly stays on it.
			if (pathname === "/") navigate("/home");
		}, 3000);
		return () => clearTimeout(timer);
	}, [chosen, setLanguage, navigate, pathname]);

	return (
		<div className="flex items-center justify-center min-h-screen relative">
			<Picture image={content?.background} className="absolute left-0 bottom-0 -z-10 animate-orbit" />
			<div className="text-center relative z-10">
				{/* Logo with Animation */}
				<motion.img
					alt={settings.logo?.alt || `${settings.siteName} logo`}
					className="mx-auto mb-4"
					height="100"
					src={settings.logo?.url || "/BioZoneLogo.png"}
					width="100"
					initial={{ opacity: 0 }}
					animate={{ opacity: 1, scale: chosen ? 1.5 : 1 }}
					transition={{ duration: 1.5 }}
				/>
				{!chosen && (
					<>
						<h1 className="text-2xl font-bold text-green-600 mb-8">{settings.siteName}</h1>
						<p className="text-gray-600 mb-4">{content?.selectLanguage}</p>
						<div className="flex flex-col items-center justify-center gap-1 ">
							<button className={buttonStyle} onClick={() => setChosen("en")}>
								{content?.englishLabel || "English"}
							</button>
							<button className={`${buttonStyle} mt-3`} onClick={() => setChosen("si")}>
								{content?.sinhalaLabel || "සිංහල"}
							</button>
						</div>
					</>
				)}
			</div>
		</div>
	);
};

export default SplashScreen;
