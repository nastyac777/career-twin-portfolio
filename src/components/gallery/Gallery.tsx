import { useEffect, useState, type ReactNode } from "react";
import type { Bundle, Turn, TwinAnswer } from "../../twin/types";
import ChatComposer from "../chat/ChatComposer";
import CitationChip from "../chat/CitationChip";
import ContactPlaceholder from "../chat/ContactPlaceholder";
import EvidenceDrawer from "../chat/EvidenceDrawer";
import FallbackNotice from "../chat/FallbackNotice";
import MessageBubble from "../chat/MessageBubble";
import { ConfidenceBadge, StatusBadge } from "../chat/StatusBadge";
import SuggestedQuestions from "../chat/SuggestedQuestions";
import Button from "../ui/Button";
import Callout from "../ui/Callout";
import Card from "../ui/Card";
import Eyebrow from "../ui/Eyebrow";
import HeroGraphic from "../ui/HeroGraphic";
import LogoMark from "../ui/LogoMark";
import Tag from "../ui/Tag";
import Text, { type TextVariant } from "../ui/Text";

/**
 * Design system gallery, in build order: tokens, type, primitives, brand marks, components.
 * Each thing appears once, in every state, for your review. Rule: one look per thing.
 */
function Spec({ id, step, title, note, children }: { id: string; step: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} className="gallery__spec" aria-labelledby={`${id}-h`}>
      <Eyebrow>{step}</Eyebrow>
      <Text variant="h2" id={`${id}-h`}>
        {title}
      </Text>
      {note && (
        <Text variant="body" muted>
          {note}
        </Text>
      )}
      <div className="gallery__stage">{children}</div>
    </section>
  );
}

const PALETTE: [string, string][] = [
  ["paper", "page background"],
  ["paper-dim", "alternating section background"],
  ["ink", "primary text"],
  ["ink-soft", "secondary and muted text"],
  ["line", "hairline borders and dividers"],
  ["indigo", "primary accent: links, logo mark, hero graphic"],
  ["ochre", "bright berry: decorative dots and fills"],
  ["ochre-text", "text-safe berry: labels, eyebrows, actions"],
  ["dark-bg", "AI Twin section background"],
  ["dark-card", "card background inside that section"],
  ["dark-line", "borders inside that section"],
  ["dark-muted", "muted text on dark"],
  ["dark-faint", "faintest text on dark (disabled)"],
  ["paper-on-dark", "light text on dark"],
  ["ochre-on-dark", "the one extra: labels directly on dark"],
];

const SEMANTIC = ["bg", "bg-alt", "card", "inset", "text", "text-muted", "border", "link", "label", "decor", "action"];

const TYPE: [TextVariant, string][] = [
  ["display", "Display: hero headline"],
  ["h2", "H2: section heading"],
  ["h3", "H3: card and panel heading"],
  ["lead", "Lead: introductory paragraph"],
  ["body", "Body: the default reading size for paragraphs and answers"],
  ["small", "Small: captions and supporting text"],
  ["label", "Label: mono, uppercase, navigation and tags"],
];

function useTokenValues(names: string[]) {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    const cs = getComputedStyle(document.documentElement);
    setValues(Object.fromEntries(names.map((n) => [n, cs.getPropertyValue(`--${n}`).trim()])));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return values;
}

const twin = (answer: TwinAnswer): Turn => ({ role: "twin", text: answer.text, answer });
const none = () => {};

