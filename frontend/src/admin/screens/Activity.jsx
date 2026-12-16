import { useState } from "react";
import { actionName, describe, entityName } from "../activityText";
import { formatDate, useLoad } from "../context";
import { Button, Empty, Loading, PageTitle, Panel } from "../ui";

const NO_FILTER = { actor: "", action: "", entity: "", from: "", to: "" };
const control = "min-h-[42px] w-full rounded-lg border border-field bg-panel px-3 text-[15px]";

const query = (filter, page) => {
	const params = new URLSearchParams({ page });
	for (const key of ["actor", "action", "entity"]) if (filter[key]) params.set(key, filter[key]);
	if (filter.from) params.set("from", new Date(`${filter.from}T00:00:00`).toISOString());
	if (filter.to) {
		// Up to the end of the chosen day
		const end = new Date(`${filter.to}T00:00:00`);
		end.setDate(end.getDate() + 1);
		params.set("to", end.toISOString());
	}
	return `/audit?${params}`;
};

const Entry = ({ item }) => (
	<li className="px-5 py-3">
		<p className="break-words text-[15px]"><span className="font-medium">{item.actorName}</span> {describe(item)}</p>
		<p className="break-words text-[13px] text-muted">{formatDate(item.at)}, {item.actorEmail}{item.ip ? `, from ${item.ip}` : ""}</p>
		{(item.changes.length > 0 || item.entityId) && (
			<details className="mt-1 text-sm">
				<summary className="inline-block cursor-pointer py-1 font-medium text-leaf-dark">
					{item.changes.length ? `${item.changes.length} ${item.changes.length === 1 ? "change" : "changes"}` : "Details"}
				</summary>
				{item.entityId && <p className="mb-2 text-[13px] text-muted">Record {item.entityId}</p>}
				<dl className="space-y-3">
					{item.changes.map((c) => (
						<div key={c.field}>
							<dt className="font-medium">{c.field}</dt>
							<dd className="grid gap-x-6 break-words sm:grid-cols-2">
								<span><span className="text-muted">Before: </span>{c.before || "empty"}</span>
								<span><span className="text-muted">After: </span>{c.after || "empty"}</span>
							</dd>
						</div>
					))}
				</dl>
			</details>
		)}
	</li>
);

export default function Activity() {
	const [filter, setFilter] = useState(NO_FILTER);
	const [page, setPage] = useState(1);
	const { data, error, reload } = useLoad(query(filter, page));
	const { data: users } = useLoad("/users");
	// The choices stay in place while the next page loads.
	const [choices, setChoices] = useState(null);
	if (data && data.actions !== choices?.actions) setChoices(data);

	const set = (key) => (e) => { setFilter({ ...filter, [key]: e.target.value }); setPage(1); };
	const select = (key, label, options) => (
		<label className="text-[13px] text-muted">
			{label}
			<select value={filter[key]} onChange={set(key)} className={`${control} mt-1 text-ink`}>
				<option value="">All</option>
				{options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
			</select>
		</label>
	);
	const date = (key, label) => (
		<label className="text-[13px] text-muted">
			{label}
			<input type="date" value={filter[key]} onChange={set(key)} className={`${control} mt-1 text-ink`} />
		</label>
	);
	const filtered = Object.values(filter).some(Boolean);

	return (
		<>
			<PageTitle title="Activity log" intro="Every change, who made it and when. Entries cannot be edited or deleted here.">
				{filtered && <Button onClick={() => { setFilter(NO_FILTER); setPage(1); }}>Clear filters</Button>}
			</PageTitle>
			<div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
				{select("actor", "Person", (users || []).map((u) => [u.id, u.name]))}
				{select("action", "Action", (choices?.actions || []).map((a) => [a, actionName(a)]))}
				{select("entity", "Changed item", (choices?.entities || []).map((e) => [e, entityName(e)]))}
				{date("from", "From")}
				{date("to", "Until")}
			</div>
			{!data ? <Loading error={error} retry={reload} /> : (
				<>
					<Panel>
						{data.items.length === 0 && <Empty>No activity matches these filters.</Empty>}
						<ul className="divide-y divide-line">{data.items.map((item) => <Entry key={item._id} item={item} />)}</ul>
					</Panel>
					<div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
						<p>{data.total} {data.total === 1 ? "entry" : "entries"}, page {data.page} of {data.pages}</p>
						<div className="flex gap-2">
							<Button disabled={page <= 1} onClick={() => setPage(page - 1)}>Newer</Button>
							<Button disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Older</Button>
						</div>
					</div>
				</>
			)}
		</>
	);
}
