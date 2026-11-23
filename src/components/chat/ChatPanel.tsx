import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CONTACT_EMAIL } from "../../site/site";
import { OPENING_DISCLOSURE, boundHistory, createScriptedAgent, starterQuestions } from "../../twin/agent";
import type { Agent, AnswerKind, Bundle, Turn, TwinAnswer } from "../../twin/types";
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
  /** Simulated thinking time for the scripted agent. */
  latencyMs?: number;
  /** Defaults to scripted. "ai" asks the local server, which stays off unless TWIN_AI=1. */
  mode?: "scripted" | "ai";
}

/**
 * The visitor-facing Twin chat (SPEC-TWIN-001). History lives only in this component (browser
 * memory): nothing is stored, and Restart clears everything.
 */
const ANSWER_KINDS = new Set<AnswerKind>([
  "answer",
  "info",
  "uncertain",
  "clarify",
  "out_of_scope",
  "refusal",
  "contact",
]);

function acceptRemote(data: unknown, bundle: Bundle): { answer: TwinAnswer; source: string; modelCalled: boolean; stopped: string | null } | null {
  if (!data || typeof data !== "object") return null;
  const record = data as { answer?: Partial<TwinAnswer>; source?: unknown; modelCalled?: unknown; stopped?: unknown };
  const answer = record.answer;
  if (!answer || typeof answer.text !== "string" || !answer.kind || !ANSWER_KINDS.has(answer.kind)) return null;
  if (!Array.isArray(answer.citations) || answer.citations.some((id) => typeof id !== "string" || !bundle.claims.some((claim) => claim.id === id))) {
    return null;
  }
  if (answer.kind === "answer" && answer.citations.length === 0) return null;
  return {
    answer: {
      kind: answer.kind,
      text: answer.text.slice(0, 1500),
      citations: answer.citations,
      followUps: Array.isArray(answer.followUps) ? answer.followUps.filter((item): item is string => typeof item === "string").slice(0, 3) : [],
      uiAction: answer.uiAction === "open_contact" ? "open_contact" : undefined,
    },
    source: record.source === "model" ? "model" : "scripted",
    modelCalled: record.modelCalled === true,
    stopped: typeof record.stopped === "string" ? record.stopped : null,
  };
}

function noticeFor(result: { source: string; modelCalled: boolean; stopped: string | null }): string | null {
  if (result.stopped === "rate") return "You've reached the limit for now. This answer uses the reviewed information.";
  if (result.stopped === "budget" || result.stopped === "free_tier") {
    return "The AI assistant is paused. This answer uses the reviewed information.";
  }
  if (result.source === "scripted" && result.modelCalled) return "That response wasn't reliable, so this is the reviewed answer.";
  return null;
}

export default function ChatPanel({ bundle, agent, latencyMs = 450, mode = "scripted" }: ChatPanelProps) {
  const activeAgent = useMemo(() => agent ?? createScriptedAgent(bundle), [agent, bundle]);
  const starters = useMemo(() => starterQuestions(bundle, 4), [bundle]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState(false);
  const [failedQuestion, setFailedQuestion] = useState<string | null>(null);
  const [evidenceId, setEvidenceId] = useState<string | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const turnsRef = useRef<Turn[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  turnsRef.current = turns;

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    const lastMessage = log.querySelector(".msg:last-of-type");
    const target =
      lastMessage?.querySelector<HTMLElement>(".msg__actions") ??
      lastMessage?.querySelector<HTMLElement>(".msg__meta") ??
      log.lastElementChild;
    if (target && typeof target.scrollIntoView === "function") target.scrollIntoView({ block: "nearest" });
  }, [turns, pending, failedQuestion, notice]);

  const run = useCallback(
    (question: string, history: Turn[]) => {
      setFailedQuestion(null);
      setNotice(null);
      setPending(true);
      if (mode !== "ai") {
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
        return;
      }
      void (async () => {
        const reviewed = "The AI assistant is unavailable. This answer uses the reviewed information.";
        const useReviewed = (nextNotice: string) => {
          const answer = createScriptedAgent(bundle).respond(question, boundHistory(history));
          setTurns((current) => [...current, { role: "twin", text: answer.text, answer }]);
          setNotice(nextNotice);
        };
        try {
          const response = await fetch("/api/talk", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              message: question,
              history: boundHistory(history).map((turn) => ({
                role: turn.role,
                text: turn.text,
                answer: turn.answer
                  ? { kind: turn.answer.kind, text: turn.answer.text, citations: turn.answer.citations }
                  : undefined,
              })),
            }),
          });
          const data = await response.json().catch(() => null);
          if (!response.ok || data === null) {
            useReviewed(reviewed);
            return;
          }
          const accepted = acceptRemote(data, bundle);
          if (!accepted) {
            useReviewed("That response wasn't reliable, so this is the reviewed answer.");
            return;
          }
          setTurns((current) => [...current, { role: "twin", text: accepted.answer.text, answer: accepted.answer }]);
          setNotice(noticeFor(accepted));
        } catch {
          useReviewed(reviewed);
        } finally {
          setPending(false);
        }
      })();
    },
    [activeAgent, bundle, latencyMs, mode],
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
    setNotice(null);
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
            <Tag tone="accent">Beta</Tag>
            <Tag>AI assistant, not Nastya</Tag>
            {bundle.source === "fixture" && <Tag tone="dashed">Preview · synthetic content</Tag>}
            <a className="chat__mail" href={`mailto:${CONTACT_EMAIL}`}>
              <Text variant="label" as="span">Email Nastya</Text>
            </a>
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
            {notice && (
              <Text variant="small" muted as="div" role="status">
                {notice}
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
