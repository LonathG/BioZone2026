// The website's original content, imported once into an empty database.
// Files are named here and replaced by media library ids during the import.
const about = require("./content/AboutUsContent");
const contact = require("./content/ContactUsContent");
const faq = require("./content/FAQContent");
const map = require("./content/MapContent");
const ads = require("./content/advertisementContent");
const classes = require("./content/classdata");
const footer = require("./content/footerContent");
const gallery = require("./content/galleryContent");
const landing = require("./content/landingContent");
const nav = require("./content/navigationContent");
const splash = require("./content/splashScreenContent");
const video = require("./content/videoContent");

const tidy = (s) => (s || "").split("\n").map((l) => l.trim()).join("\n").trim();
const L = (en, si) => ({ en: tidy(en), si: tidy(si) });
// The same key from both languages of one content file
const from = (c) => (key) => L(c.en[key], c.si[key]);
const both = (s) => L(s, s);

const a = from(about);
const g = from(gallery);
const l = from(landing);
const f = from(footer);
const m = from(map);
const ad = from(ads);
const v = from(video);

// [file, crop, offset] in the order of the original desktop layout
const galleryPhotos = [
  ["1.jpg", "top", 20], ["8.jpg"], ["4.jpg"], ["3.jpg"], ["2.jpeg"], ["4.jpg", "top", 80], ["2.jpeg"],
  ["5.jpg", "top", 96], ["6.jpg", "top", 0], ["7.jpg"], ["10.jpg"], ["11.jpg"], ["12.jpg"], ["13.jpg"],
  ["14.jpg", "top", 20], ["30.jpg"], ["16.jpg"], ["17.jpg", "top", 40], ["18.jpg"], ["19.jpg", "top", 0], ["20.jpg"],
  ["21.jpg", "top", 96], ["26.jpg", "top", 112], ["23.jpg"], ["24.jpg"], ["22.jpg"], ["2.jpeg"], ["27.jpg", "top", 144],
  ["28.jpg", "top", 20], ["29.jpg"], ["15.jpg"], ["31.jpg"], ["32.jpg"], ["33.jpg", "bottom", 80], ["34.jpg"],
  ["35.jpg", "top", 96], ["36.jpg"], ["37.jpg", "top", 0], ["38.jpg"],
  ["39.jpg", "top", 0], ["40.jpg"], ["41.jpg"],
].map(([image, crop = "fill", offset = 0]) => ({ image, crop, offset, phoneOnly: false }));
// Two photos were only ever part of the phone layout.
for (const image of ["9.jpg", "25.jpg"]) galleryPhotos.push({ image, crop: "fill", offset: 0, phoneOnly: true });

