import { request } from "../api";

// Called when the server says the session has ended.
let onSignedOut = () => {};
export const setSignedOutHandler = (fn) => { onSignedOut = fn; };

// The public website is built ahead of time. After any change it is asked to
// rebuild its pages, so published edits show at once. A website without this
// endpoint answers 404, which is ignored, and pages also refresh every minute.
let refreshTimer;
function refreshWebsite() {
	clearTimeout(refreshTimer);
	refreshTimer = setTimeout(() => {
		fetch("/revalidate", { method: "POST" }).catch(() => {});
	}, 500);
}

const call = (method) => async (url, body) => {
	try {
		const result = await request(method, `/api/admin${url}`, body);
		if (method !== "GET") refreshWebsite();
		return result;
	} catch (err) {
		if (err.status === 401) onSignedOut();
		throw err;
	}
};

export const api = { get: call("GET"), post: call("POST"), put: call("PUT"), del: call("DELETE") };

export function upload(url, file) {
	const body = new FormData();
	body.append("file", file);
	return api.post(url, body);
}
