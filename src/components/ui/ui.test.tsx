import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import Button from "./Button";
import Callout from "./Callout";
import Card from "./Card";
import ImagePreview from "./ImagePreview";
import ImageThumb from "./ImageThumb";
import Eyebrow from "./Eyebrow";
import HeroGraphic from "./HeroGraphic";
import LogoMark from "./LogoMark";
import Tag from "./Tag";
import Text from "./Text";

// Component-driven rule: each primitive exists once, has one look, and is used everywhere.

describe("Text (type components)", () => {
  it.each([
    ["display", "H1"],
    ["h2", "H2"],
    ["h3", "H3"],
    ["lead", "P"],
    ["body", "P"],
    ["small", "P"],
    ["label", "SPAN"],
  ] as const)("variant %s renders a %s by default with its type class", (variant, tag) => {
    render(<Text variant={variant}>Sample</Text>);
    const el = screen.getByText("Sample");
    expect(el.tagName).toBe(tag);
    expect(el).toHaveClass("t", `t--${variant}`);
  });

  it("can change the element without changing the look", () => {
    render(
      <Text variant="h2" as="h3">
        Sample
      </Text>,
    );
    const el = screen.getByText("Sample");
    expect(el.tagName).toBe("H3");
    expect(el).toHaveClass("t--h2");
  });

  it("supports a muted tone", () => {
    render(<Text muted>Sample</Text>);
    expect(screen.getByText("Sample")).toHaveClass("t--muted");
  });
});

describe("Callout", () => {
  it("sets the statement beside the theme line", () => {
    render(<Callout>The finding.</Callout>);
    const quote = screen.getByText("The finding.").closest("blockquote");
    expect(quote).toHaveClass("callout");
  });
});

describe("ImagePreview", () => {
  it("opens the image larger, with a close control and the description", async () => {
    const user = userEvent.setup();
    render(
      <ImagePreview src="/images/seagen/audit.png" full="/images/seagen/audit-full.jpg" alt="Reports audit board." />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Reports audit board." })).toHaveAttribute("src", "/images/seagen/audit.png");

    await user.click(screen.getByRole("button", { name: "Reports audit board." }));

    const dialog = screen.getByRole("dialog", { name: "Reports audit board." });
    expect(dialog).toBeInTheDocument();
    expect(dialog.querySelector("img")).toHaveAttribute("src", "/images/seagen/audit-full.jpg");
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("ImageThumb", () => {
  it("is a still image with the shared frame, not a button", () => {
    const { container } = render(<ImageThumb src="/images/axys/card-sort.png" alt="Cards being grouped." />);
    const frame = container.querySelector(".image-thumb");
    expect(frame).not.toBeNull();
    expect(frame?.querySelector("img")).toHaveAttribute("src", "/images/axys/card-sort.png");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("Button", () => {
  it("is a real button by default and never submits by accident", () => {
    render(<Button>Go</Button>);
    const b = screen.getByRole("button", { name: "Go" });
    expect(b).toHaveAttribute("type", "button");
    expect(b).toHaveClass("btn", "btn--primary");
  });

  it.each(["primary", "secondary", "soft", "ghost"] as const)("has the %s variant", (variant) => {
    render(<Button variant={variant}>Go</Button>);
    expect(screen.getByRole("button")).toHaveClass(`btn--${variant}`);
  });

  it("has a small size", () => {
    render(<Button size="sm">Go</Button>);
    expect(screen.getByRole("button")).toHaveClass("btn--sm");
  });

  it("with href it is a link with the identical look", () => {
    render(
      <Button href="#work" variant="secondary">
        Work
      </Button>,
    );
    const a = screen.getByRole("link", { name: "Work" });
    expect(a).toHaveAttribute("href", "#work");
    expect(a).toHaveClass("btn", "btn--secondary");
  });

  it("can be disabled", () => {
    render(<Button disabled>Go</Button>);
    expect(screen.getByRole("button")).toBeDisabled();
  });
});

describe("Tag", () => {
  it.each(["neutral", "accent", "berry", "dashed"] as const)("has the %s tone", (tone) => {
    render(<Tag tone={tone}>Label</Tag>);
    expect(screen.getByText("Label")).toHaveClass("tag", `tag--${tone}`);
  });
});

describe("Eyebrow", () => {
  it("renders the label with a decorative dot", () => {
    const { container } = render(<Eyebrow>AI documentation</Eyebrow>);
    expect(screen.getByText("AI documentation")).toBeInTheDocument();
    const dot = container.querySelector(".eyebrow__dot");
    expect(dot).toHaveAttribute("aria-hidden", "true");
  });

  it("has an accent tone for section labels", () => {
    render(<Eyebrow tone="accent">Section</Eyebrow>);
    expect(screen.getByText("Section").closest(".eyebrow")).toHaveClass("eyebrow--accent");
  });

  it("can keep the written case", () => {
    render(<Eyebrow uppercase={false}>Mental Mapping</Eyebrow>);
    expect(screen.getByText("Mental Mapping").closest(".eyebrow")).toHaveClass("eyebrow--as-written");
  });
});

describe("Card", () => {
  it("renders children inside the single card look", () => {
    render(<Card>Inside</Card>);
    expect(screen.getByText("Inside").closest(".card")).not.toBeNull();
  });
});

describe("HeroGraphic (the owner's recipe)", () => {
  it("is decorative SVG with nine nodes, eleven links, and exactly two berry nodes", () => {
    const { container } = render(<HeroGraphic />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("viewBox", "0 0 360 360");
    expect(svg.querySelectorAll("circle")).toHaveLength(9);
    expect(svg.querySelectorAll("path")).toHaveLength(11);
    expect(svg.querySelectorAll("circle.node--berry")).toHaveLength(2);
    expect(svg.querySelectorAll("circle.node--filled")).toHaveLength(2);
    expect(svg.querySelectorAll("circle.node--outline")).toHaveLength(5);
  });

  it("draws the links first so they sit behind the nodes", () => {
    const { container } = render(<HeroGraphic />);
    const svg = container.querySelector("svg")!;
    const first = svg.firstElementChild!;
    expect(first.tagName.toLowerCase()).toBe("g");
    expect(first.querySelectorAll("path")).toHaveLength(11);
  });
});

describe("LogoMark", () => {
  it("is decorative SVG", () => {
    const { container } = render(<LogoMark />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});
