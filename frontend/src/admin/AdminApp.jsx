import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import { IoClose, IoMenu, IoOpenOutline } from "react-icons/io5";
import { request } from "../api";
import { api, setSignedOutHandler } from "./api";
import { AdminContext } from "./context";
import { Button, Dialog, IconButton, Loading, PageTitle } from "./ui";
import { ChoosePassword, Frame, LoginForm } from "./screens/Login";
import Account from "./screens/Account";
import Activity from "./screens/Activity";
import Media from "./screens/Media";
import Navigation from "./screens/Navigation";
import Overview from "./screens/Overview";
import Pages from "./screens/Pages";
import PostEditor from "./screens/PostEditor";
import Posts from "./screens/Posts";
import SectionEditor from "./screens/SectionEditor";
import Seo from "./screens/Seo";
import Settings from "./screens/Settings";
import System from "./screens/System";
import Timetable from "./screens/Timetable";
import Users from "./screens/Users";

// "needs" is a permission, or "super" for the Super Admin. The server checks
// the same rules again for every request.
const SCREENS = [
	{ path: "", label: "Overview", element: <Overview /> },
	{ path: "pages", label: "Pages", element: <Pages />, group: "Website", needs: "content" },
	{ path: "timetable", label: "Timetable", element: <Timetable />, group: "Website", needs: "timetable" },
	{ path: "posts", label: "Posts", element: <Posts />, group: "Website", needs: "posts" },
	{ path: "media", label: "Media library", element: <Media />, group: "Website", needs: "media" },
	{ path: "navigation", label: "Navigation", element: <Navigation />, group: "Website", needs: "navigation" },
	{ path: "seo", label: "Search and sharing", element: <Seo />, group: "Website", needs: "seo" },
	{ path: "settings", label: "Website settings", element: <Settings />, group: "Website", needs: "settings" },
	{ path: "users", label: "Administrators", element: <Users />, group: "Administration", needs: "super" },
	{ path: "activity", label: "Activity log", element: <Activity />, group: "Administration", needs: "super" },
	{ path: "system", label: "System and backups", element: <System />, group: "Administration", needs: "super" },
	{ path: "account", label: "My account", element: <Account />, group: "You" },
	// Opened from a list, so not in the menu
	{ path: "sections/:id", element: <SectionEditor />, needs: "content" },
	{ path: "posts/:id", element: <PostEditor />, needs: "posts" },
];

const Missing = () => (
	<>
		<PageTitle title="Page not available" intro="This page does not exist, or your account does not have access to it." />
		<Link to="/admin" className="font-medium text-leaf-dark underline">Go to the overview</Link>
	</>
);

function Menu({ screens, onSignOut }) {
	const groups = [...new Set(screens.map((s) => s.group))];
	return (
		<nav aria-label="Dashboard" className="space-y-5 pb-6">
			{groups.map((group) => (
				<div key={group || "top"}>
					{group && <p className="mb-1 px-3 text-[13px] text-muted">{group}</p>}
					<ul className="space-y-0.5">
						{screens.filter((s) => s.group === group).map((s) => (
							<li key={s.path}>
								<NavLink
									to={`/admin/${s.path}`}
									end={!s.path}
									className={({ isActive }) =>
										`flex min-h-[42px] items-center rounded-lg px-3 text-[15px] transition-colors ${
											isActive ? "bg-leaf-soft font-medium text-leaf-dark" : "text-ink hover:bg-leaf-soft/60"
										}`
									}
								>
									{s.label}
								</NavLink>
							</li>
						))}
					</ul>
				</div>
			))}
			<Button kind="quiet" className="!px-3" onClick={onSignOut}>Sign out</Button>
		</nav>
	);
}

function Dashboard({ onSignOut, screens }) {
	const { pathname } = useLocation();
	const [open, setOpen] = useState(false);

	useEffect(() => {
		setOpen(false);
		window.scrollTo(0, 0);
	}, [pathname]);

	const brand = (
		<Link to="/admin" className="flex items-center gap-3">
			<img src="/BioZoneLogo.png" alt="" className="h-9 w-auto" />
			<span className="font-reddit text-lg text-ink">BioZone</span>
		</Link>
	);
	const visit = (
		<a href="/home" target="_blank" rel="noreferrer" className="inline-flex min-h-[42px] items-center gap-1.5 text-sm font-medium text-leaf-dark hover:underline">
			View website <IoOpenOutline aria-hidden />
		</a>
	);
	return (
		<div className="min-h-screen bg-paper text-ink lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
			<header className="sticky top-0 z-20 border-b border-line bg-panel lg:hidden">
				<div className="flex items-center justify-between gap-3 px-4 py-2">
					{brand}
					<div className="flex items-center gap-2">
						{visit}
						<IconButton label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
							{open ? <IoClose /> : <IoMenu />}
						</IconButton>
					</div>
				</div>
				{open && (
					<div className="max-h-[calc(100dvh-58px)] overflow-y-auto border-t border-line px-3 pt-4">
						<Menu screens={screens} onSignOut={onSignOut} />
					</div>
				)}
			</header>
			<aside className="hidden border-r border-line bg-panel lg:block">
				<div className="sticky top-0 flex h-screen flex-col overflow-y-auto px-3 pt-5">
					<div className="mb-1 px-3">{brand}</div>
					<div className="mb-4 px-3">{visit}</div>
					<Menu screens={screens} onSignOut={onSignOut} />
				</div>
			</aside>
			<main className="w-full max-w-[1080px] px-4 pb-10 pt-6 sm:px-8 lg:pt-10">
				<Routes>
					{screens.concat(SCREENS.filter((s) => !s.label && screens.some((o) => o.needs === s.needs))).map((s) => (
						<Route key={s.path} path={s.path} element={s.element} />
					))}
					<Route path="*" element={<Missing />} />
				</Routes>
			</main>
		</div>
	);
}

