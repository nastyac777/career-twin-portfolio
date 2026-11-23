/**
 * Seagen case study, copied from https://www.nastyacranley.com/seagen-new.html
 * on November 22, 2026. Wording is the published page. Image alt text is added
 * because every source image was labeled "Picture".
 */
export type CopyLine =
  | { kind: "prose"; text: string }
  | { kind: "label"; text: string }
  | { kind: "role"; title: string; rest: string }
  | { kind: "lead"; lead: string; rest: string }
  | { kind: "item"; lead: string; rest: string; emphasis?: string };

export type SeagenNode =
  | { type: "image"; src: string; alt: string; fit: "natural" | "full" }
  | { type: "heading"; text: string; page?: boolean }
  | { type: "copy"; lines: CopyLine[] };

export const seagenNodes: SeagenNode[] = [
  {
    "type": "image",
    "src": "/images/seagen/logo.png",
    "alt": "Seagen",
    "fit": "natural"
  },
  {
    "type": "heading",
    "text": "Enterprise Reporting Architecture",
    "page": true
  },
  {
    "type": "copy",
    "lines": [
      {
        "kind": "prose",
        "text": "Seagen (now part of Pfizer) relies on Power BI data to drive critical cancer research, clinical trials, and enterprise operations."
      },
      {
        "kind": "lead",
        "lead": "PROBLEM:",
        "rest": "The business requires extreme data density, but the lack of standardization made report creation inefficient and chaotic."
      },
      {
        "kind": "item",
        "lead": "Usability roadblocks:",
        "rest": "Thousands of dense reports became so difficult to parse that departments required training just to read their own data."
      },
      {
        "kind": "item",
        "lead": "Redundant effort:",
        "rest": "Analysts wasted hours on manual layout and rework instead of focusing on analytics."
      },
      {
        "kind": "item",
        "lead": "Adoption friction:",
        "rest": "Creators actively feared a design system would restrict their flexibility and limit the data density they needed."
      },
      {
        "kind": "label",
        "text": "MY ROLE:"
      },
      {
        "kind": "role",
        "title": "Systems Architect",
        "rest": ". I partnered with BI engineers, product analysts, and stakeholders to replace fragmented workflows with a centralized, governed component architecture."
      },
      {
        "kind": "label",
        "text": "OUTPUT & OUTCOME:"
      },
      {
        "kind": "prose",
        "text": "I built a flexible, self-serve component system that embraced data density rather than fighting it. It provided a structural framework that allowed analysts to build highly complex reports quickly. This eliminated manual rework, maintained the necessary density, and made the data instantly legible across the enterprise."
      }
    ]
  },
  {
    "type": "heading",
    "text": "RESEARCH & STRATEGY: HUMAN-CENTERED ARCHITECTURE",
    "page": false
  },
  {
    "type": "copy",
    "lines": [
      {
        "kind": "label",
        "text": "UNDERSTANDING THE USERS"
      },
      {
        "kind": "prose",
        "text": "For a system to work, its architecture must be built around the real people using it."
      },
      {
        "kind": "item",
        "lead": "Workflow Mapping:",
        "rest": "Shadowed report creators and end-users to map out the friction in their day-to-day workflows."
      },
      {
        "kind": "item",
        "lead": "Design Thinking:",
        "rest": "Facilitated workshops to define key personas, challenges, and workflow inefficiencies."
      },
      {
        "kind": "item",
        "lead": "Lifecycle Mapping:",
        "rest": "Mapped the entire reporting lifecycle to ensure the technical system solved actual human pain points."
      }
    ]
  },
  {
    "type": "image",
    "src": "/images/seagen/user-research.png",
    "alt": "Research boards titled Customer Service Blueprint, Report Request and Creation Diagram, Personas, and User Journey of the Report Creator (Current State).",
    "fit": "natural"
  },
  {
    "type": "copy",
    "lines": [
      {
        "kind": "label",
        "text": "THE STRATEGIC PIVOT (Aligning Business & Users)"
      },
      {
        "kind": "item",
        "lead": "Discovered a critical misalignment:",
        "rest": "Report creators and end-users had fundamentally different needs, but the old process treated them the same."
      },
      {
        "kind": "item",
        "lead": "Refocused the system:",
        "rest": "Shifted the architectural focus to empower the creators, giving them the tools to build user-friendly reports faster and more consistently.",
        "emphasis": "creators"
      },
      {
        "kind": "item",
        "lead": "Validated findings:",
        "rest": "Aligned this human-centered pivot with leadership to ensure it hit business goals."
      }
    ]
  },
  {
    "type": "copy",
    "lines": [
      {
        "kind": "label",
        "text": "AUDITING & STANDARDIZING REPORTS"
      },
      {
        "kind": "prose",
        "text": "To build a system that worked for all teams, I first had to deconstruct the existing chaos. I audited 35+ diverse, high-density reports to ensure the system would cover the widest range of use cases."
      },
      {
        "kind": "item",
        "lead": "Deconstruction:",
        "rest": "Broke down each report into its smallest elements to identify structural patterns and inconsistencies."
      },
      {
        "kind": "item",
        "lead": "Standardization Mapping:",
        "rest": "Mapped gaps and variations to determine which components required strict standardization and where creators needed flexibility."
      },
      {
        "kind": "item",
        "lead": "Prioritization:",
        "rest": "Identified that inconsistent structural layouts—not just visuals—were the biggest cause of cognitive overload for users."
      }
    ]
  },
  {
    "type": "image",
    "src": "/images/seagen/audit.png",
    "alt": "Reports audit board covering the audit map, the audit table, 35+ reports for audit, and component variations.",
    "fit": "natural"
  },
  {
    "type": "heading",
    "text": "A SCALABLE & SELF-SUSTAINING FRAMEWORK",
    "page": false
  },
  {
    "type": "copy",
    "lines": [
      {
        "kind": "prose",
        "text": "This diagram maps the architecture of the reporting ecosystem, connecting base JSON theme files, structural components, templates, and governance documentation into a single, centralized workflow that empowers data analysts."
      }
    ]
  },
  {
    "type": "image",
    "src": "/images/seagen/framework.png",
    "alt": "Diagram of the reporting ecosystem, including the JSON theme file, component library, template, report examples, documentation, and website.",
    "fit": "full"
  },
  {
    "type": "heading",
    "text": "COMPONENT LIBRARY POWR BI (.PBIX) FILE",
    "page": false
  },
  {
    "type": "copy",
    "lines": [
      {
        "kind": "item",
        "lead": "Built reusable infrastructure:",
        "rest": "Engineered a standardized library of structural components directly inside Power BI for creators to pull from."
      },
      {
        "kind": "item",
        "lead": "Created a visual vocabulary:",
        "rest": "Built an interactive guide so analysts could easily map the right charts and structures to their specific data types without guessing."
      },
      {
        "kind": "item",
        "lead": "Aligned to actual workflows:",
        "rest": "Structured the component hierarchy to match how data teams actually work, ensuring high adoption with minimal friction."
      }
    ]
  },
  {
    "type": "image",
    "src": "/images/seagen/library-1.png",
    "alt": "Component Library page, Visual Vocabulary by type of insight.",
    "fit": "full"
  },
  {
    "type": "image",
    "src": "/images/seagen/library-2.png",
    "alt": "Component Library page, Report Layouts.",
    "fit": "full"
  },
  {
    "type": "image",
    "src": "/images/seagen/library-3.png",
    "alt": "Component Library page, Slicers.",
    "fit": "full"
  },
  {
    "type": "image",
    "src": "/images/seagen/library-4.png",
    "alt": "Component Library page, Bar Stacks.",
    "fit": "full"
  },
  {
    "type": "heading",
    "text": "STANDARDIZED POWER BI TEMPALTES (.PBIX)",
    "page": false
  },
  {
    "type": "copy",
    "lines": [
      {
        "kind": "item",
        "lead": "Pre-configured layouts:",
        "rest": "Built foundational report structures to eliminate manual formatting and give analysts a head start."
      },
      {
        "kind": "item",
        "lead": "Embedded best practices:",
        "rest": "Baked layout and structural guidelines directly into the template to help creators organize dense data effectively."
      },
      {
        "kind": "item",
        "lead": "In-file onboarding:",
        "rest": "Created a \"How-To\" guide right inside the template, allowing new analysts to learn the system without needing external training manuals."
      },
      {
        "kind": "item",
        "lead": "End-user documentation:",
        "rest": "Included a customizable \"Report Guide\" page within the template, giving creators a dedicated, standardized space to explain their complex data to the rest of the company."
      }
    ]
  },
  {
    "type": "image",
    "src": "/images/seagen/template-1.png",
    "alt": "Power BI template page with the how-to guide.",
    "fit": "full"
  },
  {
    "type": "image",
    "src": "/images/seagen/template-2.png",
    "alt": "Power BI template page with the layout grid.",
    "fit": "full"
  },
  {
    "type": "image",
    "src": "/images/seagen/template-3.png",
    "alt": "Power BI template page, Report Guide.",
    "fit": "full"
  },
  {
    "type": "heading",
    "text": "SYSTEM DOCUMENTATION & KNOWLEDGE HUB",
    "page": false
  },
  {
    "type": "copy",
    "lines": [
      {
        "kind": "item",
        "lead": "Component specifications:",
        "rest": "Authored structured, scannable documentation detailing the exact use cases and technical specifications for every component."
      },
      {
        "kind": "item",
        "lead": "Centralized web hub:",
        "rest": "Built a dedicated internal site to scale onboarding, establish governance, and foster a community of practice among data analysts."
      },
      {
        "kind": "item",
        "lead": "Standardized workflows:",
        "rest": "Integrated step-by-step guides and QA checklists so creators could ensure their reports met all structural and accessibility standards before deployment."
      }
    ]
  },
  {
    "type": "image",
    "src": "/images/seagen/documentation-1.png",
    "alt": "OneNote page, Why to use Power BI Report Design System.",
    "fit": "full"
  },
  {
    "type": "image",
    "src": "/images/seagen/documentation-2.png",
    "alt": "OneNote page, How to Start Building a report.",
    "fit": "full"
  },
  {
    "type": "image",
    "src": "/images/seagen/documentation-3.png",
    "alt": "OneNote page, Report Structure and Layouts.",
    "fit": "full"
  },
  {
    "type": "heading",
    "text": "PRODUCTION-READY REFERENCE MODELS",
    "page": false
  },
  {
    "type": "copy",
    "lines": [
      {
        "kind": "prose",
        "text": "Applied the component architecture to real-world reports to validate the system and establish implementation benchmarks."
      },
      {
        "kind": "item",
        "lead": "Implementation targets:",
        "rest": "Built template-ready report examples to give BI engineers clear structural targets for production."
      },
      {
        "kind": "item",
        "lead": "In-context guidance:",
        "rest": "Engineered a \"Hidden Page\" within the files, allowing creators to reference layout rules and best practices directly inside Power BI's edit mode."
      },
      {
        "kind": "item",
        "lead": "Technical validation:",
        "rest": "Partnered closely with BI engineering throughout development to ensure every structural requirement was fully feasible within Power BI's constraints."
      }
    ]
  },
  {
    "type": "image",
    "src": "/images/seagen/reference-1.png",
    "alt": "Example report, Velorix FLUX Analysis. The image says the example text is fictional.",
    "fit": "full"
  },
  {
    "type": "image",
    "src": "/images/seagen/reference-2.png",
    "alt": "Example report, HR Health Scorecard, POC (USA). The image says the example text is fictional.",
    "fit": "full"
  },
  {
    "type": "image",
    "src": "/images/seagen/reference-3.png",
    "alt": "Example report, Learning and Development, New hire onboarding key metrics. The image says the example text is fictional.",
    "fit": "full"
  },
  {
    "type": "image",
    "src": "/images/seagen/reference-4.png",
    "alt": "Example report, HR Health Scorecard, with promotion and retention views. The image says the example text is fictional.",
    "fit": "full"
  },
  {
    "type": "heading",
    "text": "PROGRAMMATIC GOVERNANCE (JSON)",
    "page": false
  },
  {
    "type": "copy",
    "lines": [
      {
        "kind": "item",
        "lead": "Strategic Foundation:",
        "rest": "Developed a clean, scalable JSON strategy focused strictly on global theme variables, intentionally separating visual controls from component-level Power BI logic."
      },
      {
        "kind": "item",
        "lead": "Governance & Risk Mitigation:",
        "rest": "Anticipated the severe risks of overcomplicating JSON controls. I provided a clear roadmap for scalable governance and protecting the system from future technical debt."
      }
    ]
  },
  {
    "type": "image",
    "src": "/images/seagen/json.png",
    "alt": "Three views of a Power BI report in different visual themes.",
    "fit": "full"
  },
  {
    "type": "heading",
    "text": "SUCCESS METRICS",
    "page": false
  },
  {
    "type": "copy",
    "lines": [
      {
        "kind": "prose",
        "text": "To ensure the architecture scaled effectively post-deployment, I defined a comprehensive KPI framework."
      },
      {
        "kind": "prose",
        "text": "Rather than just tracking basic usage, I structured the metrics to measure true system health, user friction, and business impact:"
      },
      {
        "kind": "item",
        "lead": "Adoption & Utilization:",
        "rest": "Tracking the volume of new reports built on the framework and the frequency of component usage to measure true enterprise adoption."
      },
      {
        "kind": "item",
        "lead": "User Friction & Task Success:",
        "rest": "Moving beyond basic satisfaction surveys to measure \"time-on-task\" and learnability, ensuring the infrastructure actively reduces the time it takes non-designers to build complex reports."
      },
      {
        "kind": "item",
        "lead": "Technical Performance:",
        "rest": "Monitoring the component library's stability, error rates, and load times to guarantee the new framework doesn't introduce technical bottlenecks."
      },
      {
        "kind": "item",
        "lead": "Business ROI:",
        "rest": "Establishing a framework for ongoing cost-benefit analysis to quantify the direct financial return of reducing redundant engineering and manual rework."
      }
    ]
  },
  {
    "type": "image",
    "src": "/images/seagen/success-metrics.png",
    "alt": "Success metrics table with columns for behavior, data set or metric, definition, and time periods.",
    "fit": "full"
  }
];

export function lineText(line: CopyLine): string {
  if (line.kind === "prose" || line.kind === "label") return line.text;
  if (line.kind === "role") return line.title + line.rest;
  return `${line.lead} ${line.rest}`;
}

/** Visible case-study wording, without navigation or image descriptions. */
export function groupCopy(lines: CopyLine[]) {
  const groups: Array<
    { type: "flow"; lines: CopyLine[] } | { type: "list"; items: Array<Extract<CopyLine, { kind: "item" }>> }
  > = [];
  for (const line of lines) {
    const last = groups.at(-1);
    if (line.kind === "item") {
      if (last?.type === "list") last.items.push(line);
      else groups.push({ type: "list", items: [line] });
    } else if (last?.type === "flow") last.lines.push(line);
    else groups.push({ type: "flow", lines: [line] });
  }
  return groups;
}

export function seagenWording(): string {
  const parts: string[] = [];
  for (const node of seagenNodes) {
    if (node.type === "heading") parts.push(node.text);
    if (node.type === "copy") parts.push(node.lines.map(lineText).join("\n"));
  }
  return parts.join("\n\n") + "\n";
}
