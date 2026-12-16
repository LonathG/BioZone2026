import { useId, useState } from "react";
import { request } from "../../api";
import { inputStyle } from "../form";
import { Button, Notice } from "../ui";

export const Frame = ({ title, children }) => (
	<main className="flex min-h-screen items-center justify-center bg-paper px-4 py-10 text-ink">
		<div className="w-full max-w-sm">
			<img src="/BioZoneLogo.png" alt="BioZone" className="mb-6 h-14 w-auto" />
			<h1 className="mb-6 font-reddit text-[28px] leading-tight">{title}</h1>
			{children}
		</div>
	</main>
);

const Field = ({ label, error, help, ...props }) => {
	const id = useId();
	return (
		<div>
			<label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
			<input
				id={id}
				required
				aria-invalid={error ? true : undefined}
				className={`${inputStyle} ${error ? "border-danger" : "border-field"}`}
				{...props}
			/>
			{error && <p className="mt-1 text-sm text-danger">{error}</p>}
			{help && <p className="mt-1 text-[13px] text-muted">{help}</p>}
		</div>
	);
};

export function LoginForm({ email: known = "", onDone }) {
	const [email, setEmail] = useState(known);
	const [password, setPassword] = useState("");
	const [problem, setProblem] = useState("");
	const [busy, setBusy] = useState(false);

	const submit = async (e) => {
		e.preventDefault();
		setBusy(true);
		setProblem("");
		try {
			const { user } = await request("POST", "/api/auth/login", { email, password });
			onDone(user);
		} catch (err) {
			setProblem(err.message);
			setPassword("");
			setBusy(false);
		}
	};
	return (
		<form onSubmit={submit} className="space-y-5">
			{problem && <Notice tone="bad">{problem}</Notice>}
			<Field label="Email" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
			<Field label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
			<Button kind="primary" type="submit" busy={busy} className="w-full">Sign in</Button>
		</form>
	);
}

// Also used under "My account".
export function PasswordForm({ currentLabel = "Current password", action = "Change password", onDone }) {
	const empty = { currentPassword: "", newPassword: "", repeat: "" };
	const [form, setForm] = useState(empty);
	const [errors, setErrors] = useState({});
	const [problem, setProblem] = useState("");
	const [busy, setBusy] = useState(false);
	const field = (key) => ({
		type: "password",
		value: form[key],
		error: errors[key],
		onChange: (e) => setForm({ ...form, [key]: e.target.value }),
	});

	const submit = async (e) => {
		e.preventDefault();
		setProblem("");
		setErrors({});
		if (form.newPassword !== form.repeat) {
			setErrors({ repeat: "The two passwords are different." });
			return;
		}
		setBusy(true);
		try {
			const { user } = await request("POST", "/api/auth/password", { currentPassword: form.currentPassword, newPassword: form.newPassword });
			setForm(empty);
			onDone(user);
		} catch (err) {
			setErrors(err.fields || {});
			if (!Object.keys(err.fields || {}).length) setProblem(err.message);
		}
		setBusy(false);
	};
	return (
		<form onSubmit={submit} className="max-w-sm space-y-5">
			{problem && <Notice tone="bad">{problem}</Notice>}
			<Field label={currentLabel} autoComplete="current-password" {...field("currentPassword")} />
			<Field label="New password" autoComplete="new-password" help="At least 12 characters. A short sentence is easy to remember." {...field("newPassword")} />
			<Field label="New password again" autoComplete="new-password" {...field("repeat")} />
			<Button kind="primary" type="submit" busy={busy}>{action}</Button>
		</form>
	);
}

export const ChoosePassword = ({ onDone, onSignOut }) => (
	<>
		<p className="mb-6 text-[15px] text-muted">You signed in with a temporary password. Replace it with one that only you know.</p>
		<PasswordForm currentLabel="Temporary password" action="Save and continue" onDone={onDone} />
		<Button kind="quiet" className="mt-3 !px-0" onClick={onSignOut}>Sign out</Button>
	</>
);