const sections = [
  {
    page: "splash", key: "splash", type: "splash", name: "Language selection",
    content: { selectLanguage: L(splash.en.selectLanguage, splash.si.selectLanguage), background: "bg-plexus.png", englishLabel: "English", sinhalaLabel: "සිංහල" },
  },
  {
    page: "home", key: "hero", type: "hero", name: "Hero",
    content: {
      conducting: l("conducting"), title: l("title"), description: l("description"),
      portalButton: l("onlineStudentPortal"), timetableButton: l("viewTimetables"),
      experienceNumber: "+10", experience: l("experience"),
      institutesNumber: "+4", institutes: l("institutes"), institutesDescription: l("institutesDescription"),
      startJourney: l("startJourney"),
      portrait: "Portrait2.png", cardImage: "img-bg.png", shape: "Vector.png", background: "bg-plexus.png",
    },
  },
  {
    page: "home", key: "accolades", type: "videos", name: "Accolades",
    content: {
      title: v("title"), subtitle: v("subtitle"), description: v("description"),
      videos: ["vid1.mp4", "vid2.mp4", "vid3.mp4"].map((file) => ({ video: file })),
    },
  },
  {
    page: "home", key: "announcements", type: "announcements", name: "Announcements",
    content: { eyebrow: L("Announcements", "දැනුම්දීම"), title: L("Our New Announcement", "අපගේ නව දැනුම්දීම"), limit: 3 },
  },
  {
    page: "home", key: "locations", type: "locations", name: "Locations and timetable",
    content: { title: m("title"), subtitle: m("subtitle"), description: m("description"), viewTimetable: m("viewTimetable"), footerNote: m("footerNote") },
  },
  {
    page: "home", key: "gallery", type: "galleryPreview", name: "Gallery preview",
    content: {
      gallery: g("gallery"), title: g("chatToTeam"), description: g("witness"), inspiringMoments: g("inspiringMoments"),
      journeyNumber: 10, completedJourney: g("completedJourney"),
      feedbackNumber: 800, positiveFeedback: g("positiveFeedback"),
      viewsNumber: 134, galleryView: g("galleryView"),
      usersNumber: 321, registeredUsers: g("resgisteduser"),
      loadMore: g("Loadmore"),
      photos: ["066.jpg", "12.jpg", "16.jpg", "20.jpg", "15.jpg", "31.jpg", "33.jpg", "37.jpg", "9.jpg"].map((image) => ({ image })),
    },
  },
  {
    page: "home", key: "faq", type: "faq", name: "Questions and answers",
    content: {
      support: L(faq.en.support, faq.si.support), title: L(faq.en.title, faq.si.title), description: L(faq.en.description, faq.si.description),
      questions: faq.en.questions.map((q, i) => ({ q: L(q.q, faq.si.questions[i].q), a: L(q.a, faq.si.questions[i].a) })),
    },
  },
  {
    page: "home", key: "about", type: "about", name: "About",
    content: {
      topic: a("topic"), title1: a("title1"), title2: L("Biology and", "සහ"), title3: a("title3"), title4: a("title4"),
      description1: a("description1"), description3: a("description3"), description4: a("description4"),
      description5: a("description5"), description6: a("description6"),
    },
  },
  {
    page: "home", key: "highlights", type: "highlights", name: "Highlights",
    content: { highlights: ad("highlights"), title: ad("title"), description: ad("description") },
  },
  {
    page: "home", key: "contact", type: "contact", name: "Contact",
    content: {
      // The page used to put the Latin name in front of the Sinhala text.
      intro: L(contact.en.intro, `BioZone ${contact.si.intro}`),
      nameLabel: L(contact.en.labels.name, contact.si.labels.name),
      emailLabel: L(contact.en.labels.email, contact.si.labels.email),
      subjectLabel: L(contact.en.labels.subject, contact.si.labels.subject),
      messageLabel: L(contact.en.labels.message, contact.si.labels.message),
      clearButton: L(contact.en.buttons.clear, contact.si.buttons.clear),
      submitButton: L(contact.en.buttons.submit, contact.si.buttons.submit),
      heading: L(contact.en.getInTouch, contact.si.getInTouch),
      description: L(contact.en.description, contact.si.description),
      emailCard: L(contact.en.contactMethods.email, contact.si.contactMethods.email),
      callCard: L(contact.en.contactMethods.call, contact.si.contactMethods.call),
      whatsappButton: L(contact.en.actionButtons.whatsapp, contact.si.actionButtons.whatsapp),
      telegramButton: L(contact.en.actionButtons.telegram, contact.si.actionButtons.telegram),
      successMessage: both("Email sent successfully!"),
      errorMessage: both("An error occurred. Please try again later."),
    },
  },
  {
    page: "home", key: "footer", type: "footer", name: "Call to action and footer",
    content: {
      heading: L(footer.en.readyToElevate, `${footer.si.readyToElevate}?`),
      text: L(footer.en.startJourney, `${footer.si.startJourney}!`),
      portalButton: f("onlineStudentPortal"), timetableButton: f("viewTimetables"), image: "077.jpg",
      navigationHeading: f("navigation"), socialsHeading: f("socials"), featuresHeading: f("features"),
      newsletter: f("newsletter"), newsletterPlaceholder: f("enterEmail"), newsletterButton: f("submit"),
      newsletterSuccess: both("Thank you for subscribing!"),
      newsletterError: both("An error occurred. Please try again later."),
    },
  },
  {
    page: "gallery", key: "gallery-page", type: "galleryPage", name: "Photo gallery",
    content: { gallery: g("gallery"), title: g("chatToTeam"), description: g("witness"), back: g("backto"), inspiringMoments: g("inspiringMoments"), photos: galleryPhotos },
  },
];

