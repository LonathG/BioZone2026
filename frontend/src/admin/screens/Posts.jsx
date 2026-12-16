import { useState } from "react";
import { Link } from "react-router-dom";
import { IoAdd } from "react-icons/io5";
import { formatDate, useAdmin, useLoad } from "../context";
import { Thumb } from "../form";
import { Badge, Empty, Loading, PageTitle, Panel } from "../ui";

export const postStatus = (post) => {
	if (post.status !== "published") return { tone: "off", label: "Draft" };
	if (new Date(post.publishAt) > new Date()) return { tone: "wait", label: "Scheduled" };
	return { tone: "good", label: "Published" };
};

const VIEWS = [["", "All"], ["announcement", "Announcements"], ["highlight", "Highlights"]];

export default function Posts() {
	const { media } = useAdmin();
	const { data, error, reload } = useLoad("/posts");
	const [kind, setKind] = useState("");
	if (!data) return <Loading error={error} retry={reload} />;
	const posts = data.filter((p) => !kind || p.kind === kind);
	return (
		<>
			<PageTitle title="Posts" intro="Announcements and the slides of the highlights carousel. The newest comes first on the website.">
				<Link to="/admin/posts/new" className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-leaf px-4 text-sm font-medium text-panel hover:bg-leaf-dark">
					<IoAdd aria-hidden /> New post
				</Link>
			</PageTitle>
			<div role="group" aria-label="Show" className="mb-4 flex flex-wrap gap-1">
				{VIEWS.map(([value, label]) => (
					<button
						key={label}
						type="button"
						aria-pressed={kind === value}
						onClick={() => setKind(value)}
						className={`min-h-[42px] rounded-lg px-4 text-sm font-medium ${kind === value ? "bg-leaf-soft text-leaf-dark" : "text-muted hover:text-ink"}`}
					>
						{label}
					</button>
				))}
			</div>
			<Panel>
				{posts.length === 0 && <Empty>No posts here yet. Write one to show news on the homepage.</Empty>}
				<ul className="divide-y divide-line">
					{posts.map((p) => {
						const status = postStatus(p);
						return (
							<li key={p.id}>
								<Link to={`/admin/posts/${p.id}`} className="group flex items-center gap-4 px-4 py-3 sm:px-5">
									<Thumb file={media.find((m) => m.id === p.image)} className="h-14 w-20 shrink-0 rounded-lg object-cover" />
									<span className="min-w-0 flex-1">
										<span className="block truncate text-[15px] font-medium group-hover:text-leaf-dark group-hover:underline">{p.title.en}</span>
										<span className="text-[13px] text-muted">
											{p.kind === "highlight" ? "Highlights" : "Announcement"}, {p.status === "published" ? formatDate(p.publishAt) : `edited ${formatDate(p.updatedAt)}`}
										</span>
									</span>
									<Badge tone={status.tone}>{status.label}</Badge>
								</Link>
							</li>
						);
					})}
				</ul>
			</Panel>
		</>
	);
}
