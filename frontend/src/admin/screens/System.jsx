import { api } from "../api";
import { formatDate, useAction, useAdmin, useLoad } from "../context";
import { Button, Empty, Loading, Notice, PageTitle, Panel } from "../ui";
import { SettingsForm } from "./Settings";

function Backups() {
	const { data, error, reload } = useLoad("/backups");
	const [busy, run] = useAction();
	const create = () => run(async () => { await api.post("/backups", {}); await reload(); }, "Backup created");
	return (
		<Panel title="Backups" aside={<Button busy={busy} onClick={create}>Create backup now</Button>}>
			<p className="max-w-[70ch] px-5 pt-4 text-sm text-muted">
				A backup holds all website content: text, timetable, posts, menus and settings. Photos and videos are separate files on the server, and accounts are never included. The newest 30 backups are kept.
			</p>
			{!data && <div className="p-5"><Loading error={error} retry={reload} /></div>}
			{data?.length === 0 && <Empty>No backups yet.</Empty>}
			<ul className="mt-3 divide-y divide-line">
				{data?.map((b) => (
					<li key={b.name} className="flex flex-wrap items-center justify-between gap-x-4 px-5 py-1.5 text-[15px]">
						<span>{formatDate(b.createdAt)} <span className="text-sm text-muted">({Math.max(1, Math.round(b.size / 1000))} KB)</span></span>
						<a href={`/api/admin/backups/${b.name}`} download className="inline-flex min-h-[42px] items-center font-medium text-leaf-dark hover:underline">Download</a>
					</li>
				))}
			</ul>
		</Panel>
	);
}

export default function System() {
	const { schema } = useAdmin();
	const { data, error, reload } = useLoad("/system");
	const [busy, run] = useAction();
	if (!data) return <Loading error={error} retry={reload} />;
	return (
		<>
			<PageTitle title="System and backups" intro="Only Super Admins can see this page." />
			<SettingsForm url="/system" fields={schema.systemSettings} initial={data.value} success="System settings saved" />
			<div className="mt-10 space-y-8">
				<Panel title="Email">
					<div className="space-y-4 p-5">
						{data.mailConfigured ? (
							<p className="text-[15px] text-muted">The email account is set up. Send a test to the address above to check that it works.</p>
						) : (
							<Notice>No email account is set up on the server, so the contact and newsletter forms cannot send messages yet. Add the SMTP details to the server configuration.</Notice>
						)}
						<Button disabled={!data.mailConfigured} busy={busy} onClick={() => run(() => api.post("/system/test-email", {}), "Test email sent")}>Send test email</Button>
					</div>
				</Panel>
				<Backups />
			</div>
		</>
	);
}
