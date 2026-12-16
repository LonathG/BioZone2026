import { useNavigate } from "react-router-dom";

// Sections are anchors: "#locations" is the section whose key is "locations".
export function scrollToSection(key) {
	const section = document.getElementById(key);
	if (!section) return false;
	window.scrollTo({ top: section.offsetTop, behavior: "smooth" });
	return true;
}

// Follows any link set in the dashboard: a section, a page or another website.
export function useFollow() {
	const navigate = useNavigate();
	return (url, newTab = false) => {
		if (!url) return;
		if (newTab) window.open(url, "_blank", "noopener");
		else if (url.startsWith("#")) {
			if (!scrollToSection(url.slice(1))) navigate(`/home${url}`);
		} else if (url.startsWith("/")) navigate(url);
		else window.location.assign(url);
	};
}

export function SiteLink({ url, newTab = false, onFollow, children, ...props }) {
	const follow = useFollow();
	return (
		<a
			href={url.startsWith("#") ? `/home${url}` : url}
			target={newTab ? "_blank" : undefined}
			rel={newTab ? "noopener noreferrer" : undefined}
			onClick={(e) => {
				onFollow?.();
				if (newTab || e.ctrlKey || e.metaKey || e.shiftKey) return;
				e.preventDefault();
				follow(url);
			}}
			{...props}
		>
			{children}
		</a>
	);
}
