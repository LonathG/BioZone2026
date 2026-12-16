// Describes every editable field. The API validates against this file and the
// dashboard builds its forms from it, so a field is added in one place only.

const base = (type) => (key, label, extra = {}) => ({ key, label, type, ...extra });
// Localised (English + Sinhala)
const text = base("text");
const area = base("textarea");
// Same value in both languages
const plain = base("string");
const link = base("url");
const image = base("image");
const video = base("video");
const number = base("number");
const bool = base("boolean");
const select = (key, label, options, extra = {}) => ({ key, label, type: "select", options, ...extra });
const list = (key, label, itemLabel, fields, extra = {}) => ({ key, label, type: "list", itemLabel, fields, ...extra });

const PAGE_LAYOUT_NOTE = "Shown on computers only";
const PHONE_NOTE = "Shown on phones and tablets only";

const cropFields = [
  select("crop", "How to crop", [
    { value: "fill", label: "Fill the tile (recommended)" },
    { value: "top", label: "Move up by a set distance" },
    { value: "bottom", label: "Move down by a set distance" },
  ], { default: "fill" }),
  number("offset", "Distance in pixels", { min: 0, max: 400, default: 0, help: "Only used when moving the photo up or down, on computers" }),
];

const sectionTypes = {
  splash: {
    label: "Language selection",
    fields: [
      text("selectLanguage", "Prompt above the language buttons"),
      image("background", "Background image"),
      plain("englishLabel", "English button"),
      plain("sinhalaLabel", "Sinhala button"),
    ],
  },
  hero: {
    label: "Hero",
    locked: true,
    fields: [
      text("conducting", "Small label above the headline"),
      text("title", "Headline", { required: true }),
      area("description", "Description"),
      text("portalButton", "Student portal button"),
      text("timetableButton", "Timetable button"),
      plain("experienceNumber", "Experience badge number"),
      text("experience", "Experience badge text"),
      plain("institutesNumber", "Institutes badge number"),
      text("institutes", "Institutes badge heading", { blankSinhala: true }),
      text("institutesDescription", "Institutes badge text"),
      text("startJourney", "Small badge text"),
      image("portrait", "Portrait photo"),
      image("cardImage", "Card behind the portrait"),
      image("shape", "Decorative shape"),
      image("background", "Background image"),
    ],
  },
  videos: {
    label: "Accolades videos",
    fields: [
      text("title", "Small heading"),
      text("subtitle", "Main heading"),
      area("description", "Description"),
      list("videos", "Videos", "Video", [video("video", "Video", { required: true })], { min: 1, max: 9, help: "Three videos look best" }),
    ],
  },
  announcements: {
    label: "Announcements",
    note: "The announcements themselves are managed under Posts.",
    fields: [
      text("eyebrow", "Small heading"),
      text("title", "Main heading"),
      number("limit", "Most announcements to show", { min: 1, max: 10, default: 3 }),
    ],
  },
  locations: {
    label: "Locations and timetable",
    note: "Institutes and class times are managed under Timetable.",
    fields: [
      text("title", "Small heading"),
      text("subtitle", "Main heading"),
      area("description", "Description"),
      text("viewTimetable", "Link on each location"),
      text("footerNote", "Note under the timetable"),
    ],
  },
  galleryPreview: {
    label: "Gallery preview",
    fields: [
      text("gallery", "Small heading"),
      text("title", "Main heading"),
      area("description", "Description"),
      text("inspiringMoments", "Text in the large green tile"),
      number("journeyNumber", "Completed journey: years", { min: 0, max: 100000 }),
      text("completedJourney", "Completed journey: text"),
      number("feedbackNumber", "Positive feedback: number", { min: 0, max: 10000000 }),
      text("positiveFeedback", "Positive feedback: text"),
      number("viewsNumber", "Gallery views: number", { min: 0, max: 10000000 }),
      text("galleryView", "Gallery views: text"),
      number("usersNumber", "Registered users: number", { min: 0, max: 10000000 }),
      text("registeredUsers", "Registered users: text"),
      text("loadMore", "Button to the full gallery"),
      list("photos", "Photos", "Photo", [image("image", "Photo", { required: true })], {
        min: 9, max: 9, help: "The layout uses exactly nine photos. Reorder them to change which tile each one fills.",
      }),
    ],
  },
  faq: {
    label: "Questions and answers",
    fields: [
      text("support", "Small heading"),
      text("title", "Main heading"),
      area("description", "Description"),
      list("questions", "Questions", "Question", [
        text("q", "Question", { required: true }),
        area("a", "Answer", { required: true }),
      ], { min: 0, max: 40 }),
    ],
  },
  about: {
    label: "About",
    fields: [
      text("topic", "Small heading"),
      text("title1", "Large word 1"),
      text("title2", "Large word 2", { help: "In Sinhala this is the joining word, shown on computers only" }),
      text("title3", "Large word 3"),
      text("title4", "Large word 4"),
      area("description1", "Paragraph 1"),
      area("description3", "Paragraph 2", { help: PAGE_LAYOUT_NOTE }),
      area("description5", "Paragraph 3"),
      area("description6", "Paragraph 4", { help: PAGE_LAYOUT_NOTE }),
      area("description4", "Profile paragraph", { help: PHONE_NOTE }),
    ],
  },
  highlights: {
    label: "Highlights carousel",
    note: "The slides are managed under Posts. This section is hidden while there are no published highlights.",
    fields: [
      text("highlights", "Small heading"),
      text("title", "Main heading"),
      area("description", "Description"),
    ],
  },
  contact: {
    label: "Contact",
    note: "The email address, phone numbers and chat links are under Website settings.",
    fields: [
      area("intro", "Text above the form"),
      text("nameLabel", "Name field"),
      text("emailLabel", "Email field"),
      text("subjectLabel", "Subject field"),
      text("messageLabel", "Message field"),
      text("clearButton", "Clear button"),
      text("submitButton", "Submit button"),
      text("heading", "Contact heading"),
      area("description", "Contact description"),
      text("emailCard", "Email card title"),
      text("callCard", "Phone card title"),
      text("whatsappButton", "WhatsApp button"),
      text("telegramButton", "Telegram button"),
      text("successMessage", "Message after sending"),
      text("errorMessage", "Message when sending fails"),
    ],
  },
  footer: {
    label: "Call to action and footer",
    locked: true,
    note: "Menu links are under Navigation. Social links and copyright are under Website settings.",
    fields: [
      text("heading", "Call to action heading"),
      text("text", "Call to action text"),
      text("portalButton", "Student portal button"),
      text("timetableButton", "Timetable button"),
      image("image", "Call to action photo"),
      text("navigationHeading", "Menu column heading"),
      text("socialsHeading", "Social links column heading"),
      text("featuresHeading", "Features column heading"),
      area("newsletter", "Newsletter text"),
      text("newsletterPlaceholder", "Newsletter email field"),
      text("newsletterButton", "Newsletter button"),
      text("newsletterSuccess", "Message after subscribing"),
      text("newsletterError", "Message when subscribing fails"),
    ],
  },
  galleryPage: {
    label: "Photo gallery",
    fields: [
      text("gallery", "Small heading"),
      text("title", "Main heading"),
      area("description", "Description"),
      text("back", "Back button"),
      text("inspiringMoments", "Text card heading", { help: PHONE_NOTE }),
      list("photos", "Photos", "Photo", [
        image("image", "Photo", { required: true }),
        ...cropFields,
        bool("phoneOnly", "Show on phones and tablets only"),
      ], { min: 1, max: 200 }),
    ],
  },
  richText: {
    label: "Text and image",
    addable: true,
    fields: [
      text("eyebrow", "Small heading"),
      text("title", "Main heading", { required: true }),
      area("body", "Text"),
      image("image", "Image"),
      select("layout", "Layout", [
        { value: "below", label: "Image below the text" },
        { value: "right", label: "Image on the right" },
        { value: "left", label: "Image on the left" },
      ], { default: "below" }),
      text("button", "Button text"),
      link("buttonUrl", "Button link"),
    ],
  },
};

