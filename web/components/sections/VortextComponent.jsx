"use client";

import { Vortex } from "@/components/elements/Vortex";
import Footer from "./Footer";

const VortextComponent = ({ content }) => (
	<div className="relative w-full bg-[#FFFFFF]">
		<Vortex
			backgroundColor="#FFFFFF"
			particleCount={5000}
			rangeY={1000}
			className="flex flex-col items-center justify-center"
		>
			<Footer content={content} />
		</Vortex>
	</div>
);

export default VortextComponent;
