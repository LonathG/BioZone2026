"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCms } from "@/components/cms";
import { sitePath } from "@/lib/localise";

// Sections are anchors: "#locations" is the section whose key is "locations".
export function scrollToSection(key) {
	const section = document.getElementById(key);
	if (!section) return false;
	window.scrollTo({ top: section.offsetTop, behavior: "smooth" });
	return true;
}

// Goes to a page set in the dashboard ("/home", "/gallery"), in the current language.
export function useNavigate() {
	const router = useRouter();
	const { language } = useCms();
	return (url) => router.push(sitePath(url, language));
}

// Follows any link set in the dashboard: a section, a page or another website.
export function useFollow() {
	const router = useRouter();
	const { language } = useCms();
	return (url, newTab = false) => {
		if (!url) return;
		if (newTab) window.open(url, "_blank", "noopener");
		else if (url.startsWith("#")) {
			if (!scrollToSection(url.slice(1))) router.push(sitePath(url, language));
		} else if (url.startsWith("/")) router.push(sitePath(url, language));
		else window.location.assign(url);
	};
}

export function SiteLink({ url, newTab = false, onFollow, children, ...props }) {
	const { language } = useCms();
	const href = sitePath(url, language);
	const external = !href.startsWith("/");

	if (newTab || external) {
		return (
			<a href={href} target={newTab ? "_blank" : undefined} rel={newTab ? "noopener noreferrer" : undefined} onClick={() => onFollow?.()} {...props}>
				{children}
			</a>
		);
	}
	return (
		<Link
			href={href}
			onClick={(e) => {
				onFollow?.();
				// On the same page, a section link scrolls instead of reloading.
				if (url.startsWith("#") && !e.ctrlKey && !e.metaKey && !e.shiftKey && scrollToSection(url.slice(1))) {
					e.preventDefault();
					window.history.replaceState(null, "", href);
				}
			}}
			{...props}
		>
			{children}
		</Link>
	);
}