const Confirm = ({ ask, onAnswer }) => (
	<Dialog
		title={ask.title}
		onClose={() => onAnswer(false)}
		footer={
			<>
				<Button autoFocus onClick={() => onAnswer(false)}>{ask.cancel || "Cancel"}</Button>
				<Button kind={ask.danger ? "danger" : "primary"} onClick={() => onAnswer(true)}>{ask.action}</Button>
			</>
		}
	>
		<p className="text-[15px] text-muted">{ask.body || "This cannot be undone."}</p>
	</Dialog>
);

export default function AdminApp() {
	const [user, setUser] = useState(undefined); // undefined while checking
	const [expired, setExpired] = useState(false);
	const [shared, setShared] = useState(null); // schema, media and pages
	const [error, setError] = useState("");
	const [ask, setAsk] = useState(null);

	const checkSession = useCallback(() => {
		setError("");
		request("GET", "/api/auth/me").then(
			(res) => setUser(res.user),
			(err) => (err.status === 401 ? setUser(null) : setError(err.message))
		);
	}, []);
	useEffect(() => {
		document.title = "BioZone dashboard";
		checkSession();
		setSignedOutHandler(() => setExpired(true));
	}, [checkSession]);

	const ready = Boolean(user && !user.mustChangePassword);
	const loadShared = useCallback(async () => {
		setError("");
		try {
			const [schema, media, pages] = await Promise.all([api.get("/schema"), api.get("/media"), api.get("/pages")]);
			setShared({ schema, media, pages });
		} catch (err) {
			setError(err.message);
		}
	}, []);
	useEffect(() => { if (ready) loadShared(); }, [ready, loadShared]);

	const confirm = useCallback((options) => new Promise((resolve) => { setAsk({ ...options, resolve }); }), []);
	const answer = (yes) => { ask.resolve(yes); setAsk(null); };

	const value = useMemo(() => {
		if (!user || !shared) return null;
		const refresh = (key) => async () => {
			const data = await api.get(`/${key}`);
			setShared((old) => ({ ...old, [key]: data }));
		};
		const isSuper = user.role === "super_admin";
		return {
			...shared, user, setUser, confirm, isSuper,
			can: (permission) => isSuper || user.permissions.includes(permission),
			reloadMedia: refresh("media"),
			reloadPages: refresh("pages"),
		};
	}, [user, shared, confirm]);

	const signOut = async () => {
		try {
			await request("POST", "/api/auth/logout");
		} catch (err) {
			if (err.status !== 401) {
				toast.error(err.message);
				return;
			}
		}
		setShared(null);
		setUser(null);
	};
	const signInAgain = (next) => {
		// Another account has other permissions, so nothing on the page can stay.
		if (next.id !== user.id || next.mustChangePassword) window.location.reload();
		setExpired(false);
	};

	let content;
	if (user === null) content = <Frame title="Sign in"><LoginForm onDone={(next) => { setExpired(false); setUser(next); }} /></Frame>;
	else if (user?.mustChangePassword) content = <Frame title="Choose your password"><ChoosePassword onDone={setUser} onSignOut={signOut} /></Frame>;
	else if (!value) {
		content = (
			<div className="min-h-screen bg-paper p-6 sm:p-10">
				<Loading error={error} retry={user ? loadShared : checkSession} />
			</div>
		);
	} else {
		const screens = SCREENS.filter((s) => s.label && (!s.needs || (s.needs === "super" ? value.isSuper : value.can(s.needs))));
		content = (
			<AdminContext.Provider value={value}>
				<Dashboard screens={screens} onSignOut={signOut} />
			</AdminContext.Provider>
		);
	}

	return (
		<>
			<Toaster position="top-center" toastOptions={{ style: { maxWidth: 480 } }} />
			{content}
			{user && expired && (
				<Dialog title="Please sign in again" onClose={() => {}}>
					<p className="mb-5 text-[15px] text-muted">Your session has ended. Sign in to continue where you were. Nothing you typed on this page is lost.</p>
					<LoginForm email={user.email} onDone={signInAgain} />
				</Dialog>
			)}
			{ask && <Confirm ask={ask} onAnswer={answer} />}
		</>
	);
}
