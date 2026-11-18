import Button from "../ui/Button";

/** A citation is a small secondary button. No separate "chip" look exists. */
export default function CitationChip({ id, onOpen }: { id: string; onOpen: (id: string) => void }) {
  return (
    <Button variant="soft" size="sm" aria-label={`Open evidence for claim ${id}`} onClick={() => onOpen(id)}>
      {id}
    </Button>
  );
}
