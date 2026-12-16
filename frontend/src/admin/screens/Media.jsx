import { useState } from "react";
import toast from "react-hot-toast";
import { api, upload } from "../api";
import { formatDate, useAdmin } from "../context";
import { inputStyle } from "../form";
import { UploadButton, useUpload } from "../MediaPicker";
import { Badge, Button, Dialog, Empty, Notice, PageTitle } from "../ui";

const size = (bytes) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

function Details({ file, onClose }) {
	const { confirm, reloadMedia } = useAdmin();
	const [alt, setAlt] = useState(file.alt || "");
	const [busy, setBusy] = useState("");
	const [problem, setProblem] = useState("");
	const changed = alt !== (file.alt || "");

	const run = async (name, work, success, close) => {
		setBusy(name);
		setProblem("");
		try {
			await work();
			await reloadMedia();
			toast.success(success);
			if (close) onClose();
		} catch (err) {
			setProblem(err.message);
		}
		setBusy("");
	};
	const remove = async () => {
		const yes = await confirm({ title: "Delete this file?", body: `"${file.originalName}" is removed for good. This cannot be undone.`, action: "Delete file", danger: true });
		if (yes) run("delete", () => api.del(`/media/${file.id}`), "File deleted", true);
	};
	const replace = async ([next]) => {
		const yes = !file.usedIn.length || (await confirm({
			title: "Replace this file everywhere?",
			body: `Every place that uses it shows "${next.name}" right away: ${file.usedIn.join(", ")}. The old file is not kept.`,
			action: "Replace file",
		}));
		if (yes) run("replace", () => upload(`/media/${file.id}/replace`, next), "File replaced");
	};
	const close = async () => {
		if (!changed || (await confirm({ title: "Discard your changes?", body: "The description has not been saved.", action: "Discard", cancel: "Keep editing", danger: true }))) onClose();
	};

	return (
		<Dialog
			wide
			title={file.originalName}
			onClose={close}
			footer={
				<>
					<Button kind="quietDanger" className="mr-auto" disabled={Boolean(busy) || file.usedIn.length > 0} busy={busy === "delete"} onClick={remove}>Delete</Button>
					<UploadButton kind={file.kind} multiple={false} label="Replace" busy={busy === "replace" && "Replacing"} onFiles={replace} />
					<Button kind="primary" disabled={!changed || Boolean(busy)} busy={busy === "save"} onClick={() => run("save", () => api.put(`/media/${file.id}`, { alt }), "Description saved", true)}>Save</Button>
				</>
			}
		>
			{problem && <Notice tone="bad" className="mb-4">{problem}</Notice>}
			<div className="grid gap-6 md:grid-cols-[3fr_2fr]">
				{file.kind === "video" ? (
					<video src={file.url} controls className="max-h-[55vh] w-full rounded-lg bg-ink" />
				) : (
					<img src={file.url} alt={file.alt} className="max-h-[55vh] w-full rounded-lg bg-line/50 object-contain" />
				)}
				<div className="min-w-0 space-y-5 text-[15px]">
					<label className="block">
						<span className="mb-1.5 block text-sm font-medium">Description</span>
						<textarea rows={3} maxLength={300} value={alt} onChange={(e) => setAlt(e.target.value)} className={`${inputStyle} border-field`} />
						<span className="mt-1 block text-[13px] text-muted">Read aloud to visitors who cannot see the picture, and used by search engines.</span>
					</label>
					<div>
						<p className="text-sm font-medium">Used in</p>
						{file.usedIn.length ? (
							<>
								<ul className="mt-1 list-inside list-disc text-muted">{file.usedIn.map((u) => <li key={u}>{u}</li>)}</ul>
								<p className="mt-1 text-[13px] text-muted">A file in use can be replaced, but not deleted.</p>
							</>
						) : (
							<p className="text-muted">Not used on the website</p>
						)}
					</div>
					<p className="text-[13px] text-muted">{size(file.size)}, uploaded {formatDate(file.createdAt)}{file.uploadedByName ? ` by ${file.uploadedByName}` : ""}</p>
				</div>
			</div>
		</Dialog>
	);
}

const VIEWS = {
	all: ["All files", () => true],
	image: ["Images", (m) => m.kind === "image"],
	video: ["Videos", (m) => m.kind === "video"],
	unused: ["Not used", (m) => !m.usedIn.length],
};

export default function Media() {
	const { media, reloadMedia } = useAdmin();
	const [view, setView] = useState("all");
	const [search, setSearch] = useState("");
	const [openId, setOpenId] = useState(null);
	const { progress, problems, send } = useUpload(async (done) => {
		await reloadMedia();
		toast.success(done.length === 1 ? "File uploaded" : `${done.length} files uploaded`);
	});
	const term = search.trim().toLowerCase();
	const files = media.filter((m) => VIEWS[view][1](m) && `${m.originalName} ${m.alt || ""}`.toLowerCase().includes(term));
	const open = media.find((m) => m.id === openId);

	return (
		<>
			<PageTitle title="Media library" intro="Photos up to 15 MB (JPG, PNG, WebP, GIF, AVIF) and videos up to 100 MB (MP4, WebM).">
				<UploadButton primary busy={progress} onFiles={send} />
			</PageTitle>
			{problems.map((p) => <Notice key={p} tone="bad" className="mb-3">{p}</Notice>)}
			<div className="mb-5 flex flex-wrap gap-3">
				<select aria-label="Show" value={view} onChange={(e) => setView(e.target.value)} className="min-h-[42px] rounded-lg border border-field bg-panel px-3 text-[15px]">
					{Object.entries(VIEWS).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
				</select>
				<input type="search" aria-label="Search by name" placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} className="min-h-[42px] min-w-0 flex-1 rounded-lg border border-field bg-panel px-3 text-[15px] sm:max-w-xs" />
			</div>
			{files.length === 0 && <Empty>No files match. Use Upload to add photos or videos.</Empty>}
			<ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
				{files.map((m) => (
					<li key={m.id}>
						<button type="button" onClick={() => setOpenId(m.id)} className="group block w-full text-left">
							{m.kind === "video" ? (
								<video src={m.url} muted preload="metadata" className="h-32 w-full rounded-lg bg-ink object-cover" />
							) : (
								<img src={m.url} alt="" loading="lazy" className="h-32 w-full rounded-lg bg-line/60 object-contain" />
							)}
							<span className="mt-1.5 block truncate text-sm group-hover:text-leaf-dark group-hover:underline">{m.originalName}</span>
							<span className="flex items-center gap-2 text-[13px] text-muted">{size(m.size)} {!m.usedIn.length && <Badge>Not used</Badge>}</span>
						</button>
					</li>
				))}
			</ul>
			{open && <Details key={open.id} file={open} onClose={() => setOpenId(null)} />}
		</>
	);
}
