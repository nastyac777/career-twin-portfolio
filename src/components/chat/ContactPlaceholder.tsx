import Panel from "../ui/Panel";
import Tag from "../ui/Tag";
import Text from "../ui/Text";

/** Stand-in for the contact form, which is built in Cycle 2 (plan 4.9). Sends nothing. */
export default function ContactPlaceholder({ onClose, inline = false }: { onClose: () => void; inline?: boolean }) {
  return (
    <Panel title="Contact Nastya" onClose={onClose} inline={inline}>
      <div className="stack">
        <Tag tone="dashed">Placeholder</Tag>
        <Text>
          The contact form is not built yet in this preview. When it exists, you will write the message
          yourself, review exactly what will be sent, and send it. The AI representative will never send
          anything for you.
        </Text>
      </div>
    </Panel>
  );
}
