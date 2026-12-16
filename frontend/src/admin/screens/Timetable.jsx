import { useState } from "react";
import { IoAdd, IoTrashOutline } from "react-icons/io5";
import { api } from "../api";
import { move, useAction, useAdmin, useLoad } from "../context";
import { FormDialog } from "../form";
import { Badge, Button, Empty, IconButton, Loading, MoveButtons, PageTitle, Panel } from "../ui";

const time = (value) => {
	const [h, m] = value.split(":").map(Number);
	return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
const day = (c) => (c.date ? new Date(`${c.date}T00:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : c.day);

export default function Timetable() {
	const { schema, confirm } = useAdmin();
	const { data, error, reload } = useLoad("/timetable");
	const [busy, run] = useAction();
	const [dialog, setDialog] = useState(null); // { location } or { classAt, entry }
	if (!data) return <Loading error={error} retry={reload} />;

	const change = (work, success) => run(async () => {
		try { await work(); } finally { await reload(); }
	}, success);
	const removeLocation = async (l) => {
		const n = l.classes.length;
		const yes = await confirm({
			title: `Delete "${l.name.en}"?`,
			body: `${n ? `Its ${n === 1 ? "class is" : `${n} classes are`} deleted as well. ` : ""}This cannot be undone. To take it off the website for a while, edit it and turn off "Show on the website".`,
			action: "Delete institute",
			danger: true,
		});
		if (yes) change(() => api.del(`/locations/${l.id}`), "Institute deleted");
	};
	const removeClass = async (c) => {
		const yes = await confirm({ title: "Delete this class?", body: `${c.category.en} ${c.year}, ${day(c)} at ${time(c.startTime)}. This cannot be undone.`, action: "Delete class", danger: true });
		if (yes) change(() => api.del(`/classes/${c.id}`), "Class deleted");
	};

	return (
		<>
			<PageTitle title="Timetable" intro="Changes here are on the website as soon as you save them.">
				<Button kind="primary" onClick={() => setDialog({ location: {} })}><IoAdd aria-hidden /> Add institute</Button>
			</PageTitle>
			{data.length === 0 && <Empty>Add an institute first, then its classes.</Empty>}
			<div className="space-y-8">
				{data.map((l, index) => (
					<Panel
						key={l.id}
						title={<span className="flex flex-wrap items-center gap-2">{l.name.en} {!l.visible && <Badge>Hidden</Badge>}</span>}
						aside={
							<span className="-ml-4 inline-flex items-center sm:ml-0">
								<Button kind="quiet" onClick={() => setDialog({ location: l })}>Edit institute</Button>
								<MoveButtons
									name={l.name.en}
									index={index}
									count={data.length}
									disabled={busy}
									onMove={(from, to) => change(() => api.put("/locations/order", { ids: move(data, from, to).map((x) => x.id) }), "Order saved")}
								/>
								<IconButton danger label={`Delete ${l.name.en}`} disabled={busy} onClick={() => removeLocation(l)}><IoTrashOutline /></IconButton>
							</span>
						}
					>
						{l.classes.length === 0 && <Empty>No classes yet.</Empty>}
						<ul className="divide-y divide-line">
							{l.classes.map((c, i) => {
								const name = `${c.category.en} ${c.year}`.trim();
								return (
									<li key={c.id} className="flex flex-wrap items-center gap-x-4 px-4 py-1.5 sm:px-5">
										<button type="button" onClick={() => setDialog({ classAt: l, entry: c })} className="group min-w-[55%] flex-1 py-1.5 text-left sm:min-w-0">
											<span className="flex flex-wrap items-center gap-2 text-[15px] font-medium group-hover:text-leaf-dark group-hover:underline">
												{name} {c.medium === "english" && <Badge>English medium</Badge>} {!c.visible && <Badge>Hidden</Badge>}
											</span>
											<span className="text-sm tabular-nums text-muted">{day(c) || "No fixed day"}, {time(c.startTime)} to {time(c.endTime)}</span>
										</button>
										<span className="ml-auto inline-flex">
											<MoveButtons
												name={name}
												index={i}
												count={l.classes.length}
												disabled={busy}
												onMove={(from, to) => change(() => api.put(`/locations/${l.id}/classes/order`, { ids: move(l.classes, from, to).map((x) => x.id) }), "Order saved")}
											/>
											<IconButton danger label={`Delete ${name}`} disabled={busy} onClick={() => removeClass(c)}><IoTrashOutline /></IconButton>
										</span>
									</li>
								);
							})}
						</ul>
						<div className="border-t border-line px-2 py-1.5 sm:px-4">
							<Button kind="quiet" onClick={() => setDialog({ classAt: l })}><IoAdd aria-hidden /> Add class</Button>
						</div>
					</Panel>
				))}
			</div>
			{dialog?.location && (
				<FormDialog
					title={dialog.location.id ? "Edit institute" : "Add institute"}
					fields={schema.locationFields}
					value={dialog.location}
					success="Institute saved"
					onClose={() => setDialog(null)}
					onSave={async (form) => {
						await (form.id ? api.put(`/locations/${form.id}`, form) : api.post("/locations", form));
						await reload();
					}}
				/>
			)}
			{dialog?.classAt && (
				<FormDialog
					title={`${dialog.entry ? "Edit class" : "Add class"} at ${dialog.classAt.name.en}`}
					fields={schema.classFields}
					value={dialog.entry}
					success="Class saved"
					onClose={() => setDialog(null)}
					onSave={async (form) => {
						await (form.id ? api.put(`/classes/${form.id}`, form) : api.post(`/locations/${dialog.classAt.id}/classes`, form));
						await reload();
					}}
				/>
			)}
		</>
	);
}
