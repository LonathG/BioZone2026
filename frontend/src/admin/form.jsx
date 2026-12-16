import { useId, useRef, useState } from "react";
import { IoAdd, IoChevronDown, IoTrashOutline } from "react-icons/io5";
import toast from "react-hot-toast";
import { move, same, useAdmin } from "./context";
import { MediaPicker } from "./MediaPicker";
import { Button, Dialog, IconButton, MoveButtons, Notice, Switch } from "./ui";

export const inputStyle =
	"w-full rounded-lg border bg-panel px-3 py-2.5 text-[15px] text-ink placeholder:text-muted/80 focus:border-leaf focus:outline focus:outline-2 focus:outline-leaf/30";
const border = (error) => (error ? "border-danger" : "border-field");

const Problem = ({ id, children }) => (children ? <p id={id} className="mt-1 text-sm text-danger">{children}</p> : null);
const Help = ({ children }) => (children ? <p className="mt-1 text-[13px] text-muted">{children}</p> : null);
const Required = ({ field }) => (field.required ? <span className="font-normal text-muted"> (required)</span> : null);
const Label = ({ field, htmlFor }) => (
	<label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-ink">
		{field.label}
		<Required field={field} />
	</label>
);

const TextBox = ({ multiline, rows = 4, error, value, onChange, ...props }) => {
	const shared = {
		value: value ?? "",
		onChange: (e) => onChange(e.target.value),
		className: `${inputStyle} ${border(error)}`,
		"aria-invalid": error ? true : undefined,
		...props,
	};
	return multiline ? <textarea rows={rows} {...shared} /> : <input {...shared} />;
};

// English and Sinhala next to each other
const LocalisedField = ({ field, value = {}, onChange, errors, path }) => {
	const id = useId();
	const whenEmpty = field.blankSinhala ? "Nothing is shown when empty" : "The English text is shown when empty";
	return (
		<fieldset>
			<legend className="mb-1.5 text-sm font-medium text-ink">
				{field.label}
				<Required field={field} />
			</legend>
			<div className="grid gap-3 lg:grid-cols-2">
				{[["en", "English"], ["si", "සිංහල"]].map(([lang, name]) => {
					const error = errors[`${path}.${lang}`];
					const text = value[lang] || "";
					return (
						<div key={lang}>
							<label htmlFor={`${id}-${lang}`} className="mb-1 block text-xs text-muted" lang={lang}>{name}</label>
							<TextBox
								id={`${id}-${lang}`}
								lang={lang}
								multiline={field.type === "textarea"}
								rows={Math.min(10, Math.max(3, Math.ceil(text.length / 48) + text.split("\n").length - 1))}
								value={text}
								error={error}
								aria-describedby={error ? `${id}-${lang}-error` : undefined}
								placeholder={lang === "si" && value.en ? whenEmpty : ""}
								onChange={(v) => onChange({ ...value, [lang]: v })}
							/>
							<Problem id={`${id}-${lang}-error`}>{error}</Problem>
						</div>
					);
				})}
			</div>
			<Help>{field.help}</Help>
		</fieldset>
	);
};

const OTHER = "other";
// A page or section of the website is chosen from a list; anything else is typed.
const LinkField = ({ field, value = "", onChange, error }) => {
	const { pages } = useAdmin();
	const id = useId();
	const places = [
		...pages.filter((p) => p.slug !== "splash").map((p) => [p.path, `Page: ${p.name}`]),
		...(pages.find((p) => p.slug === "home")?.sections || []).map((s) => [`#${s.key}`, `Section: ${s.name}`]),
	];
	const known = places.some(([url]) => url === value);
	const [typing, setTyping] = useState(false);
	const other = typing || Boolean(value && !known);
	return (
		<div>
			<Label field={field} htmlFor={id} />
			<div className="grid gap-2 sm:grid-cols-2">
				<select
					id={id}
					className={`${inputStyle} ${border(error)}`}
					value={other ? OTHER : value}
					onChange={(e) => {
						setTyping(e.target.value === OTHER);
						onChange(e.target.value === OTHER ? "" : e.target.value);
					}}
				>
					<option value="">No link</option>
					{places.map(([url, label]) => <option key={url} value={url}>{label}</option>)}
					<option value={OTHER}>Another website or address</option>
				</select>
				{other && <TextBox aria-label={`${field.label} address`} value={value} error={error} placeholder="https://" onChange={onChange} />}
			</div>
			<Problem>{error}</Problem>
			<Help>{field.help}</Help>
		</div>
	);
};

