import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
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

describe("ChatPanel: visitor framing", () => {
  it("labels the beta, offers direct email, and says answers can leave things out", () => {
    setup();
    expect(screen.getByText("Beta")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /email nastya/i })).toHaveAttribute(
      "href",
      "mailto:nastya.cranley@gmail.com",
    );
    expect(screen.getByText(OPENING_DISCLOSURE)).toHaveTextContent(/leave things out/i);
  });

  it("does not call the network in the default scripted mode", async () => {
    const user = setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    await user.click(within(screen.getByRole("group", { name: /suggested questions/i })).getAllByRole("button")[0]!);
    await screen.findByText(/Nastya reports this in her own account/);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
});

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
    const user = userEvent.setup();
    render(<ChatPanel bundle={bundle} latencyMs={60_000} />);
    await user.click(within(group()).getAllByRole("button")[0]!);
    expect(screen.getByRole("status")).toHaveTextContent(/preparing/i);
    expectUnderField();
    for (const b of within(group()).getAllByRole("button")) expect(b).toBeDisabled();
    expect(screen.queryByText(/Nastya reports this in her own account/)).not.toBeInTheDocument();
  });

  it("scrolls the citation row into view rather than the whole message", async () => {
    const scrolled: Element[] = [];
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
    try {
      const user = setup();
      await user.click(within(group()).getAllByRole("button")[0]!);
      await waitFor(() => expect(scrolled.some((node) => node.classList.contains("msg__meta"))).toBe(true));
    } finally {
      if (original) Element.prototype.scrollIntoView = original;
      else delete (Element.prototype as { scrollIntoView?: unknown }).scrollIntoView;
    }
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
    expect(within(dialog).getByText(/nothing on this page can be submitted or sent/i)).toBeInTheDocument();
    expect(within(dialog).queryByRole("textbox")).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: /send|submit/i })).not.toBeInTheDocument();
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

  it("shows a loading status while the agent is thinking, then replaces it with the answer", async () => {
    const user = setup();
    await user.type(screen.getByLabelText(/your question/i), "What has she done in documentation leadership?{Enter}");
    await screen.findByText(/Nastya reports this in her own account/);
    expect(screen.queryByText(/preparing/i)).not.toBeInTheDocument();
  });
});

describe("ChatPanel: explicit AI mode", () => {
  const answer = (body: unknown, ok = true) =>
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(body), { status: ok ? 200 : 503, headers: { "content-type": "application/json" } }),
    );

  it("renders a model answer and a claim with no public source", async () => {
    const user = setup({ mode: "ai" });
    const fetchSpy = answer({
      answer: { kind: "answer", text: "Nastya reports a synthetic fact.", citations: ["CLM-901"], followUps: [] },
      source: "model",
      modelCalled: true,
      stopped: null,
    });
    await user.type(screen.getByLabelText(/your question/i), "What is ExampleApp?{Enter}");
    expect(await screen.findByText("Nastya reports a synthetic fact.")).toBeInTheDocument();
    const sent = JSON.parse(String(fetchSpy.mock.calls[0]?.[1] && (fetchSpy.mock.calls[0][1] as RequestInit).body));
    expect(sent.visitor).toBeUndefined();
    expect(JSON.stringify(sent)).not.toMatch(/Bearer|CLOUDFLARE/);
    await user.click(screen.getByRole("button", { name: /open evidence for claim CLM-901/i }));
    expect(screen.getByText(/no public source is attached/i)).toBeInTheDocument();
    fetchSpy.mockRestore();
  });

  it("opens a public citation when the claim has one", async () => {
    const user = setup({ mode: "ai" });
    const fetchSpy = answer({
      answer: { kind: "answer", text: "Nastya reports a published example.", citations: ["CLM-902"], followUps: [] },
      source: "model",
      modelCalled: true,
    });
    await user.type(screen.getByLabelText(/your question/i), "Where is the case study?{Enter}");
    await screen.findByText("Nastya reports a published example.");
    await user.click(screen.getByRole("button", { name: /open evidence for claim CLM-902/i }));
    expect(screen.getByRole("link", { name: /open public source/i })).toHaveAttribute("href", "https://example.test/case-study");
    fetchSpy.mockRestore();
  });

  it("shows the reviewed answer when the response cites an unknown claim", async () => {
    const user = setup({ mode: "ai" });
    const fetchSpy = answer({
      answer: { kind: "answer", text: "A private claim.", citations: ["CLM-001"], followUps: [] },
      source: "model",
      modelCalled: true,
    });
    await user.type(screen.getByLabelText(/your question/i), "What has she done in documentation leadership?{Enter}");
    expect(await screen.findByText(/wasn't reliable/i)).toBeInTheDocument();
    expect(screen.getByText(/Nastya reports this in her own account/)).toBeInTheDocument();
    expect(screen.queryByText("A private claim.")).not.toBeInTheDocument();
    expect(screen.queryByText("CLM-001")).not.toBeInTheDocument();
    fetchSpy.mockRestore();
  });

  it("explains a rate limit and still shows the reviewed answer", async () => {
    const user = setup({ mode: "ai" });
    const fetchSpy = answer({
      answer: { kind: "uncertain", text: "Reviewed limit answer.", citations: [], followUps: [] },
      source: "scripted",
      modelCalled: false,
      stopped: "rate",
    });
    await user.type(screen.getByLabelText(/your question/i), "What is ExampleApp?{Enter}");
    expect(await screen.findByText("Reviewed limit answer.")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/reached the limit/i);
    fetchSpy.mockRestore();
  });

  it("explains that the model is unavailable and uses the reviewed answer", async () => {
    const user = setup({ mode: "ai" });
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
    await user.type(screen.getByLabelText(/your question/i), "What has she done in documentation leadership?{Enter}");
    expect(await screen.findByText(/unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/Nastya reports this in her own account/)).toBeInTheDocument();
    expect(screen.queryByText(/offline/)).not.toBeInTheDocument();
    fetchSpy.mockRestore();
  });
});
