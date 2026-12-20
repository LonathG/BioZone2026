"use client";

import { IoArrowForward } from "react-icons/io5";
import { useCms } from "@/components/cms";
import { scrollToSection } from "@/components/links";

const PrimaryButton = ({ TextContent }) => {
	const { settings } = useCms();
	return (
		<div className="flex items-center justify-center">
			<button
				className="flex flex-row items-center justify-center text-primarytextwhite bg-gradient-to-r from-primary1 to-primary2  hover:scale-[1.02] rounded-[8px] h-[48px] w-auto hover:text-white transition-all duration-200 px-6"
				onClick={() => window.open(settings.portalUrl, "_blank")}
			>
				{TextContent}
				<IoArrowForward className="ml-2 w-6 h-6 mb-[0.5]" />
			</button>
		</div>
	);
};

const SecondaryButton = ({ TextContent, section }) => (
	<div className="flex items-center justify-center">
		<button
			className="text-primary1 border-2 bg-white border-primary1  hover:scale-[1.02] rounded-[8px] h-[48px] w-auto hover:text-primaryHover2 transition-all duration-200 px-2"
			onClick={() => scrollToSection(section)}
		>
			{TextContent}
		</button>
	</div>
);

const LanguageToggleButton = () => {
	const { language, setLanguage } = useCms();
	return (
		<div className={`flex items-center justify-center gap-1 ${language === "si" ? "font-reddit" : ""}`}>
			{[
				["en", "En", "English"],
				["si", "සිං", "සිංහල"],
			].map(([code, label, name]) => (
				<button
					key={code}
					lang={code}
					aria-label={name}
					aria-pressed={language === code}
					className={`text-primary1 text-[14px] border-2 border-primary1 hover:scale-[1.02] rounded-[5px] h-[30px] w-[30px]  transition-all duration-200 ${
						language === code ? "bg-gradient-to-r from-primary1 to-primary2 text-white" : " bg-white"
					}`}
					onClick={() => setLanguage(code)}
				>
					{label}
				</button>
			))}
		</div>
	);
};

export { PrimaryButton, SecondaryButton, LanguageToggleButton };
