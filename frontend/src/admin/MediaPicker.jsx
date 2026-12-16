import { useRef, useState } from "react";
import { IoCheckmark, IoCloudUploadOutline } from "react-icons/io5";
import { upload } from "./api";
import { useAdmin } from "./context";
import { Button, Dialog, Empty, Notice } from "./ui";

const ACCEPT = { image: "image/jpeg,image/png,image/webp,image/gif,image/avif", video: "video/mp4,video/webm" };

// Uploads one file after another and reports each problem by file name.
export function useUpload(onDone) {
	const [progress, setProgress] = useState("");
	const [problems, setProblems] = useState([]);
	const send = async (files) => {
		const done = [];
		const failed = [];
		for (const [i, file] of files.entries()) {
			setProgress(files.length > 1 ? `Uploading ${i + 1} of ${files.length}` : "Uploading");
			try {
				done.push(await upload("/media", file));
			} catch (err) {
				failed.push(`${file.name}: ${err.message}`);
			}
		}
		setProgress("");
		setProblems(failed);
		if (done.length) await onDone(done);
	};
	return { progress, problems, send };
}

export const UploadButton = ({ kind, busy, label = "Upload", multiple = true, primary = false, onFiles }) => {
	const input = useRef(null);
	return (
		<>
			<input
				ref={input}
				type="file"
				multiple={multiple}
				hidden
				accept={kind ? ACCEPT[kind] : Object.values(ACCEPT).join(",")}
				onChange={(e) => {
					const files = [...e.target.files];
					e.target.value = "";
					if (files.length) onFiles(files);
				}}
			/>
			<Button kind={primary ? "primary" : "secondary"} busy={Boolean(busy)} onClick={() => input.current.click()}>
				{!busy && <IoCloudUploadOutline aria-hidden className="text-lg" />} {busy || label}
			</Button>
		</>
	);
};

export function MediaPicker({ kind, multiple = 0, onChoose, onClose }) {
	const { media, reloadMedia, can } = useAdmin();
	const [chosen, setChosen] = useState([]);
	const [search, setSearch] = useState("");
	const { progress, problems, send } = useUpload(async (done) => {
		await reloadMedia();
		const ids = done.map((m) => m.id);
		setChosen((old) => (multiple ? [...old, ...ids].slice(0, multiple) : ids.slice(-1)));
	});
	const term = search.trim().toLowerCase();
	const files = media.filter((m) => m.kind === kind && (!term || `${m.originalName} ${m.alt}`.toLowerCase().includes(term)));

	const toggle = (id) => {
		if (!multiple) setChosen([id]);
		else setChosen((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id].slice(0, multiple)));
	};

	return (
		<Dialog
			wide
			title={multiple ? `Choose ${kind}s` : `Choose ${kind === "image" ? "an image" : "a video"}`}
			onClose={onClose}
			footer={
				<>
					<Button onClick={onClose}>Cancel</Button>
					<Button kind="primary" disabled={!chosen.length} onClick={() => onChoose(chosen)}>
						{chosen.length > 1 ? `Add ${chosen.length} ${kind}s` : `Use this ${kind}`}
					</Button>
				</>
			}
		>
			<div className="mb-4 flex flex-wrap gap-3">
				<input
					type="search"
					aria-label="Search by name"
					placeholder="Search by name"
					value={search}
					onChange={(e) => setSearch(e.target.value)}
					// Enter would save the form behind this window.
					onKeyDown={(e) => { if (e.key === "Enter") e.preventDefault(); }}
					className="min-h-[42px] min-w-0 flex-1 rounded-lg border border-field bg-panel px-3 text-[15px]"
				/>
				{can("media") && <UploadButton kind={kind} busy={progress} onFiles={send} />}
			</div>
			{problems.map((p) => <Notice key={p} tone="bad" className="mb-3">{p}</Notice>)}
			{files.length === 0 && <Empty>{term ? "No file matches this search." : "Nothing uploaded yet."}</Empty>}
			<ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
				{files.map((m) => {
					const index = chosen.indexOf(m.id);
					return (
						<li key={m.id}>
							<button
								type="button"
								aria-pressed={index >= 0}
								aria-label={m.alt || m.originalName}
								onClick={() => toggle(m.id)}
								className={`relative block w-full overflow-hidden rounded-lg border-2 bg-line/40 ${
									index >= 0 ? "border-leaf" : "border-transparent hover:border-field"
								}`}
							>
								{m.kind === "video" ? (
									<video src={m.url} muted preload="metadata" className="h-28 w-full object-cover" />
								) : (
									<img src={m.url} alt="" loading="lazy" className="h-28 w-full object-contain" />
								)}
								{index >= 0 && (
									<span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-leaf text-xs font-medium text-panel">
										{multiple ? index + 1 : <IoCheckmark />}
									</span>
								)}
								<span className="block truncate bg-panel px-2 py-1 text-left text-xs text-muted">{m.originalName}</span>
							</button>
						</li>
					);
				})}
			</ul>
		</Dialog>
	);
}
