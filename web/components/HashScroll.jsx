"use client";

import { useEffect } from "react";
import { scrollToSection } from "@/components/links";

// Opening "/en#locations" scrolls to that section, once more after the images
// above it have taken their space.
export default function HashScroll() {
	useEffect(() => {
		const key = window.location.hash.slice(1);
		if (!key) return undefined;
		scrollToSection(key);
		const timer = setTimeout(() => scrollToSection(key), 1200);
		return () => clearTimeout(timer);
	}, []);
	return null;
}