const seo = {
  title: "Biozone - Dr.Charitha Munasinghe",
  description:
    "Join Dr. Charitha Munasinghe's expert-led biology classes in Sri Lanka. English and Sinhala medium Advanced Level Biology classes offered in Colombo, Ratnapura, Nugegoda, and the Western Province. Providing high-quality A/L biology education for academic excellence.",
  keywords:
    "Charitha Munasinghe, Charitha Munasinha, Dr Charitha Munasinghe, Biozone, Biology class, English biology class, Biology class Sri Lanka, Biology class Colombo, Biology class Rathnapura, Biology class Nugegoda, A/L class, Advanced level biology class, best biology class, Weston province, English medium, Sinhala medium",
  ogTitle: "", ogDescription: "", ogImage: "077.jpg", noindex: false,
};
const pages = [
  { slug: "splash", path: "/", name: "Language selection", seo },
  { slug: "home", path: "/home", name: "Home", seo },
  { slug: "gallery", path: "/gallery", name: "Gallery", seo },
];

const to24h = (time) => {
  const [, h, min, half] = time.match(/^(\d+):(\d+) (AM|PM)$/);
  return `${String((Number(h) % 12) + (half === "PM" ? 12 : 0)).padStart(2, "0")}:${min}`;
};
const locationPhotos = ["066.jpg", "35.jpg", "5.jpg", "4.jpg"];
const locations = classes.en.map((en, i) => ({
  name: L(en.locationName, classes.si[i].locationName),
  address: L(en.address, classes.si[i].address),
  mapUrl: en.addressLink === "#" ? "" : en.addressLink,
  image: locationPhotos[i],
  // Times come from the English list. Two Sinhala entries at Kirulapone disagreed.
  classes: en.classes.map((c, j) => {
    const [startTime, endTime] = c.time.split(" - ").map(to24h);
    return {
      category: L(c.classtype, classes.si[i].classes[j].classtype),
      year: c.year, medium: c.medium === "E" ? "english" : "sinhala", day: c.day, date: "", startTime, endTime, description: L("", ""),
    };
  }),
}));

const navItems = [
  ...["#hero", "#locations", "#gallery", "#contact"].map((url, i) => ({ menu: "header", url, label: L(nav.en.navLinks[i], nav.si.navLinks[i]) })),
  ...["#hero", "#gallery", "#locations", "#contact"].map((url, i) => ({ menu: "footer", url, label: L(footer.en.navLinks[i], footer.si.navLinks[i]) })),
  ...[
    "#locations",
    "#locations",
    "https://klnaclk-my.sharepoint.com/:f:/g/personal/yashodh-ec20066_stu_kln_ac_lk/EnJoMtny3zNEhKQP5H5ds5EBjE5DJT-hi-mH_0MBSQxT8w?e=mHz7bl",
  ].map((url, i) => ({ menu: "features", url, newTab: url.startsWith("https"), label: L(footer.en.featureLinks[i], footer.si.featureLinks[i]) })),
];

const site = {
  siteName: "BIOZONE",
  loadingText: both("Loading..."),
  logo: "BioZoneLogo.png", footerLogo: "Logo.png", favicon: "BioZoneLogo.png",
  headerPortalButton: L(nav.en.onlineStudentPortal, nav.si.onlineStudentPortal),
  portalUrl: "https://charithamunasinghe.com/login",
  email: "info@charithamunasinghe.lk",
  phones: ["+94 77 721 9676", "+94 77 759 0796", "+94 71 695 4387"].map((number) => ({ number })),
  whatsappUrl: "https://api.whatsapp.com/send/?phone=94777219676&text=Hello+Biozone&type=phone_number&app_absent=0",
  telegramUrl: "https://t.me/+94777219676",
  socials: [
    "https://web.facebook.com/p/DrCharitha-Munasinghe-100064107070329/",
    "https://www.instagram.com/dr.charithamunasinghe/?hl=en",
    "https://www.youtube.com/@dr.charithamunasinghe2336",
    "https://www.tiktok.com/@dr.charitha_munasinghe",
  ].map((url, i) => ({ url, label: L(footer.en.socialLinks[i], footer.si.socialLinks[i]) })),
  copyright: both("© 2025 BioZone by Charitha Munasinghe. Developed by"),
  creditName: "Webminds",
  creditUrl: "https://webmindsdesigns.com/",
  copyrightEnd: both(". All rights reserved."),
};

const system = { contactRecipient: "info@charithamunasinghe.lk", sessionHours: 12 };

const posts = [
  {
    kind: "announcement", title: L("New classes", ""), body: L("", ""), image: "NewClasses.jpeg",
    showText: false, status: "published", publishAt: new Date("2026-02-18T15:35:29Z"),
  },
];

module.exports = { sections, pages, locations, navItems, site, system, posts };
