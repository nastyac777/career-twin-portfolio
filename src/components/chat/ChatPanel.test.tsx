import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import fixture from "../../content/fixture-bundle.json";
import { OPENING_DISCLOSURE } from "../../twin/agent";
import type { Agent, Bundle } from "../../twin/types";
import ChatPanel from "./ChatPanel";

// Specification: SPEC-TWIN-001 sections 4, 5, 10 (AC-1, AC-7, AC-10, AC-11), REQ-TWIN-003, 008, 010, 012,
// REQ-PUB-018. Visual quality is NOT tested here: it is reviewed by you in the gallery and preview.

const bundle = fixture as unknown as Bundle;
const setup = (props: Partial<React.ComponentProps<typeof ChatPanel>> = {}) => {
  const user = userEvent.setup();
  render(<ChatPanel bundle={bundle} latencyMs={0} {...props} />);
  return user;
};

describe("ChatPanel: first view", () => {
  it("shows the AI disclosure, the synthetic-content badge, and answerable starter questions", () => {
    setup();
    expect(screen.getByText(OPENING_DISCLOSURE)).toBeInTheDocument();
    expect(screen.getByText(/synthetic content/i)).toBeInTheDocument();
    const starters = within(screen.getByRole("group", { name: /suggested questions/i })).getAllByRole("button");
    expect(starters.length).toBeGreaterThanOrEqual(4);
  });

  it("does not show the synthetic badge for a registry bundle (AC-11)", () => {
    setup({ bundle: { ...bundle, source: "registry" } });
    expect(screen.queryByText(/synthetic content/i)).not.toBeInTheDocument();
  });

  it("has accessible names: a labeled input, and a live conversation log (AC-10)", () => {
    setup();
    expect(screen.getByLabelText(/your question/i)).toBeInTheDocument();
    const log = screen.getByRole("log", { name: /conversation/i });
    expect(log).toHaveAttribute("aria-live", "polite");
  });
});