export const Thumb = ({ file, className }) => {
	if (!file) return <span className={`${className} flex items-center justify-center bg-line/50 text-xs text-muted`}>None</span>;
	if (file.kind === "video") return <video src={file.url} muted preload="metadata" className={className} />;
	return <img src={file.url} alt={file.alt || file.originalName} loading="lazy" className={className} />;
};

const MediaField = ({ field, value, onChange, error }) => {
	const { media } = useAdmin();
	const [picking, setPicking] = useState(false);
	const file = media.find((m) => m.id === value);
	return (
		<div role="group" aria-label={field.label}>
			<p className="mb-1.5 text-sm font-medium text-ink">
				{field.label}
				<Required field={field} />
			</p>
			<div className="flex items-center gap-4">
				<Thumb file={file} className={`h-24 w-32 shrink-0 rounded-lg border bg-line/40 object-contain ${border(error)}`} />
				<div className="min-w-0">
					{file && <p className="mb-1 truncate text-sm text-muted">{file.originalName}</p>}
					<Button onClick={() => setPicking(true)}>{file ? "Change" : `Choose ${field.type}`}</Button>
					{file && !field.required && <Button kind="quiet" onClick={() => onChange("")}>Remove</Button>}
				</div>
			</div>
			<Problem>{error}</Problem>
			<Help>{field.help}</Help>
			{picking && (
				<MediaPicker
					kind={field.type}
					onClose={() => setPicking(false)}
					onChoose={([id]) => { onChange(id); setPicking(false); }}
				/>
			)}
		</div>
	);
};

const emptyValue = (f) => {
	if (f.type === "text" || f.type === "textarea") return { en: "", si: "" };
	if (f.type === "list") return [];
	return f.default ?? (f.type === "boolean" ? false : "");
};
const blank = (fields) => Object.fromEntries(fields.map((f) => [f.key, emptyValue(f)]));

