import { useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useAdmin } from "../context";
import { FormDialog } from "../form";
import { Badge, PageTitle, Panel } from "../ui";

const Result = ({ path, seo }) => (
	<div className="mt-8 rounded-lg border border-line px-4 py-3">
		<p className="mb-2 text-[13px] text-muted">How it can look in search results</p>
		<p className="truncate text-[13px] text-muted">{window.location.host}{path}</p>
		<p className="truncate text-lg text-leaf-dark">{seo.title || "Page title"}</p>
		<p className="line-clamp-2 text-sm text-ink">{seo.description}</p>
	</div>
);

export default function Seo() {
	const { pages, schema, reloadPages } = useAdmin();
	// The open page is in the address, so other screens can link to it.
	const [params, setParams] = useSearchParams();
	const page = pages.find((p) => p.slug === params.get("page"));
	return (
		<>
			<PageTitle title="Search and sharing" intro="The title, description and picture that Google, Facebook and WhatsApp show for each page." />
			<Panel>
				<ul className="divide-y divide-line">
					{pages.map((p) => (
						<li key={p.id}>
							<button type="button" onClick={() => setParams({ page: p.slug })} className="group block w-full px-5 py-4 text-left">
								<span className="flex flex-wrap items-center gap-2 text-[15px] font-medium group-hover:text-leaf-dark group-hover:underline">{p.name} {p.seo.noindex && <Badge>Hidden from search</Badge>}</span>
								<span className="block text-sm text-ink">{p.seo.title}</span>
								<span className="line-clamp-2 max-w-[75ch] text-sm text-muted">{p.seo.description || "No description yet"}</span>
							</button>
						</li>
					))}
				</ul>
			</Panel>
			{page && (
				<FormDialog
					key={page.slug}
					title={`Search and sharing: ${page.name}`}
					fields={schema.seoFields}
					value={page.seo}
					success="Saved. The website is updated."
					onClose={() => setParams({})}
					onSave={async (form) => { await api.put(`/pages/${page.slug}/seo`, form); await reloadPages(); }}
				>
					{(form) => <Result path={page.path} seo={form} />}
				</FormDialog>
			)}
		</>
	);
}
