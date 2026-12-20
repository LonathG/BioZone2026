// Where the Express backend answers, seen from this server.
// On the VPS this is the local app; for a preview it can be the live site.
export const BACKEND_URL = (process.env.BACKEND_URL || "http://127.0.0.1:3080").replace(/\/$/, "");

// The public address of the website, for canonical links, the sitemap and sharing tags.
export const SITE_URL = (process.env.SITE_URL || "https://charithamunasinghe.lk").replace(/\/$/, "");

// Where next/image fetches uploaded images from. It must be a public address,
// because next/image refuses local ones.
export const IMAGE_ORIGIN = (process.env.IMAGE_ORIGIN || SITE_URL).replace(/\/$/, "");