// Owner request: the suggestions always sit directly under the question field, before and after
// the first question. They never move up into the conversation.
describe("ChatPanel: suggestions stay under the field", () => {
  const field = () => screen.getByLabelText(/your question/i);
  const group = () => screen.getByRole("group", { name: /suggested questions/i });
  const expectUnderField = () => {
    expect(group().closest(".chat__dock")).not.toBeNull();
    expect(field().closest(".chat__dock")).toBe(group().closest(".chat__dock"));
    expect(field().compareDocumentPosition(group()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("log").contains(group())).toBe(false);
  };

  it("starts under the field", () => {
    setup();
    expectUnderField();
  });

  it("is still under the field after a question is answered, now offering follow-ups", async () => {
    const user = setup();
    const starterNames = within(group()).getAllByRole("button").map((b) => b.textContent);
    await user.click(screen.getByRole("button", { name: starterNames[0]! }));
    await screen.findByText(/Nastya reports this in her own account/);
    expectUnderField();
    const followUps = within(group()).getAllByRole("button");
    expect(followUps.length).toBeGreaterThan(0);
    expect(followUps.length).toBeLessThanOrEqual(3);
    // They are follow-ups for this answer, not the question just asked.
    expect(followUps.map((b) => b.textContent)).not.toContain(starterNames[0]);
  });

  it("stays under the field, disabled, while an answer is being prepared", async () => {
    const user = setup({ latencyMs: 60 });
    await user.click(within(group()).getAllByRole("button")[0]!);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expectUnderField();
    for (const b of within(group()).getAllByRole("button")) expect(b).toBeDisabled();
    await screen.findByText(/Nastya reports this in her own account/);
  });

  it("clicking a follow-up asks it and keeps the suggestions under the field", async () => {
    const user = setup();
    await user.click(within(group()).getAllByRole("button")[0]!);
    await screen.findByText(/Nastya reports this in her own account/);
    const next = within(group()).getAllByRole("button")[0]!;
    const text = next.textContent!;
    await user.click(next);
    await waitFor(() => expect(within(screen.getByRole("log")).getByText(text)).toBeInTheDocument());
    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
    expectUnderField();
  });

  it("Restart brings back the starter questions under the field", async () => {
    const user = setup();
    await user.click(within(group()).getAllByRole("button")[0]!);
    await screen.findByText(/Nastya reports this in her own account/);
    await user.click(screen.getByRole("button", { name: /restart/i }));
    expectUnderField();
    expect(within(group()).getAllByRole("button").length).toBeGreaterThanOrEqual(4);
  });
});

describe("ChatPanel: asking questions", () => {
  it("clicking a starter shows the visitor message, then a cited answer, then related follow-ups", async () => {
    const user = setup();
    const starter = screen.getByRole("button", { name: "How does Nastya work with engineers and product teams?" });
    await user.click(starter);
    const log = screen.getByRole("log");
    expect(await within(log).findByText(/Nastya reports this in her own account/)).toBeInTheDocument();
    expect(within(log).getByText("How does Nastya work with engineers and product teams?")).toBeInTheDocument();
    expect(within(log).getByRole("button", { name: /evidence for claim CLM-906/i })).toBeInTheDocument();
    // The starter group is replaced by follow-ups, in the dock (see the placement tests below).
    expect(screen.getAllByRole("group", { name: /suggested questions/i })).toHaveLength(1);
  });

  it("typing a question and pressing Enter sends it and clears the input", async () => {
    const user = setup();
    const input = screen.getByLabelText(/your question/i);
    await user.type(input, "Does she have graph database experience?{Enter}");
    expect(input).toHaveValue("");
    expect(await screen.findByText(/limited supporting detail/i)).toBeInTheDocument();
  });

  it("an unsupported question gets the uncertain answer with no citation chips", async () => {
    const user = setup();
    await user.type(screen.getByLabelText(/your question/i), "Has she worked in blockchain?{Enter}");
    expect(await screen.findByText(/don't have approved information/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /evidence for claim/i })).not.toBeInTheDocument();
  });

  it("does not submit an empty or whitespace-only question", async () => {
    const user = setup();
    await user.type(screen.getByLabelText(/your question/i), "   {Enter}");
    expect(screen.getByRole("log").querySelectorAll("[data-role='visitor']")).toHaveLength(0);
  });

  it("renders answer text as text only, never as HTML", async () => {
    const hostile: Agent = {
      respond: () => ({ kind: "info", text: "<b>bold</b><img src=x onerror=alert(1)>", citations: [], followUps: [] }),
    };
    const user = setup({ agent: hostile });
    await user.type(screen.getByLabelText(/your question/i), "hi{Enter}");
    expect(await screen.findByText(/<b>bold<\/b>/)).toBeInTheDocument();
    expect(document.querySelector("b")).toBeNull();
    expect(document.querySelector("img")).toBeNull();
  });
});

describe("ChatPanel: evidence drawer (REQ-TWIN-003, REQ-PUB-018)", () => {
  async function openChip(question: string, id: string) {
    const user = setup();
    await user.type(screen.getByLabelText(/your question/i), `${question}{Enter}`);
    const chip = await screen.findByRole("button", { name: new RegExp(`evidence for claim ${id}`, "i") });
    await user.click(chip);
    return { user, chip };
  }

  it("owner-reported claim with no citation: shows own-account label and says no public source is attached", async () => {
    await openChip("What has she done in documentation leadership?", "CLM-901");
    const drawer = screen.getByRole("dialog", { name: /evidence/i });
    expect(within(drawer).getByText(/\[Synthetic\] Nastya led the documentation program/)).toBeInTheDocument();
    expect(within(drawer).getByText(/Nastya's own account/)).toBeInTheDocument();
    expect(within(drawer).getByText(/No public source is attached/i)).toBeInTheDocument();
    expect(within(drawer).queryByRole("link")).not.toBeInTheDocument();
    expect(within(drawer).queryByText(/verified/i)).not.toBeInTheDocument();
    expect(within(drawer).getByText(/confidence: medium/i)).toBeInTheDocument();
  });

  it("verified claim with citation: shows a safe external link and the verified label", async () => {
    await openChip("Has she published anything about knowledge bases?", "CLM-902");
    const drawer = screen.getByRole("dialog", { name: /evidence/i });
    const link = within(drawer).getByRole("link", { name: /open public source/i });
    expect(link).toHaveAttribute("href", "https://example.test/case-study");
    expect(link.getAttribute("rel")).toMatch(/noopener/);
    expect(link.getAttribute("rel")).toMatch(/noreferrer/);
    expect(link).toHaveAttribute("target", "_blank");
    expect(within(drawer).getByText(/^verified$/i)).toBeInTheDocument();
    expect(within(drawer).queryByText(/No public source is attached/i)).not.toBeInTheDocument();
  });

  it("Escape closes the drawer and returns focus to the chip, conversation preserved", async () => {
    const { user, chip } = await openChip("What has she done in documentation leadership?", "CLM-901");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(chip).toHaveFocus();
    expect(screen.getByText(/Nastya reports this in her own account/)).toBeInTheDocument();
  });

  it("the close button closes the drawer", async () => {
    const { user } = await openChip("What has she done in documentation leadership?", "CLM-901");
    await user.click(screen.getByRole("button", { name: /close/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("ChatPanel: contact hand-off, restart, and errors", () => {
  it("a contact answer offers the contact form, which opens as a labeled placeholder panel", async () => {
    const user = setup();
    await user.type(screen.getByLabelText(/your question/i), "How can I contact her?{Enter}");
    await user.click(await screen.findByRole("button", { name: /open the contact form/i }));
    const dialog = screen.getByRole("dialog", { name: /contact/i });
    expect(within(dialog).getByText(/placeholder/i)).toBeInTheDocument();
  });

  it("Restart clears the conversation, the open drawer, and brings back the starters (REQ-TWIN-008)", async () => {
    const user = setup();
    await user.type(screen.getByLabelText(/your question/i), "What has she done in documentation leadership?{Enter}");
    await user.click(await screen.findByRole("button", { name: /evidence for claim CLM-901/i }));
    await user.click(screen.getByRole("button", { name: /restart/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText(/Nastya reports this in her own account/)).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: /suggested questions/i })).toBeInTheDocument();
  });

  it("an agent failure shows an alert with a retry that asks the same question again", async () => {
    let calls = 0;
    const flaky: Agent = {
      respond: () => {
        calls += 1;
        if (calls === 1) throw new Error("boom");
        return { kind: "info", text: "Recovered answer.", citations: [], followUps: [] };
      },
    };
    const user = setup({ agent: flaky });
    await user.type(screen.getByLabelText(/your question/i), "hello{Enter}");
    expect(await screen.findByRole("alert")).toHaveTextContent(/something went wrong/i);
    expect(screen.getByRole("alert").textContent).not.toMatch(/boom/);
    await user.click(screen.getByRole("button", { name: /try again/i }));
    await waitFor(() => expect(screen.getByText("Recovered answer.")).toBeInTheDocument());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows a loading status while the agent is thinking", async () => {
    const user = setup({ latencyMs: 50 });
    await user.type(screen.getByLabelText(/your question/i), "What has she done in documentation leadership?{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent(/thinking|preparing/i);
    await screen.findByText(/Nastya reports this in her own account/);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
