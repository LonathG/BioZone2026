import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { IoAdd, IoEyeOffOutline, IoEyeOutline, IoTrashOutline } from "react-icons/io5";
import { api } from "../api";
import { move, useAction, useAdmin } from "../context";
import { FormDialog } from "../form";
import { Badge, Button, IconButton, MoveButtons, PageTitle, Panel } from "../ui";

const nameField = (label, help) => [{ key: "name", label, type: "string", required: true, max: 60, help }];

export const SectionBadges = ({ section }) => (
	<>
		{!section.isPublished && <Badge tone="wait">Not published</Badge>}
		{section.isPublished && section.hasDraft && <Badge tone="wait">Unpublished changes</Badge>}
		{!section.visible && <Badge>Hidden</Badge>}
	</>
);

export default function Pages() {
	const { pages, schema, can, confirm, reloadPages } = useAdmin();
	const [busy, run] = useAction();
	const [dialog, setDialog] = useState(null); // { page, add }
	const navigate = useNavigate();
	const publisher = can("publish");

	// Reloads either way, so the list always shows what the server has.
	const change = (work, success) => run(async () => {
		try { await work(); } finally { await reloadPages(); }
	}, success);

	const remove = async (s) => {
		const yes = await confirm({ title: `Delete "${s.name}"?`, body: "The section and its text are removed from the website. This cannot be undone. To take it off the website for a while, hide it.", action: "Delete section", danger: true });
		if (yes) change(() => api.del(`/sections/${s.id}`), "Section deleted");
	};
	const toggle = async (s) => {
		if (s.visible && !(await confirm({ title: `Hide "${s.name}"?`, body: "Visitors will not see it until you show it again. Nothing is deleted.", action: "Hide section" }))) return;
		change(() => api.post(`/sections/${s.id}/visibility`, { visible: !s.visible }), s.visible ? "Section hidden" : "Section is on the website again");
	};

	return (
		<>
			<PageTitle title="Pages" intro="Choose a section to change its text, buttons and pictures. Changes appear on the website when you publish them." />
			<div className="space-y-8">
				{pages.map((page) => {
					const { sections } = page;
					const splash = page.slug === "splash";
					const hero = sections.findIndex((s) => s.type === "hero");
					const footer = sections.findIndex((s) => s.type === "footer");
					const reorder = (from, to) => change(() => api.put(`/pages/${page.slug}/order`, { ids: move(sections, from, to).map((s) => s.id) }), "Order saved");
					return (
						<Panel
							key={page.id}
							title={page.name}
							aside={
								<div className="-ml-4 flex flex-wrap items-center gap-1 sm:ml-0">
									<Button kind="quiet" onClick={() => setDialog({ page })}>Rename</Button>
									{can("seo") && <Link to={`/admin/seo?page=${page.slug}`} className="inline-flex min-h-[42px] items-center rounded-lg px-4 text-sm font-medium text-leaf-dark hover:bg-leaf-soft">Search title</Link>}
									<a href={`${page.path}?preview=1`} target="_blank" rel="noreferrer" className="inline-flex min-h-[42px] items-center rounded-lg px-4 text-sm font-medium text-leaf-dark hover:bg-leaf-soft">Preview</a>
								</div>
							}
						>
							<ol className="divide-y divide-line">
								{sections.map((s, index) => {
									const type = schema.sectionTypes[s.type];
									return (
										<li key={s.id} className="flex flex-wrap items-center gap-x-3 px-4 py-1.5 sm:px-5">
											<Link to={`/admin/sections/${s.id}`} className="flex min-h-[44px] min-w-[55%] flex-1 flex-wrap items-center gap-x-3 gap-y-1 text-[15px] font-medium hover:text-leaf-dark hover:underline sm:min-w-0">
												{s.name} <SectionBadges section={s} />
											</Link>
											{!splash && publisher && (
												<span className="ml-auto inline-flex">
													<MoveButtons
														name={s.name}
														index={index}
														count={sections.length}
														first={hero + 1}
														last={footer < 0 ? sections.length - 1 : footer - 1}
														disabled={busy}
														onMove={reorder}
													/>
													{!type.locked && (
														<IconButton label={`${s.visible ? "Hide" : "Show"} ${s.name}`} disabled={busy} onClick={() => toggle(s)}>
															{s.visible ? <IoEyeOutline /> : <IoEyeOffOutline />}
														</IconButton>
													)}
													{type.addable && <IconButton danger label={`Delete ${s.name}`} disabled={busy} onClick={() => remove(s)}><IoTrashOutline /></IconButton>}
												</span>
											)}
										</li>
									);
								})}
							</ol>
							{!splash && (
								<div className="border-t border-line px-2 py-1.5 sm:px-4">
									<Button kind="quiet" onClick={() => setDialog({ page, add: true })}><IoAdd aria-hidden /> Add section</Button>
								</div>
							)}
						</Panel>
					);
				})}
			</div>
			{dialog?.add && (
				<FormDialog
					title={`Add a section to ${dialog.page.name}`}
					fields={nameField("Section name", "The section holds a heading, text, a picture and a button. You can fill it in next, and it stays off the website until you publish it.")}
					action="Add section"
					onClose={() => setDialog(null)}
					onSave={async (form) => {
						const section = await api.post(`/pages/${dialog.page.slug}/sections`, { type: "richText", ...form });
						await reloadPages();
						navigate(`/admin/sections/${section.id}`);
					}}
				/>
			)}
			{dialog && !dialog.add && (
				<FormDialog
					title="Rename page"
					fields={nameField("Page name", "Only shown in this dashboard. The title visitors see is under Search and sharing.")}
					value={{ name: dialog.page.name }}
					success="Page renamed"
					onClose={() => setDialog(null)}
					onSave={async (form) => { await api.put(`/pages/${dialog.page.slug}`, form); await reloadPages(); }}
				/>
			)}
		</>
	);
}
