import toast from "react-hot-toast";
import { useAdmin } from "../context";
import { PageTitle, Panel } from "../ui";
import { PasswordForm } from "./Login";

export default function Account() {
	const { user, setUser, isSuper, schema } = useAdmin();
	const allowed = schema.PERMISSIONS.filter((p) => user.permissions.includes(p.key));
	return (
		<>
			<PageTitle title="My account" />
			<dl className="mb-10 grid max-w-xl grid-cols-[auto_1fr] gap-x-8 gap-y-2 text-[15px]">
				<dt className="text-muted">Name</dt><dd>{user.name}</dd>
				<dt className="text-muted">Email</dt><dd className="break-all">{user.email}</dd>
				<dt className="text-muted">Role</dt><dd>{isSuper ? "Super Admin" : "Content Admin"}</dd>
				{!isSuper && <><dt className="text-muted">You can</dt><dd>{allowed.map((p) => p.label).join(", ") || "View only"}</dd></>}
			</dl>
			<Panel title="Change password">
				<div className="p-5">
					<PasswordForm onDone={(next) => { setUser(next); toast.success("Your password was changed. Other devices were signed out."); }} />
				</div>
			</Panel>
		</>
	);
}
