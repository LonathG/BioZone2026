// Errors carry the server's message, the status and the problem of each field.
export class ApiError extends Error {
	constructor(status, body) {
		super(body?.message || "The server could not be reached. Please try again.");
		this.status = status;
		this.fields = body?.fields || {};
	}
}

export async function request(method, url, body) {
	const isForm = body instanceof FormData;
	let res;
	try {
		res = await fetch(url, {
			method,
			headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
			body: isForm ? body : body && JSON.stringify(body),
		});
	} catch {
		throw new ApiError(0);
	}
	const data = await res.json().catch(() => null);
	if (!res.ok) throw new ApiError(res.status, data);
	return data;
}

export const post = (url, body) => request("POST", url, body);
