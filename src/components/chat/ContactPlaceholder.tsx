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
          This preview does not include a contact form. There is nothing to fill in, and nothing on this
          page can be submitted or sent. To reach Nastya now, use the email in the header.
        </Text>
      </div>
    </Panel>
  );
}