const siteSettings = [
  plain("siteName", "Website name", { required: true, group: "Brand" }),
  text("loadingText", "Loading text", { group: "Brand" }),
  image("logo", "Logo", { group: "Brand" }),
  image("footerLogo", "Footer logo", { group: "Brand" }),
  image("favicon", "Browser tab icon", { group: "Brand" }),
  text("headerPortalButton", "Header button text", { group: "Student portal" }),
  link("portalUrl", "Student portal link", { group: "Student portal", help: "Used by every Student Portal button" }),
  plain("email", "Contact email", { group: "Contact details", format: "email" }),
  list("phones", "Phone numbers", "Phone number", [plain("number", "Number", { required: true })], { max: 6, group: "Contact details" }),
  link("whatsappUrl", "WhatsApp link", { group: "Contact details" }),
  link("telegramUrl", "Telegram link", { group: "Contact details" }),
  list("socials", "Social media links", "Link", [
    text("label", "Name", { required: true }),
    link("url", "Link", { required: true }),
  ], { max: 10, group: "Social media" }),
  text("copyright", "Copyright text", { group: "Footer line" }),
  plain("creditName", "Credit name", { group: "Footer line" }),
  link("creditUrl", "Credit link", { group: "Footer line" }),
  text("copyrightEnd", "Text after the credit", { group: "Footer line" }),
];

