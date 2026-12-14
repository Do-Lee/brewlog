import { Text } from "@astryxdesign/core/Text";

export function BrewDescription({ summary, notes }: { summary: string; notes?: string | null }) {
  return <>
    <Text type="supporting" display="block" color="secondary">{summary}</Text>
    {notes?.trim() && (
      <Text display="block" maxLines={1} hasTruncateTooltip={false}>{notes.trim()}</Text>
    )}
  </>;
}
