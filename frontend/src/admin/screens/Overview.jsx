import { Link } from "react-router-dom";
import { describe } from "../activityText";
import { formatDate, useAdmin, useLoad } from "../context";
import { Empty, Loading, PageTitle, Panel } from "../ui";

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export default function Overview() {
	const { user, pages, can, isSuper } = useAdmin();
	const { data, error, reload } = useLoad("/overview");
	if (!data) return <Loading error={error} retry={reload} />;

	const { counts, drafts, recent, activity } = data;
	const pageName = (slug) => pages.find((p) => p.slug === slug)?.name || slug;
	const shortcuts = [
		["timetable", "/admin/timetable", "Change class times"],
		["posts", "/admin/posts/new", "Write an announcement"],
		["content", "/admin/pages", "Edit website text"],
		["media", "/admin/media", "Upload photos"],
	].filter(([needs]) => can(needs));
	const canOpen = (type) => can(type === "post" ? "posts" : "content");

	return (
		<>
			<PageTitle
				title={`Welcome, ${user.name.split(" ")[0]}`}
				intro={`The website has ${plural(counts.pages, "page")}, ${plural(counts.classes, "class", "classes")} at ${plural(counts.locations, "institute")}, ${plural(counts.published, "published post")} and ${plural(counts.files, "file")} in the media library.`}
			/>

			<ul className="mb-10 flex flex-wrap gap-2">
				{shortcuts.map(([key, to, label]) => (
					<li key={key}>
						<Link to={to} className="inline-flex min-h-[42px] items-center rounded-lg border border-field bg-panel px-4 text-sm font-medium hover:border-leaf hover:text-leaf-dark">{label}</Link>
					</li>
				))}
			</ul>

			{drafts.length > 0 && (
				<section className="mb-10 rounded-xl bg-warn-soft px-5 py-4 text-warn">
					<h2 className="font-reddit text-lg">Changes not on the website yet</h2>
					<ul className="mt-2 space-y-1 text-[15px]">
						{drafts.map((d) => (
							<li key={d.id}>
								{can("content") ? <Link to={`/admin/sections/${d.id}`} className="underline">{d.name}</Link> : d.name}
								{" "}on {pageName(d.page)}
							</li>
						))}
					</ul>
				</section>
			)}

			<div className="grid gap-6 lg:grid-cols-2">
				<Panel title="Recently updated">
					{recent.length === 0 ? (
						<Empty>Sections and posts you edit will be listed here.</Empty>
					) : (
						<ul className="divide-y divide-line">
							{recent.map((r) => (
								<li key={r.id} className="px-5 py-3">
									{canOpen(r.type) ? (
										<Link to={r.type === "post" ? `/admin/posts/${r.id}` : `/admin/sections/${r.id}`} className="text-[15px] font-medium hover:text-leaf-dark hover:underline">{r.name}</Link>
									) : (
										<span className="text-[15px] font-medium">{r.name}</span>
									)}
									<p className="text-[13px] text-muted">{r.type === "post" ? "Post" : pageName(r.page)}, {formatDate(r.at)} by {r.by}</p>
								</li>
							))}
						</ul>
					)}
				</Panel>
				<Panel
					title={isSuper ? "Recent activity" : "Your recent activity"}
					aside={isSuper && <Link to="/admin/activity" className="text-sm font-medium text-leaf-dark hover:underline">See all</Link>}
				>
					<ul className="divide-y divide-line">
						{activity.map((a) => (
							<li key={a._id} className="px-5 py-3">
								<p className="break-words text-[15px]"><span className="font-medium">{isSuper ? a.actorName : "You"}</span> {describe(a)}</p>
								<p className="text-[13px] text-muted">{formatDate(a.at)}</p>
							</li>
						))}
					</ul>
					{activity.length === 0 && <Empty>Nothing has been changed yet.</Empty>}
				</Panel>
			</div>
		</>
	);
}
