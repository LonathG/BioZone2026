import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useBlocker } from "react-router-dom";
import toast from "react-hot-toast";
import { api } from "./api";

// user, schema, media, pages, can(), confirm() and the functions that refresh them
export const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);

export function useLoad(url) {
	const [state, setState] = useState({ url, data: null, error: "" });
	const reload = useCallback(async () => {
		try {
			const data = await api.get(url);
			setState({ url, data, error: "" });
			return data;
		} catch (err) {
			setState((old) => ({ url, data: old.url === url ? old.data : null, error: err.message }));
			return null;
		}
	}, [url]);
	useEffect(() => { reload(); }, [reload]);
	const current = state.url === url ? state : { data: null, error: "" };
	return { data: current.data, error: current.error, reload };
}

// Runs one change at a time and tells the person how it went.
export function useAction() {
	const [busy, setBusy] = useState(false);
	const run = useCallback(async (work, success) => {
		setBusy(true);
		try {
			const result = await work();
			if (success) toast.success(success);
			return result ?? true;
		} catch (err) {
			toast.error(err.message, { duration: 7000 });
			return null;
		} finally {
			setBusy(false);
		}
	}, []);
	return [busy, run];
}

// Opens the preview in its own tab after the changes are saved. The tab opens
// first, because browsers block tabs that open later.
export async function openPreview(url, prepare) {
	const tab = window.open("", "biozone-preview");
	const ready = await prepare();
	if (!tab) toast.error("Your browser blocked the preview. Allow pop-ups for this website and try again.");
	else if (!ready) tab.close();
	else {
		const next = new URL(typeof url === "function" ? url() : url, window.location.origin).href;
		// Going through a blank page loads it again when only the # part differs.
		tab.location.replace("about:blank");
		setTimeout(() => { tab.location.replace(next); tab.focus(); }, 50);
	}
}

// Asks before leaving a page with unsaved changes. A page that has just saved
// moves on with { state: { saved: true } }.
export function useUnsaved(dirty) {
	const { confirm } = useAdmin();
	const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !nextLocation.state?.saved && currentLocation.pathname !== nextLocation.pathname);
	useEffect(() => {
		if (blocker.state !== "blocked") return;
		confirm({
			title: "Leave without saving?",
			body: "The changes you made on this page have not been saved.",
			action: "Leave without saving",
			cancel: "Keep editing",
			danger: true,
		}).then((yes) => (yes ? blocker.proceed() : blocker.reset()));
	}, [blocker, confirm]);
	useEffect(() => {
		if (!dirty) return undefined;
		const warn = (e) => e.preventDefault();
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [dirty]);
}

const dateTime = new Intl.DateTimeFormat("en-GB", {
	day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true,
});
export const formatDate = (value) => (value ? dateTime.format(new Date(value)) : "");

export const move = (list, from, to) => {
	const next = [...list];
	next.splice(to, 0, ...next.splice(from, 1));
	return next;
};

export const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
