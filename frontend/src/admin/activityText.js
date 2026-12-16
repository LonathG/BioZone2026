// Turns activity log entries into plain sentences.
const VERBS = {
	create: "added", update: "changed", delete: "deleted", publish: "published", unpublish: "unpublished", reorder: "reordered",
	show: "showed", hide: "hid", upload: "uploaded", replace: "replaced", restore: "restored an earlier version of",
	discard_draft: "discarded the draft of", download: "downloaded", login: "signed in", logout: "signed out",
	login_failed: "failed to sign in", password_change: "changed the password of", password_reset: "reset the password of",
	activate: "activated", deactivate: "deactivated",
};
const ENTITIES = {
	section: "section", page: "page", seo: "search settings of", location: "institute", class: "class", post: "post",
	media: "file", navigation: "menu item", settings: "settings", user: "account", session: "session", backup: "backup",
};
const ACTIONS = {
	discard_draft: "Discard draft", login: "Sign in", logout: "Sign out", login_failed: "Failed sign-in",
	password_change: "Password change", password_reset: "Password reset",
};
const ENTITY_NAMES = { seo: "Search settings", location: "Institute", media: "File", navigation: "Navigation", user: "Account", session: "Sign-in" };
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const actionName = (a) => ACTIONS[a] || capital(a.replace(/_/g, " "));
export const entityName = (e) => ENTITY_NAMES[e] || capital(e);

export function describe({ action, entity, label }) {
	const verb = VERBS[action] || action;
	if (entity === "session") return verb;
	if (entity === "settings") return `${verb} ${(label || "settings").toLowerCase()}`;
	if (action === "reorder") return `${verb} ${label}`;
	return `${verb} ${ENTITIES[entity] || entity} ${label || ""}`.trim();
}