const systemSettings = [
  plain("contactRecipient", "Send contact form and newsletter messages to", { required: true, format: "email" }),
  number("sessionHours", "Sign administrators out after (hours)", { min: 1, max: 168, default: 12 }),
];

const seoFields = [
  plain("title", "Page title", { required: true, max: 120, help: "Shown in the browser tab and in search results. About 60 characters fit." }),
  plain("description", "Description", { multiline: true, max: 500, help: "Shown under the title in search results. About 160 characters fit." }),
  plain("keywords", "Keywords", { multiline: true, max: 1000 }),
  plain("ogTitle", "Sharing title", { max: 120, help: "Used on Facebook, WhatsApp and others. Leave empty to use the page title." }),
  plain("ogDescription", "Sharing description", { multiline: true, max: 500, help: "Leave empty to use the description." }),
  image("ogImage", "Sharing image"),
  bool("noindex", "Hide this page from search engines"),
];

const locationFields = [
  text("name", "Institute name", { required: true }),
  text("address", "Address"),
  plain("mapUrl", "Google Maps embed link", {
    format: "map", max: 2000,
    help: "In Google Maps choose Share, Embed a map, then paste the code here. Leave empty for online classes.",
  }),
  image("image", "Photo"),
  bool("visible", "Show on the website", { default: true }),
];

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const classFields = [
  text("category", "Class type", { required: true, help: "For example Theory, Paper Class or Paper Writing" }),
  plain("year", "Exam year", { max: 20 }),
  select("medium", "Medium", [{ value: "sinhala", label: "Sinhala" }, { value: "english", label: "English" }], { default: "sinhala" }),
  select("day", "Day", [{ value: "", label: "No fixed day" }, ...DAYS.map((d) => ({ value: d, label: d }))], { default: "" }),
  plain("date", "Date", { format: "date", help: "Only for a one-time class. Leave empty for weekly classes." }),
  plain("startTime", "Starts at", { format: "time", required: true }),
  plain("endTime", "Ends at", { format: "time", required: true }),
  area("description", "Note", { help: "Optional, shown under the class" }),
  bool("visible", "Show on the website", { default: true }),
];

const postFields = [
  select("kind", "Where it appears", [
    { value: "announcement", label: "Announcements" },
    { value: "highlight", label: "Highlights carousel" },
  ], { default: "announcement" }),
  text("title", "Title", { required: true }),
  area("body", "Text"),
  image("image", "Featured image"),
  bool("showText", "Show the title and text with the image", { default: true, help: "Turn off when the image already contains all the wording" }),
];

const navFields = [
  text("label", "Label", { required: true }),
  link("url", "Link", { required: true }),
  bool("newTab", "Open in a new tab"),
  bool("visible", "Show on the website", { default: true }),
];

const PERMISSIONS = [
  { key: "content", label: "Edit pages and content" },
  { key: "publish", label: "Publish and unpublish" },
  { key: "timetable", label: "Manage the timetable" },
  { key: "posts", label: "Manage posts and announcements" },
  { key: "media", label: "Upload and manage media" },
  { key: "navigation", label: "Manage navigation" },
  { key: "seo", label: "Manage SEO" },
  { key: "settings", label: "Manage website settings" },
];
const CONTENT_ADMIN_DEFAULTS = PERMISSIONS.map((p) => p.key).filter((k) => k !== "settings");

module.exports = {
  sectionTypes, siteSettings, systemSettings, seoFields, locationFields, classFields, postFields, navFields,
  DAYS, PERMISSIONS, CONTENT_ADMIN_DEFAULTS,
};
