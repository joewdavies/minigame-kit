import { Badge, Card, Flex, Text } from '@mantine/core';

/** The card holding a game's clues, and afterwards its factsheet. */
export function ClueCard({
  title,
  badge,
  children,
}: {
  title: string;
  /** For example "2 / 6". */
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <Card w="100%" withBorder shadow="xs" p="sm">
      <Flex direction="column" gap={4}>
        <Flex align="center" justify="space-between">
          <Text fw={600}>{title}</Text>
          {badge && (
            <Badge variant="light" color="gray">
              {badge}
            </Badge>
          )}
        </Flex>
        {children}
      </Flex>
    </Card>
  );
}