export default function Gallery({ bundle }: { bundle: Bundle }) {
  const [last, setLast] = useState("(nothing yet)");
  const palette = useTokenValues(PALETTE.map(([n]) => n));
  const c = (id: string) => bundle.claims.find((x) => x.id === id)!;
  const long =
    "This is a deliberately long answer to check wrapping and spacing. ".repeat(5) +
    "https://example.test/a-very-long-unbroken-url-segment-that-must-not-break-the-layout-0123456789abcdefghijklmnopqrstuvwxyz";

  const bubbles = (
    <div className="gallery__messages">
      <MessageBubble turn={{ role: "visitor", text: "What has she done in documentation leadership?" }} />
      <MessageBubble
        turn={twin({ kind: "answer", text: `Nastya reports this in her own account: “${c("CLM-901").text}”`, citations: ["CLM-901"], followUps: [] })}
        onCite={(id) => setLast(`opened ${id}`)}
      />
      <MessageBubble
        turn={twin({ kind: "answer", text: `A public source supports this: “${c("CLM-902").text}”`, citations: ["CLM-902"], followUps: [] })}
        onCite={(id) => setLast(`opened ${id}`)}
      />
      <MessageBubble
        turn={twin({ kind: "uncertain", text: "I don't have approved information about that. I only share what Nastya has reviewed and approved, so I'd rather not guess.", citations: [], followUps: ["How does Nastya make decisions?"] })}
      />
      <MessageBubble
        turn={twin({ kind: "out_of_scope", text: "I don't have approved information about compensation, and it isn't something I discuss. If you'd like to talk about it, the contact form is the best route to Nastya.", citations: [], followUps: [], uiAction: "open_contact" })}
        onAction={() => setLast("contact form requested")}
      />
      <MessageBubble turn={twin({ kind: "refusal", text: "I can't help with that. I'm Nastya's AI representative, and I only share information she has approved. I'm happy to answer questions about her work.", citations: [], followUps: [] })} />
    </div>
  );

  return (
    <div className="gallery">
      <nav aria-label="Gallery sections">
        <ol className="gallery__toc">
          {[
            ["tokens", "1 Tokens"],
            ["type", "2 Type"],
            ["primitives", "3 Primitives"],
            ["marks", "4 Brand marks"],
            ["chat", "5 Chat components"],
            ["themes", "6 Dark theme"],
          ].map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`}>
                <Text variant="label" as="span">
                  {label}
                </Text>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <Spec id="tokens" step="Step 1" title="Tokens" note="The palette is the owner's, exact. Components never use these directly: they use the semantic layer, which is what lets one component work on light and dark.">
        <Text variant="h3">Palette</Text>
        <div className="gallery__swatches">
          {PALETTE.map(([name, role]) => (
            <div key={name} className="gallery__swatch">
              <span className="gallery__chip" style={{ background: `var(--${name})` }} />
              <div>
                <Text variant="small">
                  <strong>--{name}</strong> {palette[name]}
                </Text>
                <Text variant="small" muted>
                  {role}
                </Text>
              </div>
            </div>
          ))}
        </div>
        <Text variant="h3">Semantic layer</Text>
        <div className="gallery__swatches">
          {SEMANTIC.map((name) => (
            <div key={name} className="gallery__swatch">
              <span className="gallery__chip" style={{ background: `var(--${name})` }} />
              <Text variant="small">--{name}</Text>
            </div>
          ))}
        </div>
        <Text variant="h3">Font tokens</Text>
        <div className="stack">
          <Text variant="small" muted>
            --font-display: Fraunces, Georgia, serif · all headings
          </Text>
          <Text variant="small" muted>
            --font-body: Inter, -apple-system, BlinkMacSystemFont, sans-serif · body, nav, buttons
          </Text>
          <Text variant="small" muted>
            --font-mono: IBM Plex Mono, SF Mono, monospace · eyebrow labels, index numbers, tags
          </Text>
        </div>
      </Spec>

      <Spec id="type" step="Step 2" title="Type" note="Seven text styles. Every piece of text in the product uses one of them, through the Text component.">
        <div className="stack">
          {TYPE.map(([variant, sample]) => (
            <div key={variant} className="gallery__type">
              <Tag>{variant}</Tag>
              <Text variant={variant} as="p">
                {sample}
              </Text>
            </div>
          ))}
          <div className="gallery__type">
            <Tag>muted</Tag>
            <Text variant="body" muted>
              Any style can be muted for secondary text.
            </Text>
          </div>
        </div>
      </Spec>

      <Spec id="primitives" step="Step 3" title="Primitives" note="Button, Tag, Eyebrow, Card, Callout, and the text field. One look each.">
        <Text variant="h3">Button</Text>
        <div className="cluster">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="soft">Soft</Button>
          <Button variant="ghost">Ghost</Button>
          <Button size="sm">Small</Button>
          <Button variant="secondary" size="sm">
            Small secondary
          </Button>
          <Button disabled>Disabled</Button>
          <Button variant="secondary" disabled>
            Disabled
          </Button>
          <Button href="#primitives" variant="secondary">
            As a link
          </Button>
        </div>
        <Text variant="h3">Tag</Text>
        <div className="cluster">
          <Tag>Neutral</Tag>
          <Tag tone="accent">Accent</Tag>
          <Tag tone="berry">Berry</Tag>
          <Tag tone="dashed">Dashed</Tag>
        </div>
        <Text variant="h3">Eyebrow</Text>
        <div className="stack">
          <Eyebrow>AI Documentation &amp; Knowledge Systems Architect</Eyebrow>
          <Eyebrow tone="accent">Section label (accent tone)</Eyebrow>
        </div>
        <Text variant="h3">Card</Text>
        <div className="gallery__cards">
          <Card>
            <Text variant="body">Default card.</Text>
          </Card>
          <Card accent>
            <Text variant="body">Accent card (used for errors).</Text>
          </Card>
        </div>
        <Text variant="h3">Callout</Text>
        <Callout>A statement set against the theme line.</Callout>
        <Text variant="h3">Text field</Text>
        <ChatComposer onSubmit={(t) => setLast(`sent: ${t}`)} />
        <ChatComposer onSubmit={none} disabled />
        <Text variant="small" muted>
          Last action: {last}
        </Text>
      </Spec>

      <Spec id="marks" step="Step 4" title="Brand marks" note="Both are plain SVG, colored only by tokens. The hero graphic follows the owner's recipe: links first, nine irregular nodes, exactly two in berry.">
        <div className="cluster">
          <LogoMark size={22} />
          <LogoMark size={48} />
          <HeroGraphic size={240} />
        </div>
      </Spec>

      <Spec id="chat" step="Step 5" title="Chat components" note="Built only from the primitives above. Citations and suggested questions are small soft buttons: there is no separate chip look.">
        <Text variant="h3">Citation and suggested questions</Text>
        <div className="cluster">
          <CitationChip id="CLM-901" onOpen={(id) => setLast(`opened ${id}`)} />
          <CitationChip id="CLM-902" onOpen={(id) => setLast(`opened ${id}`)} />
        </div>
        <SuggestedQuestions questions={["What has Nastya done in documentation leadership?", "How does Nastya make decisions?"]} onPick={(q) => setLast(`picked: ${q}`)} />
        <SuggestedQuestions questions={["Disabled while thinking"]} onPick={none} disabled />
        <Text variant="h3">Evidence status</Text>
        <div className="cluster">
          <StatusBadge status="owner-reported" />
          <StatusBadge status="verified" />
          <ConfidenceBadge confidence="high" />
          <ConfidenceBadge confidence="low" />
        </div>
        <Text variant="h3">Messages</Text>
        {bubbles}
        <Text variant="h3">Long content</Text>
        <div className="gallery__messages">
          <MessageBubble turn={{ role: "visitor", text: long }} />
          <MessageBubble turn={twin({ kind: "info", text: long, citations: [], followUps: [] })} />
        </div>
        <Text variant="h3">Thinking and error</Text>
        <Text variant="small" muted as="div" role="status" className="thinking">
          <span className="thinking__dots" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          Preparing an answer…
        </Text>
        <FallbackNotice onRetry={() => setLast("retry")} />
        <Text variant="h3">Evidence drawer (four states, shown inline)</Text>
        <div className="gallery__cards">
          <EvidenceDrawer claim={c("CLM-901")} synthetic inline onClose={none} />
          <EvidenceDrawer claim={c("CLM-902")} synthetic inline onClose={none} />
          <EvidenceDrawer claim={c("CLM-903")} synthetic inline onClose={none} />
          <EvidenceDrawer claim={{ ...c("CLM-905"), text: c("CLM-905").text + " " + "Long wording. ".repeat(15) }} synthetic inline onClose={none} />
        </div>
        <Text variant="h3">Contact placeholder</Text>
        <ContactPlaceholder inline onClose={none} />
      </Spec>

      <section id="themes" className="gallery__spec" data-theme="dark" aria-labelledby="themes-h">
        <div className="gallery__dark">
          <Eyebrow tone="accent">Step 6</Eyebrow>
          <Text variant="h2" id="themes-h">
            Dark theme (AI Twin section)
          </Text>
          <Text variant="body" muted>
            The same components, with only the semantic tokens remapped.
          </Text>
          <div className="cluster">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="soft">Soft</Button>
            <Button variant="ghost">Ghost</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="cluster">
            <Tag>Neutral</Tag>
            <Tag tone="accent">Accent</Tag>
            <Tag tone="berry">Berry</Tag>
            <Tag tone="dashed">Dashed</Tag>
          </div>
          {bubbles}
          <ChatComposer onSubmit={none} />
        </div>
      </section>
    </div>
  );
}
