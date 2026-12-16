import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { formatDate, openPreview, useAdmin, useLoad, useUnsaved } from "../context";
import { SaveBar, SchemaForm, useForm } from "../form";
import { Button, Loading, Notice, PageTitle, Panel } from "../ui";
import { SectionBadges } from "./Pages";

function Editor({ initial }) {
	const { schema, pages, can, confirm, reloadPages } = useAdmin();
	const [section, setSection] = useState(initial);
	const { form, setForm, errors, dirty, busy, reset, submit, cancel } = useForm(initial.draft);
	useUnsaved(dirty);
	const type = schema.sectionTypes[section.type];
	const page = pages.find((p) => p.slug === section.page);
	const url = `/sections/${section.id}`;

	const accept = (next) => {
		setSection(next);
		reset(next.draft);
		reloadPages().catch(() => {}); // Only the list of pages, which loads again anyway
		return next;
	};
	const save = async () => accept(await api.put(url, { rev: section.rev, content: form }));
	const act = async (name, body) => accept(await api.post(`${url}/${name}`, body));

	const publish = () => submit("publish", async () => {
		const { rev } = dirty ? await save() : section;
		await act("publish", { rev });
	}, "Published. The website is updated.");
	const preview = () => openPreview(
		`${page.path}?preview=1#${section.key}`,
		() => (dirty ? submit("preview", save, "Draft saved") : true)
	);
	const discard = async () => {
		const yes = await confirm({ title: "Discard the draft?", body: "The text and pictures go back to what is on the website now.", action: "Discard draft", danger: true });
		if (yes) submit("discard", () => act("discard"), "Draft discarded");
	};
	const restore = async (version) => {
		const yes = await confirm({
			title: "Bring back this version?",
			body: `The version replaced on ${formatDate(version.at)} becomes your draft${section.hasDraft || dirty ? ", and your current draft is lost" : ""}. The website changes only when you publish it.`,
			action: "Bring back",
		});
		if (yes) submit("restore", () => act("restore", { index: version.index, at: version.at }), "The earlier version is now your draft");
	};

	let status = section.isPublished ? `Published ${formatDate(section.publishedAt)}` : "Not on the website yet";
	if (section.hasDraft && section.isPublished) status = "Draft saved, not on the website yet";
	if (dirty) status = "You have unsaved changes";

	return (
		<>
			<PageTitle
				title={section.name}
				intro={type.note}
				back={<Link to="/admin/pages" className="mb-1 inline-block py-1 text-sm font-medium text-leaf-dark hover:underline">Pages / {page?.name}</Link>}
			>
				<SectionBadges section={section} />
			</PageTitle>
			<Panel className="p-5">
				<SchemaForm fields={type.fields} value={form} onChange={setForm} errors={errors} />
			</Panel>
			<SaveBar status={status}>
				{dirty && <Button kind="quiet" disabled={Boolean(busy)} onClick={cancel}>Cancel</Button>}
				{!dirty && section.hasDraft && section.isPublished && <Button kind="quiet" disabled={Boolean(busy)} busy={busy === "discard"} onClick={discard}>Discard draft</Button>}
				<Button disabled={Boolean(busy)} busy={busy === "preview"} onClick={preview}>Preview</Button>
				<Button disabled={!dirty || Boolean(busy)} busy={busy === "save"} onClick={() => submit("save", save, "Draft saved")}>Save draft</Button>
				{can("publish") && (
					<Button kind="primary" disabled={Boolean(busy) || (!dirty && !section.hasDraft)} busy={busy === "publish"} onClick={publish}>Publish</Button>
				)}
			</SaveBar>
			{!can("publish") && <Notice className="mt-4">Your account can save drafts. Another administrator has to publish them.</Notice>}
			{section.history.length > 0 && (
				<section className="mt-10">
					<h2 className="font-reddit text-lg">Earlier versions</h2>
					<ul className="mt-2 divide-y divide-line">
						{section.history.map((v) => (
							<li key={v.at} className="flex flex-wrap items-center justify-between gap-3 py-2 text-[15px]">
								<span>Published {formatDate(v.at)}{v.by ? ` by ${v.by}` : ""}</span>
								<Button kind="quiet" disabled={Boolean(busy)} onClick={() => restore(v)}>Bring back</Button>
							</li>
						))}
					</ul>
				</section>
			)}
		</>
	);
}

export default function SectionEditor() {
	const { id } = useParams();
	const { data, error, reload } = useLoad(`/sections/${id}`);
	return data ? <Editor key={id} initial={data} /> : <Loading error={error} retry={reload} />;
}
