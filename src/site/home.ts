/**
 * Homepage content for C2.1. Approved claim sentences are copied from the
 * loaded public bundle. New positioning is marked for owner review and is
 * not a claim. The work-card bodies stay as written here. Each card links
 * to its case-study page.
 */

export type ReviewState = "proposed" | "approved-claim" | "existing-quotation";

export interface ReviewedLine {
  id: string;
  state: ReviewState;
  text: string;
}

export const hero = {
  display: "Knowledge & Systems Design",
  topics: "Information Architecture · Systems Thinking · Enablement · AI Orchestration",
};

/** Wording that is not an approved claim and needs Nastya's editorial review. */
export const editorialReview: ReviewedLine[] = [
  { id: "hero-display", state: "proposed", text: hero.display },
  { id: "hero-topics", state: "proposed", text: hero.topics },
  {
    id: "work-seagen-title",
    state: "proposed",
    text: "Solving Report Chaos in Cancer Research",
  },
  { id: "work-axys-title", state: "proposed", text: "Knowledge System for LTC Pharmacy Platform" },
  {
    id: "contact-lead",
    state: "proposed",
    text: "Email is the way to reach me. This page does not collect or send a message.",
  },
  { id: "heading-work", state: "proposed", text: "Selected Work" },
  { id: "heading-capabilities", state: "proposed", text: "My Core Principles" },
  { id: "heading-contact", state: "proposed", text: "Email me" },
];

export interface WorkCard {
  id: string;
  plannedRoute: string;
  logo: string;
  logoAlt: string;
  title: string;
  body: string;
  topics: string;
  href: string | null;
  pending: string | null;
}

export const work: WorkCard[] = [
  {
    id: "seagen",
    plannedRoute: "/work/seagen",
    logo: "/images/seagen-logo.png",
    logoAlt: "Seagen",
    title: "Solving Report Chaos in Cancer Research",
    body: "Built a scalable self-serve reporting system for 1,000+ Power BI reports",
    topics: "Documentation • Research • Data Visualization • Design System • Enablement",
    href: "/work/seagen",
    pending: null,
  },
  {
    id: "axys",
    plannedRoute: "/work/axys",
    logo: "/images/redsail-logo.png",
    logoAlt: "RedSail Technologies",
    title: "Knowledge System for LTC Pharmacy Platform",
    body: "Translated pharmacy domain expertise into structured systems that product and engineering teams could build on.",
    topics: "Informational Architecture • User Enablement System • Documentation • Governance",
    href: "/work/axys",
    pending: null,
  },
];

export interface Principle {
  id: string;
  title: string;
  text: string;
}

export const principles: Principle[] = [
  {
    id: "documentation",
    title: "Documentation and knowledge",
    text: "Every system needs a source of truth that teams and AI can build on.",
  },
  {
    id: "enablement",
    title: "Team enablement",
    text: "The goal is teams that can work without me in the room.",
  },
  {
    id: "structure",
    title: "Structured over improvised",
    text: "Decisions documented become assets. Decisions undocumented become debt.",
  },
];

/** IBM badge. Credly URL supplied by Nastya on November 22, 2026. */
export const IBM_CERTIFICATE_URL =
  "https://www.credly.com/badges/299a8441-6de5-4e1d-84a8-7a097de058a2/public_url";

export const certifications = [
  {
    id: "nng",
    name: "Nielsen Norman Group, UX Certified Master",
    href: "https://www.nastyacranley.com/uploads/1/4/8/0/148035542/nng-ux-master-certificate-cranley__2__1.pdf",
    image: "/images/certs/nng-ux-master.png",
  },
  {
    id: "aipmm",
    name: "AIPMM Certified Digital Product Manager",
    href: "https://certificates.aipmm.com/d8fe47dc-04df-40cd-a22a-340e945877cc#gs.8xnhl2",
    image: "/images/certs/aipmm-product-manager.png",
  },
  {
    id: "luma",
    name: "LUMA Institute Certified Practitioner",
    href: "https://www.nastyacranley.com/uploads/1/4/8/0/148035542/certificateluma.pdf",
    image: "/images/certs/luma-practitioner.png",
  },
  {
    id: "google-analytics",
    name: "Google Data Analytics Certificate, Coursera",
    href: "https://www.credly.com/badges/6557488d-04e8-4d94-b81e-f2dc5038cd78",
    image: "/images/certs/google-data-analytics.png",
  },
  {
    id: "google-bi",
    name: "Google Business Intelligence Certificate, Coursera",
    href: "https://www.credly.com/badges/35f50e5c-b0e0-40c7-8100-25fe1680765c/public_url",
    image: "/images/certs/google-business-intelligence.png",
  },
  {
    id: "google-pm",
    name: "Google Project Management Certificate, Coursera",
    href: "https://www.credly.com/badges/f1c453ee-46dd-48ab-80dc-eb78d1e8f970/public_url",
    image: "/images/certs/google-project-management.png",
  },
  {
    id: "ibm",
    name: "IBM AI Developer Professional Certificate, Powered by Coursera",
    href: IBM_CERTIFICATE_URL,
    image: "/images/certs/ibm-ai-developer.png",
  },
] as const;

export const testimonials = [
  {
    name: "Ev Kara",
    image: "/images/people/ev-kara.png",
    role: "Former manager, UX Director, Seagen",
    quote:
      "I had the pleasure of having Nastya Cranley on my team at Seagen over the last year. She's been patient and flexible, as projects and goals changed repeatedly. Her collaboration and accountability to strive for excellence in an agile context were invaluable! Nastya is adept in working iteratively, applying HCD principles when conducting research to understand requirements, business goals as well as producing great designs that reflect the insights learned. All the while, Nastya proactively helped the broader team set priorities, facilitate decisions and meet deadlines. I hope that I am fortunate enough to work with Nastya again!",
  },
  {
    name: "Judith Baker",
    image: "/images/people/judith-baker.png",
    role: "Former colleague, Sr Product Analyst, RedSail Technologies",
    quote:
      "Working with Nastya made it exciting to go to the office. Nastya is dedicated to understanding user needs and brings the user into the center of the design process. She has the ability to translate complex requirements into intuitive, appealing, and engaging designs. She helps the team (remote and on-site) understand design systems and processes that helps the team move forward in their application design. She collaborates and brainstorms ideas that result in resolving complex UI/UX problems in a way that receives agreement from the entire team. I truly hope that we'll be able to work together again!",
  },
  {
    name: "Tabb Stringer",
    image: "/images/people/tabb-stringer.png",
    role: "Former manager, VP of Product, RedSail Technologies",
    quote:
      "During her tenure as Senior UX designer for AXYS, Nastya designed intuitive and engaging user experiences. Her keen eye for detail and dedication to understanding user needs were evident in every aspect of her design process. Nastya demonstrated true leadership by developing a design standard and educating others on the benefits of adopting it. Her commitment to ensuring a cohesive and seamless user experience across different platforms greatly contributed to our products' overall quality and professionalism. Nastya was also an exceptional mentor to our junior UX designers. Her guidance and support helped them develop their skills and integrate effectively into our team.",
  },
] as const;

export const contactLead =
  "Email is the way to reach me. This page does not collect or send a message.";
