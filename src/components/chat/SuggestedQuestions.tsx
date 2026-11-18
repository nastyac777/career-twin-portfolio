import Button from "../ui/Button";

export default function SuggestedQuestions({
  questions,
  onPick,
  disabled = false,
}: {
  questions: string[];
  onPick: (q: string) => void;
  disabled?: boolean;
}) {
  if (questions.length === 0) return null;
  return (
    <div role="group" aria-label="Suggested questions" className="suggested">
      {questions.map((q) => (
        <Button key={q} variant="soft" size="sm" disabled={disabled} onClick={() => onPick(q)}>
          {q}
        </Button>
      ))}
    </div>
  );
}
