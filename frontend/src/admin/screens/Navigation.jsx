import { useState } from "react";
import { IoAdd, IoTrashOutline } from "react-icons/io5";
import { api } from "../api";
import { move, useAction, useAdmin, useLoad } from "../context";
import { FormDialog } from "../form";
import { Badge, Button, Empty, IconButton, Loading, MoveButtons, PageTitle, Panel } from "../ui";

const MENUS = { header: "Menu at the top", footer: "Footer, menu column", features: "Footer, features column" };

export default function Navigation() {
	const { schema, confirm } = useAdmin();
	const { data, error, reload } = useLoad("/navigation");
	const [busy, run] = useAction();
	const [dialog, setDialog] = useState(null); // { menu, item }
	if (!data) return <Loading error={error} retry={reload} />;

	const change = (work, success) => run(async () => {
		try { await work(); } finally { await reload(); }
	}, success);
	const remove = async (item) => {
		const yes = await confirm({ title: `Delete "${item.label.en}"?`, body: "The link is removed from this menu. The page it opens is not deleted.", action: "Delete link", danger: true });
		if (yes) change(() => api.del(`/navigation-items/${item.id}`), "Link deleted");
	};

	return (
		<>
			<PageTitle title="Navigation" intro="The links in the menus. Changes here are on the website as soon as you save them." />
			<div className="space-y-8">
				{Object.entries(MENUS).map(([menu, title]) => (
					<Panel key={menu} title={title}>
						{data[menu].length === 0 && <Empty>No links in this menu.</Empty>}
						<ul className="divide-y divide-line">
							{data[menu].map((item, index) => (
								<li key={item.id} className="flex flex-wrap items-center gap-x-4 px-4 py-1.5 sm:px-5">
									<button type="button" onClick={() => setDialog({ menu, item })} className="group min-w-[55%] flex-1 py-1.5 text-left sm:min-w-0">
										<span className="flex flex-wrap items-center gap-2 text-[15px] font-medium group-hover:text-leaf-dark group-hover:underline">{item.label.en} {!item.visible && <Badge>Hidden</Badge>}</span>
										<span className="block break-all text-sm text-muted">{item.url}</span>
									</button>
									<span className="ml-auto inline-flex">
										<MoveButtons
											name={item.label.en}
											index={index}
											count={data[menu].length}
											disabled={busy}
											onMove={(from, to) => change(() => api.put(`/navigation/${menu}/order`, { ids: move(data[menu], from, to).map((x) => x.id) }), "Order saved")}
										/>
										<IconButton danger label={`Delete ${item.label.en}`} disabled={busy} onClick={() => remove(item)}><IoTrashOutline /></IconButton>
									</span>
								</li>
							))}
						</ul>
						<div className="border-t border-line px-2 py-1.5 sm:px-4">
							<Button kind="quiet" onClick={() => setDialog({ menu })}><IoAdd aria-hidden /> Add link</Button>
						</div>
					</Panel>
				))}
			</div>
			{dialog && (
				<FormDialog
					title={dialog.item ? "Edit link" : `Add a link: ${MENUS[dialog.menu]}`}
					fields={schema.navFields}
					value={dialog.item}
					success="Link saved"
					onClose={() => setDialog(null)}
					onSave={async (form) => {
						await (form.id ? api.put(`/navigation-items/${form.id}`, form) : api.post(`/navigation/${dialog.menu}`, form));
						await reload();
					}}
				/>
			)}
		</>
	);
}
