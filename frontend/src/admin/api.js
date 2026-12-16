import { request } from "../api";

// Called when the server says the session has ended.
let onSignedOut = () => {};
export const setSignedOutHandler = (fn) => { onSignedOut = fn; };

const call = (method) => async (url, body) => {
	try {
		return await request(method, `/api/admin${url}`, body);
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
