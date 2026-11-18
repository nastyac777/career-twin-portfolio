import Button from "../ui/Button";
import Card from "../ui/Card";
import Text from "../ui/Text";

export default function FallbackNotice({ onRetry }: { onRetry?: () => void }) {
  return (
    <Card accent role="alert">
      <div className="cluster">
        <Text variant="small">Something went wrong while preparing that answer. Nothing was lost.</Text>
        {onRetry && (
          <Button variant="soft" size="sm" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    </Card>
  );
}
