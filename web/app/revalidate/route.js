import { revalidatePath, revalidateTag } from "next/cache";
import { BACKEND_URL } from "@/lib/config";
import { CONTENT_TAG } from "@/lib/content";

// The dashboard calls this after every change, so published edits show at once.
// Only a signed-in dashboard user may: the sign-in cookie is checked with the backend.
export async function POST(request) {
	const res = await fetch(`${BACKEND_URL}/api/auth/me`, {
		headers: { cookie: request.headers.get("cookie") || "" },
		cache: "no-store",
	}).catch(() => null);
	if (!res?.ok) return Response.json({ message: "Sign in to the dashboard first." }, { status: 401 });

	revalidateTag(CONTENT_TAG, { expire: 0 });
	revalidatePath("/[lang]", "layout");
	return Response.json({ ok: true });
}