const ListField = ({ field, value = [], onChange, errors, path }) => {
	const { media, confirm } = useAdmin();
	const [open, setOpen] = useState(null);
	const [picking, setPicking] = useState(false);
	const picture = field.fields.find((f) => f.type === "image" || f.type === "video");
	const title = field.fields.find((f) => f.type === "text");
	// Items with a single field are edited in place; larger ones open and close.
	const simple = field.fields.length === 1;
	const fixed = field.min && field.min === field.max;
	const item = field.itemLabel.toLowerCase();

	const add = () => {
		if (picture) {
			setPicking(true);
		} else {
			onChange([...value, blank(field.fields)]);
			setOpen(value.length);
		}
	};
	const reposition = (from, to) => { onChange(move(value, from, to)); setOpen(null); };
	const remove = async (index) => {
		const yes = await confirm({
			title: `Remove ${item} ${index + 1}?`,
			body: "It disappears from the website after you save.",
			action: "Remove",
			danger: true,
		});
		if (!yes) return;
		onChange(value.filter((_, i) => i !== index));
		setOpen(null);
	};

	return (
		<div role="group" aria-label={field.label}>
			<p className="text-sm font-medium text-ink">
				{field.label} <span className="font-normal text-muted">({value.length})</span>
			</p>
			<Help>{field.help}</Help>
			<Problem>{errors[path]}</Problem>
			<ol className="mt-2 divide-y divide-line rounded-lg border border-line">
				{value.map((entry, index) => {
					const prefix = `${path}.${index}.`;
					const wrong = Object.keys(errors).some((k) => k.startsWith(prefix));
					const expanded = !simple && (open === index || wrong);
					const file = picture && media.find((m) => m.id === entry[picture.key]);
					const name = `${item} ${index + 1}`;
					const form = (
						<SchemaForm
							fields={field.fields}
							value={entry}
							onChange={(next) => onChange(value.map((v, i) => (i === index ? next : v)))}
							errors={errors}
							prefix={prefix}
						/>
					);
					return (
						<li key={index} className="px-2 py-2 sm:px-3">
							<div className="flex flex-wrap items-center gap-x-2">
								<span className="w-6 shrink-0 text-right text-sm tabular-nums text-muted">{index + 1}</span>
								{simple ? (
									<div className="min-w-0 flex-1 py-1">{form}</div>
								) : (
									<button
										type="button"
										aria-expanded={expanded}
										onClick={() => setOpen(expanded ? null : index)}
										className="flex min-h-[44px] min-w-[70%] flex-1 sm:min-w-0 items-center gap-3 rounded-lg text-left text-[15px] hover:text-leaf-dark"
									>
										{picture && <Thumb file={file} className="h-12 w-16 shrink-0 rounded object-cover" />}
										<span className="min-w-0 flex-1 truncate">
											{(title && entry[title.key]?.en) || file?.originalName || `New ${item}`}
										</span>
										<IoChevronDown aria-hidden className={`shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />
									</button>
								)}
								<span className="ml-auto inline-flex items-center">
									{value.length > 8 && (
										<select
											aria-label={`Position of ${name}`}
											value={index}
											onChange={(e) => reposition(index, Number(e.target.value))}
											className="h-10 rounded-lg border border-line bg-panel px-1 text-sm"
										>
											{value.map((_, i) => <option key={i} value={i}>{i + 1}</option>)}
										</select>
									)}
									<MoveButtons name={name} index={index} count={value.length} onMove={reposition} />
									{!fixed && <IconButton danger label={`Remove ${name}`} onClick={() => remove(index)}><IoTrashOutline /></IconButton>}
								</span>
							</div>
							{expanded && <div className="pb-3 pt-3 sm:pl-8">{form}</div>}
						</li>
					);
				})}
				{value.length === 0 && <li className="px-4 py-4 text-sm text-muted">Nothing here yet.</li>}
			</ol>
			{(!field.max || value.length < field.max) && (
				<Button kind="quiet" className="mt-2" onClick={add}><IoAdd aria-hidden /> Add {item}</Button>
			)}
			{picking && (
				<MediaPicker
					kind={picture.type}
					multiple={field.max ? field.max - value.length : 100}
					onClose={() => setPicking(false)}
					onChoose={(ids) => {
						onChange([...value, ...ids.map((id) => ({ ...blank(field.fields), [picture.key]: id }))]);
						setPicking(false);
					}}
				/>
			)}
		</div>
	);
};

const INPUT_TYPES = { email: "email", time: "time", date: "date" };

const PlainField = ({ field, value, onChange, error }) => {
	const id = useId();
	if (field.type === "boolean") {
		return (
			<div>
				<Switch checked={Boolean(value)} onChange={onChange} label={field.label} />
				<Help>{field.help}</Help>
			</div>
		);
	}
	const number = field.type === "number";
	const multiline = field.multiline || field.format === "map";
	const narrow = number || field.type === "select" || ["time", "date"].includes(field.format);
	return (
		<div className={narrow ? "max-w-sm" : ""}>
			<Label field={field} htmlFor={id} />
			{field.type === "select" ? (
				<select
					id={id}
					value={value ?? field.default ?? ""}
					onChange={(e) => onChange(e.target.value)}
					className={`${inputStyle} ${border(error)}`}
				>
					{field.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
				</select>
			) : (
				<TextBox
					id={id}
					multiline={multiline}
					rows={Math.min(8, Math.max(3, Math.ceil((value || "").length / 60)))}
					{...(!multiline && { type: number ? "number" : INPUT_TYPES[field.format] || "text" })}
					{...(number && { min: field.min, max: field.max })}
					value={value}
					error={error}
					onChange={onChange}
				/>
			)}
			<Problem>{error}</Problem>
			<Help>{field.help}</Help>
		</div>
	);
};

const COMPONENTS = {
	text: LocalisedField, textarea: LocalisedField, url: LinkField, image: MediaField, video: MediaField, list: ListField,
};

// Builds a form from the field descriptions the server uses to check the data.
export function SchemaForm({ fields, value, onChange, errors = {}, prefix = "" }) {
	return (
		<div className="space-y-6">
			{fields.map((field) => {
				const path = prefix + field.key;
				const Field = COMPONENTS[field.type] || PlainField;
				const wrong = Object.keys(errors).some((k) => k === path || k.startsWith(`${path}.`));
				return (
					<div key={field.key} data-problem={wrong || undefined}>
						<Field
							field={field}
							path={path}
							errors={errors}
							error={errors[path]}
							value={value[field.key]}
							onChange={(v) => onChange({ ...value, [field.key]: v })}
						/>
					</div>
				);
			})}
		</div>
	);
}

// Brings the first wrong field into view, after the messages are on the page.
const showFirstProblem = () =>
	setTimeout(() => {
		const scope = [...document.querySelectorAll("dialog[open]")].pop() || document;
		const place = [...scope.querySelectorAll("[data-problem]")].find((el) => !el.querySelector("[data-problem]"));
		place?.scrollIntoView({ behavior: "smooth", block: "center" });
		(place?.querySelector("[aria-invalid]") || place?.querySelector("input, textarea, select, button"))?.focus({ preventScroll: true });
	}, 50);

// A form in a dialog, to add or edit one thing.
export function FormDialog({ title, fields, value, action = "Save", success, onSave, onClose, children }) {
	const { confirm } = useAdmin();
	const id = useId();
	const [form, setForm] = useState(() => ({ ...blank(fields), ...value }));
	const start = useRef(form);
	const [errors, setErrors] = useState({});
	const [problem, setProblem] = useState("");
	const [busy, setBusy] = useState(false);

	const close = async () => {
		if (same(form, start.current) || (await confirm({ title: "Discard your changes?", action: "Discard", cancel: "Keep editing", danger: true }))) {
			onClose();
		}
	};
	const save = async (e) => {
		e.preventDefault();
		setBusy(true);
		setErrors({});
		setProblem("");
		try {
			await onSave(form);
			if (success) toast.success(success);
			onClose();
		} catch (err) {
			setErrors(err.fields || {});
			setProblem(err.message);
			setBusy(false);
			showFirstProblem();
		}
	};
	return (
		<Dialog
			title={title}
			onClose={close}
			wide={fields.some((f) => f.type === "text" || f.type === "textarea")}
			footer={
				<>
					<Button onClick={close}>Cancel</Button>
					<Button kind="primary" type="submit" form={id} busy={busy}>{action}</Button>
				</>
			}
		>
			<form id={id} onSubmit={save} noValidate>
				{problem && <Notice tone="bad" className="mb-5">{problem}</Notice>}
				<SchemaForm fields={fields} value={form} onChange={setForm} errors={errors} />
				{children?.(form, setForm, errors)}
			</form>
		</Dialog>
	);
}

// Form state for a full page: what changed, what is wrong, and saving.
export function useForm(saved) {
	const [form, setForm] = useState(saved);
	const [base, setBase] = useState(saved);
	const [errors, setErrors] = useState({});
	const [busy, setBusy] = useState("");
	const reset = (value) => { setForm(value); setBase(value); setErrors({}); };
	// Returns the result of the work, or null when it failed.
	const submit = async (name, work, success) => {
		setBusy(name);
		setErrors({});
		try {
			const result = await work();
			if (success) toast.success(success);
			return result ?? true;
		} catch (err) {
			setErrors(err.fields || {});
			if (Object.keys(err.fields || {}).length) showFirstProblem();
			toast.error(err.message, { duration: 7000 });
			return null;
		} finally {
			setBusy("");
		}
	};
	return { form, setForm, errors, dirty: !same(form, base), busy, reset, submit, cancel: () => reset(base) };
}

// Stays in view at the bottom while a long form scrolls.
export const SaveBar = ({ status, children }) => (
	<div className="sticky bottom-0 z-10 -mx-4 mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-panel px-4 py-3 sm:mx-0 sm:rounded-t-xl sm:border">
		<p className="text-sm text-muted" role="status">{status}</p>
		<div className="flex flex-wrap gap-2">{children}</div>
	</div>
);
