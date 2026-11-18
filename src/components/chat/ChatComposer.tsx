import { useId, useState } from "react";
import Button from "../ui/Button";
import Text from "../ui/Text";

export const MAX_QUESTION_LENGTH = 500;

export default function ChatComposer({
  onSubmit,
  disabled = false,
  inputRef,
}: {
  onSubmit: (text: string) => void;
  disabled?: boolean;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  const id = useId();
  const [value, setValue] = useState("");
  function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    const text = value.trim();
    if (!text || disabled) return;
    onSubmit(text);
    setValue("");
  }
  return (
    <form onSubmit={submit} autoComplete="off">
      <div className="composer">
        <label htmlFor={id} className="visually-hidden">
          Your question
        </label>
        <input
          id={id}
          ref={inputRef}
          className="field"
          type="text"
          value={value}
          maxLength={MAX_QUESTION_LENGTH}
          placeholder="Ask about Nastya's work…"
          onChange={(e) => setValue(e.target.value)}
        />
        <Button type="submit" disabled={disabled || value.trim() === ""}>
          Send
        </Button>
      </div>
      {value.length > MAX_QUESTION_LENGTH * 0.8 && (
        <Text variant="small" muted className="composer__count" aria-live="polite">
          {value.length} / {MAX_QUESTION_LENGTH}
        </Text>
      )}
    </form>
  );
}
