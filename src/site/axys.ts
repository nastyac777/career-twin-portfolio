/**
 * RedSail / AXYS case study, copied from
 * https://www.nastyacranley.com/axys-systems.html on November 22, 2026.
 * Wording is the published page. Image alt text is added because every
 * source image was labeled "Picture".
 */
export type Mark = { text: string; bold?: boolean };

export type ListItem = { runs: Mark[]; children?: ListItem[] };

export type AxysNode =
  | { type: "image"; src: string; alt: string; fit: "natural" | "full" }
  | { type: "video"; src: string; title: string }
  | { type: "heading"; runs: Mark[]; page?: boolean }
  | { type: "prose"; runs: Mark[] }
  | { type: "list"; items: ListItem[] };

export const axysNodes: AxysNode[] = [
  {
    type: "image",
    src: "/images/axys/logo.png",
    alt: "RedSail Technologies",
    fit: "natural",
  },
  {
    type: "heading",
    page: true,
    runs: [
      { text: "AXYS" },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "LONG TERM CARE PHARMACY\nMANAGEMENT SOFTWARE" },
    ],
  },
  {
    type: "video",
    src: "https://www.youtube.com/embed/8DDc6MjmW4w?wmode=opaque",
    title: "YouTube video",
  },
  {
    type: "heading",
    runs: [
      { text: "Building the Knowledge System Behind \nLTC Pharmacy Platform." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "AXYS is a long-term-care pharmacy management platform spanning hundreds of interconnected workflows and screens. I joined early in development and helped create the structure that allowed the product to scale: understanding pharmacy workflows, defining information architecture and interaction patterns, documenting system behavior, and building reusable tools that product and engineering teams could use consistently. " },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "My work connected domain knowledge, user research, product requirements, design standards, and implementation guidance into a shared system for building the product." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "Working Across Domains", bold: true },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "I worked across several parts of AXYS simultaneously, which helped me see where workflows, requirements, and decisions connected across the product." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "I used collaborative sessions and one-on-one work with Product Analysts to surface domain knowledge, align on complex problems, and translate that understanding into structured workflows, mockups, and interaction requirements." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "For areas like billing and prescription processing, this was especially important because the logic crossed multiple roles and functions. My job was often to connect those pieces and make them clear enough for Product, Development, and QA to work from the same understanding." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "Case Study #1", bold: true },
    ],
  },
  {
    type: "heading",
    runs: [
      { text: "INFORMATION ARCHITECTURE" },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "Organized a 300+ page pharmacy platform into a coherent system of workflows, page types, relationships, and navigation patterns through research, flow analysis, and collaborative design." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "Made the content easier to find, personalize, and extend—supporting different user roles, reducing navigation clutter, and creating a scalable foundation for continued product growth." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "Case Study #2", bold: true },
    ],
  },
  {
    type: "heading",
    runs: [
      { text: "ENABLEMENT ECOSYSTEM" },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "Built an interconnected documentation and design-governance ecosystem across Confluence, UXPin, component libraries, specifications, handoff, icon management, and reusable standards." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "Enabled teams to build more independently and consistently, reduced repeated design decisions, improved communication between product and development, and established a reusable system that could scale beyond AXYS." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "Case Study #1", bold: true },
    ],
  },
  {
    type: "heading",
    runs: [
      { text: "Information Architecture for a 300+ Page Pharmacy Platform" },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "AXYS served multiple pharmacy roles with very different responsibilities, workflows, and information needs. As the product grew, a fixed navigation model could not support the depth of the system, frequent multitasking, or future expansion.\nI combined field research, workflow analysis, card sorting, page-pattern analysis, collaborative design, prototyping, and usability testing to create a scalable information architecture and navigation model." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "1. Research & Team Alignment", bold: true },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "My goal from the start was to make user and domain knowledge shared, not siloed. I brought research findings, workflow analysis, and usability evidence back to the team and used collaborative mapping sessions so people with different levels of pharmacy experience could contribute, challenge assumptions, understand each other’s areas, and build a shared picture of the workflows we were designing for." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "The outcome was stronger alignment across the team and a shared understanding of users, workflows, pain points, and dependencies before structural decisions were made.", bold: true },
    ],
  },
  {
    type: "image",
    src: "/images/axys/research.png",
    alt: "Research board with a legend for role and responsibilities, goals, tasks, pain points, happy moments, and opportunities, beside a pharmacist day-in-the-life workflow.",
    fit: "natural",
  },
  {
    type: "prose",
    runs: [
      { text: "2. Structuring System", bold: true },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "Outcome:", bold: true },
      { text: " Established a consistent foundation for organizing and extending 300+ pages, giving the team a shared model for where features belonged, how pages related, and how the system could grow without becoming fragmented." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "MENTAL MAPPING\nCard-sorting", bold: true },
    ],
  },
  {
    type: "list",
    items: [
      {
        runs: [
          { text: "Analyzed Features" },
        ],
      },
      {
        runs: [
          { text: "Defined Initial Categories" },
        ],
      },
      {
        runs: [
          { text: "Ran hybrid card-sorting survey" },
        ],
      },
    ],
  },
  {
    type: "image",
    src: "/images/axys/card-sort.png",
    alt: "Diagram of cards being grouped, with a pointer placing one card into a column.",
    fit: "natural",
  },
  {
    type: "prose",
    runs: [
      { text: "PAGE TYPES & PATTERNS\nStructuring the System", bold: true },
    ],
  },
  {
    type: "list",
    items: [
      {
        runs: [
          { text: "Defined page types: search tables, forms and tasks, read views, overlays, etc" },
        ],
      },
      {
        runs: [
          { text: "High-level patterns: action buttons; navigation progress" },
        ],
      },
    ],
  },
  {
    type: "image",
    src: "/images/axys/page-types.png",
    alt: "Diagram of two page patterns, a search table and a form.",
    fit: "natural",
  },
  {
    type: "prose",
    runs: [
      { text: "NAVIGATION HIERARCHY\nDefining Relationships & Depth", bold: true },
    ],
  },
  {
    type: "list",
    items: [
      {
        runs: [
          { text: "Page relationships and tiers" },
        ],
      },
      {
        runs: [
          { text: "Non-traditional hierarchy: each page is an independent space" },
        ],
        children: [
          {
            runs: [
              { text: "opened via menu" },
            ],
          },
          {
            runs: [
              { text: "through other pages" },
            ],
          },
        ],
      },
    ],
  },
  {
    type: "image",
    src: "/images/axys/hierarchy.png",
    alt: "Diagram of a page hierarchy with a parent page and two levels of child pages.",
    fit: "natural",
  },
  {
    type: "prose",
    runs: [
      { text: "3. Ideating and Building", bold: true },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "We explored multiple navigation models through wireframes and iterative usability testing with different pharmacy roles, comparing trade-offs in scalability, findability, and support for complex workflows before selecting the final approach." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "VERTICAL SIDE MENU", bold: true },
      { text: "\nFailed scalability test, unsuitable for diverse tasks,\ndeep nesting." },
    ],
  },
  {
    type: "image",
    src: "/images/axys/nav-vertical.png",
    alt: "Sketch of a vertical side menu, labeled vertical menu and baked-in shortcuts, marked with an X.",
    fit: "full",
  },
  {
    type: "prose",
    runs: [
      { text: "FLYOUT HORIZONTAL MENU ", bold: true },
      { text: "\nRestricted future expansion; users found it cluttered." },
    ],
  },
  {
    type: "image",
    src: "/images/axys/nav-flyout.png",
    alt: "Sketch of a fly-out menu with pins, pinned shortcuts, and pinned tasks, marked with an X.",
    fit: "full",
  },
  {
    type: "prose",
    runs: [
      { text: "FINAL RESULT: A TAB-STYLE UI CONTROL AND OVERLAY MENU:", bold: true },
    ],
  },
  {
    type: "list",
    items: [
      {
        runs: [
          { text: "Made the full AXYS product structure visible in one place" },
        ],
      },
      {
        runs: [
          { text: "Allowed different pharmacy roles to tailor the workspace to what was relevant to them" },
        ],
      },
      {
        runs: [
          { text: "Reduced constraints created by fixed sidebar navigation and deep nesting" },
        ],
      },
      {
        runs: [
          { text: "Created a scalable structural foundation that could accommodate any number of pages, workflows, and future functionality." },
        ],
      },
      {
        runs: [
          { text: "User testing showed improved scanning and findability, while feedback from new users indicated easier onboarding." },
        ],
      },
    ],
  },
  {
    type: "image",
    src: "/images/axys/nav-final.png",
    alt: "Sketch of a mega-menu with pinned shortcuts, and a second view of that menu opened, marked with a check.",
    fit: "full",
  },
  {
    type: "prose",
    runs: [
      { text: "Case Study #2" },
    ],
  },
  {
    type: "heading",
    runs: [
      { text: "Building a Product Enablement Ecosystem" },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "Once the information architecture was established, I wanted to make consistent UX repeatable without requiring a UX designer to define every screen. I translated UX principles, interaction patterns, and design decisions into reusable rules, components, documentation, and developer-ready UI patterns. Product Analysts could then turn requirements into mockups using established patterns, while specifications stayed focused on business logic and behavior." },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "KEY FEATURES", bold: true },
    ],
  },
  {
    type: "list",
    items: [
      {
        runs: [
          { text: "UXPin component library", bold: true },
          { text: " — reusable interactive patterns for Product Analysts" },
        ],
      },
      {
        runs: [
          { text: "UX guidelines & interaction rules", bold: true },
          { text: " — embedded UX standards and best practices" },
        ],
      },
      {
        runs: [
          { text: "Confluence documentation", bold: true },
          { text: " — centralized patterns, workflows, standards, and guidance" },
        ],
      },
      {
        runs: [
          { text: "Icon library & governance", bold: true },
          { text: " — consistent visual language across the product" },
        ],
      },
      {
        runs: [
          { text: "Developer UI library", bold: true },
          { text: " — reusable coded patterns aligned with UX components" },
        ],
      },
      {
        runs: [
          { text: "Specifications & handoff", bold: true },
          { text: " — UI handled through established patterns so feature specs could focus on logic and behavior" },
        ],
      },
    ],
  },
  {
    type: "prose",
    runs: [
      { text: "UXPIN DESIGN SYSTEM:\n", bold: true },
      { text: "Integrated design system in UXPin for real-time prototyping and iteration." },
    ],
  },
  {
    type: "image",
    src: "/images/axys/uxpin-1.png",
    alt: "UXPin canvas for an Rx Entry screen, with an Rx Details form, a contacts table, and notes titled Warnings to Acknowledge and Errors to Acknowledge.",
    fit: "full",
  },
  {
    type: "image",
    src: "/images/axys/icons.png",
    alt: "RedSail icon library page showing labeled icons, including pharmacy, prescriber, drug, and claims.",
    fit: "full",
  },
  {
    type: "image",
    src: "/images/axys/uxpin-2.png",
    alt: "RedSail component page showing phone number, date, time, and select field examples.",
    fit: "full",
  },
  {
    type: "prose",
    runs: [
      { text: "GUIDELINES & PATTERNS: \n", bold: true },
      { text: "Documentation of guidelines, patterns, component behaviors, and rules." },
    ],
  },
  {
    type: "image",
    src: "/images/axys/confluence-1.png",
    alt: "Confluence page titled NextGen Design System, Form Layout, on distributing columns in cards.",
    fit: "full",
  },
  {
    type: "image",
    src: "/images/axys/confluence-2.png",
    alt: "Confluence page titled NextGen Design System, Basic Grid, describing large and small grids.",
    fit: "full",
  },
  {
    type: "image",
    src: "/images/axys/confluence-3.png",
    alt: "Confluence page titled NextGen Design System, Dropdown Listbox, with listbox examples and an empty state.",
    fit: "full",
  },
  {
    type: "prose",
    runs: [
      { text: "DEVLEOPER'S DESIGN SYSTEM: \n", bold: true },
      { text: "Interactive components with code snippets, showing how they should look and work." },
    ],
  },
  {
    type: "image",
    src: "/images/axys/developer-1.png",
    alt: "RedSail component library page, Input Fields, with field examples and code snippets.",
    fit: "full",
  },
  {
    type: "image",
    src: "/images/axys/developer-2.png",
    alt: "RedSail component library page, Drag and Drop example, with a small grid and a code snippet.",
    fit: "full",
  },
  {
    type: "image",
    src: "/images/axys/developer-3.png",
    alt: "RedSail component library page showing collapsible sections and a code snippet.",
    fit: "full",
  },
  {
    type: "prose",
    runs: [
      { text: "EXAMPLE:\n", bold: true },
      { text: "A Product Analyst created this screen using the established components, patterns, and guidance—demonstrating that the system could support consistent interface design without requiring direct UX involvement in every screen." },
    ],
  },
  {
    type: "image",
    src: "/images/axys/example-screen.png",
    alt: "RedSail AXYS screen for an item record, with a side navigation list and a general information form.",
    fit: "full",
  },
  {
    type: "prose",
    runs: [
      { text: "IMPACT OF THE DESIGN SYSTEM", bold: true },
      { text: "\nProduct Analysts could translate feature requirements into consistent mockups using established UX patterns, while developers worked from aligned coded components and specifications focused more on business logic and behavior. This reduced UI inconsistency, improved communication across Product and Development, and made the approach reusable beyond AXYS." },
    ],
  },
];

function runsText(runs: Mark[]): string {
  return runs.map((run) => run.text).join("");
}

function itemsText(items: ListItem[]): string[] {
  const lines: string[] = [];
  for (const item of items) {
    lines.push(runsText(item.runs));
    if (item.children) lines.push(...itemsText(item.children));
  }
  return lines;
}

/** Visible case-study wording, without the video or image descriptions. */
export function axysWording(): string {
  const parts: string[] = [];
  for (const node of axysNodes) {
    if (node.type === "heading" || node.type === "prose") parts.push(runsText(node.runs));
    if (node.type === "list") parts.push(itemsText(node.items).join("\n"));
  }
  return parts.join("\n\n") + "\n";
}
