import { lazy, Suspense, useEffect } from "react";
import { createBrowserRouter, Navigate, Route, RouterProvider, Routes, useLocation } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { CmsProvider, useCms } from "./cms";
import PreLoader from "./Components/PreLoader";
import SplashScreen from "./Components/SplashScreen";

// Lazy load route components
const Home = lazy(() => import("./Pages/Home"));
const Gallery = lazy(() => import("./Pages/Gallery"));
const AdminApp = lazy(() => import("./admin/AdminApp"));

function Website() {
	const { pages, language, preview } = useCms();
	const { pathname } = useLocation();

	useEffect(() => {
		const page = Object.values(pages).find((p) => p.path === pathname);
		if (page?.seo.title) document.title = page.seo.title;
	}, [pages, pathname]);

	return (
		<div className="app bg-primarybg text-primarytext">
			<Toaster position="top-center" containerStyle={{ top: 60 }} />
			{preview && (
				<p className="fixed bottom-3 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-gray-900 px-4 py-2 text-sm text-white">
					Preview, includes changes that are not published
				</p>
			)}
			{/* First visit: choose a language before anything else */}
			{language ? (
				<Suspense fallback={<PreLoader />}>
					<Routes>
						<Route path="/" element={<SplashScreen />} />
						<Route path="/home" element={<Home />} />
						<Route path="/gallery" element={<Gallery />} />
						<Route path="*" element={<Navigate to="/" />} />
					</Routes>
				</Suspense>
			) : (
				<SplashScreen />
			)}
		</div>
	);
}

const AppRoutes = () => (
	<Routes>
		<Route
			path="/admin/*"
			element={
				<Suspense fallback={<p className="p-10 text-center text-gray-600">Loading...</p>}>
					<AdminApp />
				</Suspense>
			}
		/>
		<Route
			path="*"
			element={
				<CmsProvider>
					<Website />
				</CmsProvider>
			}
		/>
	</Routes>
);

// A data router, because the dashboard must be able to stop a page change
// when there are unsaved edits.
const router = createBrowserRouter([{ path: "*", element: <AppRoutes /> }]);

export default function App() {
	return <RouterProvider router={router} />;
}
