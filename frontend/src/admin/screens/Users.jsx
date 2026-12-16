import { useState } from "react";
import { IoAdd } from "react-icons/io5";
import { api } from "../api";
import { formatDate, useAction, useAdmin, useLoad } from "../context";
import { FormDialog } from "../form";
import { Badge, Button, Dialog, Loading, Notice, PageTitle, Panel, Switch } from "../ui";

const FIELDS = [
	{ key: "name", label: "Name", type: "string", required: true },
	{ key: "email", label: "Email", type: "string", format: "email", required: true, help: "Used to sign in" },
	{
		key: "role", label: "Role", type: "select", default: "content_admin",
		options: [{ value: "content_admin", label: "Content Admin" }, { value: "super_admin", label: "Super Admin" }],
	},
];

const Secret = ({ secret, onClose }) => {
	const [copied, setCopied] = useState(false);
	return (
		<Dialog title="Temporary password" onClose={onClose} footer={<Button kind="primary" onClick={onClose}>Done</Button>}>
			<p className="text-[15px] text-muted">
				Give this password to {secret.name} in person or by phone. It is shown only now, and has to be replaced at the first sign-in.
			</p>
			<div className="mt-4 flex flex-wrap items-center gap-3">
				<code className="select-all rounded-lg bg-line/50 px-4 py-2.5 text-lg">{secret.password}</code>
				<Button onClick={() => navigator.clipboard.writeText(secret.password).then(() => setCopied(true), () => {})}>{copied ? "Copied" : "Copy"}</Button>
			</div>
		</Dialog>
	);
};

export default function Users() {
	const { user: me, schema, confirm } = useAdmin();
	const { data, error, reload } = useLoad("/users");
	const [busy, run] = useAction();
	const [dialog, setDialog] = useState(null);
	const [secret, setSecret] = useState(null);
	if (!data) return <Loading error={error} retry={reload} />;

	const resetPassword = async (u) => {
		const yes = await confirm({ title: `Reset the password of ${u.name}?`, body: "The current password stops working and the account is signed out everywhere. You get a temporary password to pass on.", action: "Reset password", danger: true });
		if (!yes) return;
		const result = await run(() => api.post(`/users/${u.id}/reset-password`, {}));
		if (result) { setSecret({ name: u.name, password: result.temporaryPassword }); reload(); }
	};
	const setActive = async (u) => {
		if (u.active && !(await confirm({ title: `Deactivate ${u.name}?`, body: "The account is signed out at once and cannot sign in until you activate it again. Its activity log stays.", action: "Deactivate", danger: true }))) return;
		run(async () => { await api.put(`/users/${u.id}`, { ...u, active: !u.active }); await reload(); }, u.active ? "Account deactivated" : "Account activated");
	};

	return (
		<>
			<PageTitle title="Administrators" intro="The people who can sign in to this dashboard, and what each of them can do.">
				<Button kind="primary" onClick={() => setDialog({ permissions: schema.CONTENT_ADMIN_DEFAULTS })}><IoAdd aria-hidden /> Add administrator</Button>
			</PageTitle>
			<Panel>
				<ul className="divide-y divide-line">
					{data.map((u) => (
						<li key={u.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-4">
							<div className="min-w-0">
								<p className="flex flex-wrap items-center gap-2 text-[15px] font-medium">
									{u.name} <Badge tone={u.role === "super_admin" ? "good" : "off"}>{u.role === "super_admin" ? "Super Admin" : "Content Admin"}</Badge>
									{!u.active && <Badge tone="wait">Deactivated</Badge>}
									{u.active && u.mustChangePassword && <Badge tone="wait">Temporary password</Badge>}
								</p>
								<p className="break-all text-sm text-muted">{u.email}</p>
								<p className="text-[13px] text-muted">{u.lastLoginAt ? `Last signed in ${formatDate(u.lastLoginAt)}` : "Has not signed in yet"}</p>
							</div>
							<div className="-ml-4 flex flex-wrap sm:ml-0">
								<Button kind="quiet" disabled={busy} onClick={() => setDialog(u)}>Edit</Button>
								{u.id !== me.id && (
									<>
										<Button kind="quiet" disabled={busy} onClick={() => resetPassword(u)}>Reset password</Button>
										<Button kind={u.active ? "quietDanger" : "quiet"} disabled={busy} onClick={() => setActive(u)}>{u.active ? "Deactivate" : "Activate"}</Button>
									</>
								)}
							</div>
						</li>
					))}
				</ul>
			</Panel>
			<p className="mt-3 text-[13px] text-muted">Accounts are deactivated instead of deleted, so the activity log always shows who made a change.</p>
			{dialog && (
				<FormDialog
					title={dialog.id ? "Edit administrator" : "Add administrator"}
					fields={FIELDS}
					value={dialog}
					action={dialog.id ? "Save" : "Add administrator"}
					success={dialog.id ? "Account saved" : "Account added"}
					onClose={() => setDialog(null)}
					onSave={async (form) => {
						if (form.id) await api.put(`/users/${form.id}`, form);
						else {
							const created = await api.post("/users", form);
							setSecret({ name: created.user.name, password: created.temporaryPassword });
						}
						await reload();
					}}
				>
					{(form, setForm) => (form.role === "super_admin" ? (
						<Notice className="mt-6">A Super Admin can do everything, including managing accounts and system settings.</Notice>
					) : (
						<fieldset className="mt-6">
							<legend className="mb-1 text-sm font-medium">Permissions</legend>
							{schema.PERMISSIONS.map((p) => (
								<div key={p.key}>
									<Switch
										label={p.label}
										checked={form.permissions.includes(p.key)}
										onChange={(on) => setForm({ ...form, permissions: on ? [...form.permissions, p.key] : form.permissions.filter((x) => x !== p.key) })}
									/>
								</div>
							))}
						</fieldset>
					))}
				</FormDialog>
			)}
			{secret && <Secret secret={secret} onClose={() => setSecret(null)} />}
		</>
	);
}
