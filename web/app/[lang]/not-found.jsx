import Link from "next/link";

export default function NotFound() {
	return (
		<div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
			<h1 className="font-reddit text-[40px] text-primarytext">Page not found</h1>
			<p className="text-gray-500">The page you are looking for has moved or no longer exists.</p>
			<Link href="/en" className="rounded-[8px] bg-gradient-to-r from-primary1 to-primary2 px-6 py-3 text-white">
				Go to the home page
			</Link>
		</div>
	);
}
