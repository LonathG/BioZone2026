import { api } from "../api";
import { useAdmin, useLoad, useUnsaved } from "../context";
import { SaveBar, SchemaForm, useForm } from "../form";
import { Button, Loading, PageTitle, Panel } from "../ui";

// Also used for the system settings.
export function SettingsForm({ url, fields, initial, success }) {
	const { form, setForm, errors, dirty, busy, reset, submit, cancel } = useForm(initial);
	useUnsaved(dirty);
	const groups = [...new Set(fields.map((f) => f.group))];
	const save = () => submit("save", async () => reset((await api.put(url, form)).value), success);
	return (
		<>
			<div className="space-y-8">
				{groups.map((group) => (
					<Panel key={group || "all"} title={group}>
						<div className="p-5">
							<SchemaForm fields={fields.filter((f) => f.group === group)} value={form} onChange={setForm} errors={errors} />
						</div>
					</Panel>
				))}
			</div>
			<SaveBar status={dirty ? "You have unsaved changes" : "Everything is saved"}>
				{dirty && <Button kind="quiet" disabled={Boolean(busy)} onClick={cancel}>Cancel</Button>}
				<Button kind="primary" disabled={!dirty} busy={Boolean(busy)} onClick={save}>Save</Button>
			</SaveBar>
		</>
	);
}

export default function Settings() {
	const { schema } = useAdmin();
	const { data, error, reload } = useLoad("/settings");
	if (!data) return <Loading error={error} retry={reload} />;
	return (
		<>
			<PageTitle title="Website settings" intro="Details used on every page. Changes are on the website as soon as you save them." />
			<SettingsForm url="/settings" fields={schema.siteSettings} initial={data.value} success="Saved. The website is updated." />
		</>
	);
}
