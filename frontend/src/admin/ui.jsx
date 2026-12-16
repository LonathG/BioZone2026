import { useEffect, useId, useRef } from "react";
import { IoArrowDown, IoArrowUp, IoClose } from "react-icons/io5";

const buttonStyles = {
	primary: "bg-leaf text-panel hover:bg-leaf-dark",
	secondary: "border border-field bg-panel text-ink hover:border-leaf hover:text-leaf-dark",
	quiet: "text-leaf-dark hover:bg-leaf-soft",
	danger: "bg-danger text-panel hover:brightness-90",
	quietDanger: "text-danger hover:bg-danger-soft",
};

export const Button = ({ kind = "secondary", busy = false, disabled, className = "", children, ...props }) => (
	<button
		type="button"
		disabled={disabled || busy}
		aria-busy={busy || undefined}
		className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${buttonStyles[kind]} ${className}`}
		{...props}
	>
		{busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
		{children}
	</button>
);

export const IconButton = ({ label, danger = false, className = "", children, ...props }) => (
	<button
		type="button"
		aria-label={label}
		title={label}
		className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-lg transition-colors disabled:cursor-not-allowed disabled:opacity-30 ${
			danger ? "text-danger hover:bg-danger-soft" : "text-muted hover:bg-leaf-soft hover:text-leaf-dark"
		} ${className}`}
		{...props}
	>
		{children}
	</button>
);

export const MoveButtons = ({ name, index, count, onMove, first = 0, last = count - 1, disabled }) => (
	<span className="inline-flex">
		<IconButton label={`Move ${name} up`} disabled={disabled || index <= first || index > last} onClick={() => onMove(index, index - 1)}>
			<IoArrowUp />
		</IconButton>
		<IconButton label={`Move ${name} down`} disabled={disabled || index >= last || index < first} onClick={() => onMove(index, index + 1)}>
			<IoArrowDown />
		</IconButton>
	</span>
);

const badgeStyles = {
	good: "bg-leaf-soft text-leaf-dark",
	wait: "bg-warn-soft text-warn",
	off: "bg-line/60 text-muted",
};
export const Badge = ({ tone = "off", children }) => (
	<span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${badgeStyles[tone]}`}>{children}</span>
);

export const PageTitle = ({ title, intro, back, children }) => (
	<header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
		<div className="min-w-0">
			{back}
			<h1 className="font-reddit text-[28px] leading-tight text-ink">{title}</h1>
			{intro && <p className="mt-1 max-w-[65ch] text-[15px] text-muted">{intro}</p>}
		</div>
		{children && <div className="flex flex-wrap gap-2">{children}</div>}
	</header>
);

export const Panel = ({ title, aside, children, className = "" }) => (
	<section className={`rounded-xl border border-line bg-panel ${className}`}>
		{title && (
			<div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
				<h2 className="font-reddit text-lg text-ink">{title}</h2>
				{aside}
			</div>
		)}
		{children}
	</section>
);

const noticeStyles = { wait: "bg-warn-soft text-warn", bad: "bg-danger-soft text-danger", good: "bg-leaf-soft text-leaf-dark" };
export const Notice = ({ tone = "wait", children, className = "" }) => (
	<div role={tone === "bad" ? "alert" : undefined} className={`rounded-lg px-4 py-3 text-sm ${noticeStyles[tone]} ${className}`}>
		{children}
	</div>
);

export const Empty = ({ children }) => <p className="px-5 py-10 text-center text-[15px] text-muted">{children}</p>;

// Shows progress or the problem while there is nothing to display yet.
export const Loading = ({ error, retry }) =>
	error ? (
		<Notice tone="bad">
			{error}{" "}
			{retry && <button type="button" className="font-medium underline" onClick={retry}>Try again</button>}
		</Notice>
	) : (
		<div role="status" className="space-y-4" aria-label="Loading">
			{[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-line/50" />)}
		</div>
	);

export const Switch = ({ checked, onChange, label, disabled }) => (
	<label className={`inline-flex min-h-[42px] items-center gap-3 text-sm text-ink ${disabled ? "opacity-50" : "cursor-pointer"}`}>
		<input type="checkbox" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
		<span
			aria-hidden
			className="relative h-6 w-11 shrink-0 rounded-full bg-field transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-panel after:transition-transform after:content-[''] peer-checked:bg-leaf peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-leaf"
		/>
		{label}
	</label>
);

// A window above the page. The browser keeps the focus inside and Escape closes it.
export const Dialog = ({ title, onClose, wide = false, footer, children }) => {
	const ref = useRef(null);
	const titleId = useId();
	useEffect(() => {
		const dialog = ref.current;
		if (!dialog.open) dialog.showModal();
	}, []);
	return (
		<dialog
			ref={ref}
			aria-labelledby={titleId}
			onCancel={(e) => {
				// Closing the file window also sends "cancel".
				if (e.target !== ref.current) return;
				e.preventDefault();
				onClose();
			}}
			onKeyDown={(e) => {
				// Browsers close a dialog without asking when Escape is pressed twice.
				if (e.key !== "Escape") return;
				e.preventDefault();
				e.stopPropagation();
				onClose();
			}}
			className={`m-auto max-h-[92dvh] w-[calc(100vw-1.5rem)] overflow-hidden rounded-xl bg-panel p-0 text-ink shadow-xl backdrop:bg-ink/40 ${wide ? "max-w-5xl" : "max-w-xl"}`}
		>
			<div className="flex max-h-[92dvh] flex-col">
				<div className="flex items-center justify-between gap-4 border-b border-line py-2 pl-5 pr-2">
					<h2 id={titleId} className="font-reddit text-lg">{title}</h2>
					<IconButton label="Close" onClick={onClose}><IoClose /></IconButton>
				</div>
				<div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
				{footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
			</div>
		</dialog>
	);
};
