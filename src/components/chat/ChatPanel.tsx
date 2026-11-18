import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { OPENING_DISCLOSURE, boundHistory, createScriptedAgent, starterQuestions } from "../../twin/agent";
import type { Agent, Bundle, Turn } from "../../twin/types";
import Button from "../ui/Button";
import Tag from "../ui/Tag";
import Text from "../ui/Text";
import ChatComposer from "./ChatComposer";
import ContactPlaceholder from "./ContactPlaceholder";
import EvidenceDrawer from "./EvidenceDrawer";
import FallbackNotice from "./FallbackNotice";
import MessageBubble from "./MessageBubble";
import SuggestedQuestions from "./SuggestedQuestions";

export interface ChatPanelProps {
  bundle: Bundle;
  /** Defaults to the deterministic scripted agent used for Checkpoint A0. */
  agent?: Agent;
  /** Simulated thinking time. Real latency replaces this once a model is connected. */
  latencyMs?: number;
}

/**
 * The visitor-facing Twin chat (SPEC-TWIN-001). History lives only in this component (browser
 * memory): nothing is stored, and Restart clears everything.
 */
export default function ChatPanel({ bundle, agent, latencyMs = 450 }: ChatPanelProps) {
  const activeAgent = useMemo(() => agent ?? createScriptedAgent(bundle), [agent, bundle]);
  const starters = useMemo(() => starterQuestions(bundle, 4), [bundle]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState(false);
  const [failedQuestion, setFailedQuestion] = useState<string | null>(null);
  const [evidenceId, setEvidenceId] = useState<string | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const turnsRef = useRef<Turn[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  turnsRef.current = turns;

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const last = logRef.current?.lastElementChild;
    if (last && typeof last.scrollIntoView === "function") last.scrollIntoView({ block: "nearest" });
  }, [turns, pending, failedQuestion]);

  const run = useCallback(
    (question: string, history: Turn[]) => {
      setFailedQuestion(null);
      setPending(true);
      timer.current = setTimeout(() => {
        try {
          const answer = activeAgent.respond(question, boundHistory(history));
          setTurns((t) => [...t, { role: "twin", text: answer.text, answer }]);
        } catch {
          setFailedQuestion(question);
        } finally {
          setPending(false);
        }
      }, latencyMs);
    },
    [activeAgent, latencyMs],
  );

  const ask = useCallback(
    (question: string) => {
      const q = question.trim();
      if (!q || pending) return;
      const history = turnsRef.current;
      setTurns((t) => [...t, { role: "visitor", text: q }]);
      run(q, history);
    },
    [pending, run],
  );

  const retry = useCallback(() => {
    if (failedQuestion === null) return;
    run(failedQuestion, turnsRef.current.slice(0, -1));
  }, [failedQuestion, run]);

  const restart = useCallback(() => {
    clearTimeout(timer.current);
    setTurns([]);
    setPending(false);
    setFailedQuestion(null);
    setEvidenceId(null);
    setContactOpen(false);
    inputRef.current?.focus();
  }, []);

  const evidenceClaim = evidenceId ? bundle.claims.find((c) => c.id === evidenceId) : undefined;
  // Suggestions always live in the dock, under the field: the starters at first, then the
  // follow-ups of the latest answer. While an answer is being prepared they stay, disabled.
  const lastAnswer = turns.map((t) => t.answer).filter(Boolean).at(-1);
  const suggestions = lastAnswer ? lastAnswer.followUps : starters;

  return (
    <section className="chat" aria-label="Ask Nastya's AI representative">
      <div className="container">
        <div className="chat__column">
          <Text variant="body" className="chat__intro">
            {OPENING_DISCLOSURE}
          </Text>

          <div className="chat__meta">
            <Tag>AI assistant, not Nastya</Tag>
            {bundle.source === "fixture" && <Tag tone="dashed">Preview · synthetic content</Tag>}
            <Button variant="ghost" size="sm" onClick={restart}>
              Restart
            </Button>
          </div>

          <div ref={logRef} className="chat__log" role="log" aria-live="polite" aria-label="Conversation">
            {turns.map((turn, i) => (
              <MessageBubble
                key={i}
                turn={turn}
                onCite={setEvidenceId}
                onAction={() => setContactOpen(true)}
              />
            ))}
            {pending && (
              <Text variant="small" muted as="div" role="status" className="thinking">
                <span className="thinking__dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                Preparing an answer…
              </Text>
            )}
            {failedQuestion !== null && <FallbackNotice onRetry={retry} />}
          </div>
        </div>
      </div>

      {evidenceClaim && (
        <EvidenceDrawer
          claim={evidenceClaim}
          synthetic={bundle.source === "fixture"}
          onClose={() => setEvidenceId(null)}
        />
      )}
      {contactOpen && <ContactPlaceholder onClose={() => setContactOpen(false)} />}
      <div className="chat__dock">
        <div className="container">
          <div className="chat__column">
            <ChatComposer onSubmit={ask} disabled={pending} inputRef={inputRef} />
            <SuggestedQuestions questions={suggestions} onPick={ask} disabled={pending} />
          </div>
        </div>
      </div>
    </section>
  );
}
