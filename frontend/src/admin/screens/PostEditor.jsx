import { useId, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { formatDate, openPreview, useAdmin, useLoad, useUnsaved } from "../context";
import { inputStyle, SaveBar, SchemaForm, useForm } from "../form";
import { Badge, Button, Loading, PageTitle, Panel } from "../ui";
import { postStatus } from "./Posts";

// The date field works with local time, the server with UTC.
const toInput = (value) => {
	if (!value) return "";
	const d = new Date(value);
	return new Date(d - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
const fromInput = (value) => (value ? new Date(value).toISOString() : "");

const blank = { kind: "announcement", title: { en: "", si: "" }, body: { en: "", si: "" }, image: "", showText: true, publishAt: "" };

function Editor({ initial, reload }) {
	const { schema, can, confirm } = useAdmin();
	const navigate = useNavigate();
	const dateId = useId();
	const { id } = initial;
	const [post, setPost] = useState(initial);
	const live = post.status === "published";
	const { form, setForm, errors, dirty, busy, reset, submit, cancel } = useForm(
		Object.fromEntries(Object.keys(blank).map((k) => [k, k === "publishAt" ? toInput(live && initial.publishAt) : initial[k] ?? blank[k]]))
	);
	useUnsaved(dirty);
	const publisher = can("publish");
	const status = postStatus(post);
	const locked = live && !publisher;

	// Returns the post's id, also for a new one.
	const save = async () => {
		const body = { ...form, publishAt: fromInput(form.publishAt) };
		const saved = id ? await api.put(`/posts/${id}`, body).then(() => id) : (await api.post("/posts", body)).id;
		reset(form);
		return saved;
	};
	// A new post gets its own address, and an existing one is loaded again.
	const show = async (savedId) => {
		if (!id) navigate(`/admin/posts/${savedId}`, { replace: true, state: { saved: true } });
		else await reload().then((next) => next && setPost(next));
		return savedId;
	};
	const saveOnly = async () => show(await save());

	const publish = () => {
		const later = form.publishAt && new Date(form.publishAt) > new Date();
		return submit("publish", async () => {
			const savedId = await save();
			try {
				await api.post(`/posts/${savedId}/publish`, { publishAt: fromInput(form.publishAt) });
			} finally {
				await show(savedId);
			}
		}, later ? `Scheduled for ${formatDate(form.publishAt)}` : "Published. The post is on the website.");
	};
	const unpublish = async () => {
		const yes = await confirm({ title: "Take this post off the website?", body: "It is kept as a draft, so you can publish it again.", action: "Unpublish" });
		if (yes) submit("unpublish", async () => { await api.post(`/posts/${id}/unpublish`); await show(id); }, "The post is off the website");
	};
	const remove = async () => {
		const yes = await confirm({ title: "Delete this post?", body: `"${post.title.en}" is removed for good. This cannot be undone.`, action: "Delete post", danger: true });
		if (!yes) return;
		submit("delete", async () => {
			await api.del(`/posts/${id}`);
			navigate("/admin/posts", { state: { saved: true } });
		}, "Post deleted");
	};
	const preview = () => {
		let target = id;
		const place = form.kind === "highlight" ? "highlights" : "announcements";
		return openPreview(() => `/home?preview=1&post=${target}#${place}`, async () => {
			if (dirty || !id) target = await submit("preview", save, "Draft saved");
			if (target && !id) await show(target);
			return target;
		});
	};

	return (
		<>
			<PageTitle
				title={id ? post.title.en : "New post"}
				back={<Link to="/admin/posts" className="mb-1 inline-block py-1 text-sm font-medium text-leaf-dark hover:underline">Posts</Link>}
			>
				<Badge tone={status.tone}>{status.label}</Badge>
			</PageTitle>
			<Panel className="p-5">
				<SchemaForm fields={schema.postFields} value={form} onChange={setForm} errors={errors} />
				{publisher && (
					<div className="mt-6 max-w-sm" data-problem={errors.publishAt ? true : undefined}>
						<label htmlFor={dateId} className="mb-1.5 block text-sm font-medium">Publication date</label>
						<input
							id={dateId}
							type="datetime-local"
							value={form.publishAt}
							onChange={(e) => setForm({ ...form, publishAt: e.target.value })}
							className={`${inputStyle} ${errors.publishAt ? "border-danger" : "border-field"}`}
						/>
						{errors.publishAt && <p className="mt-1 text-sm text-danger">{errors.publishAt}</p>}
						<p className="mt-1 text-[13px] text-muted">
							{live ? "The post appears on the website from this moment." : "Leave empty to publish right away. Choose a later time, then Publish, to schedule it."}
						</p>
					</div>
				)}
			</Panel>
			<SaveBar status={dirty ? "You have unsaved changes" : live ? `${status.label}, ${formatDate(post.publishAt)}` : "Not on the website"}>
				{id && !locked && <Button kind="quietDanger" disabled={Boolean(busy)} onClick={remove}>Delete</Button>}
				{dirty && <Button kind="quiet" disabled={Boolean(busy)} onClick={cancel}>Cancel</Button>}
				{live && publisher && <Button disabled={Boolean(busy)} busy={busy === "unpublish"} onClick={unpublish}>Unpublish</Button>}
				{!live && <Button disabled={Boolean(busy) || (!id && !dirty)} busy={busy === "preview"} onClick={preview}>Preview</Button>}
				{!locked && (
					<Button kind={live ? "primary" : "secondary"} disabled={!dirty || Boolean(busy)} busy={busy === "save"} onClick={() => submit("save", saveOnly, live ? "Saved. The website is updated." : "Draft saved")}>
						{live ? "Save changes" : "Save draft"}
					</Button>
				)}
				{!live && publisher && <Button kind="primary" disabled={Boolean(busy) || (!id && !dirty)} busy={busy === "publish"} onClick={publish}>Publish</Button>}
			</SaveBar>
		</>
	);
}

function Saved({ id }) {
	const { data, error, reload } = useLoad("/posts");
	if (!data) return <Loading error={error} retry={reload} />;
	const post = data.find((p) => p.id === id);
	if (!post) return <Loading error="This post no longer exists." />;
	return <Editor key={id} initial={post} reload={async () => (await reload())?.find((p) => p.id === id)} />;
}

export default function PostEditor() {
	const { id } = useParams();
	return id === "new" ? <Editor key="new" initial={blank} /> : <Saved id={id} />;
}
