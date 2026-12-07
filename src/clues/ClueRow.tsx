import { Box, Group, Text } from '@mantine/core';

/** One fact: icon, label and value. New ones slide in and pulse once. */
export function ClueRow({
  icon,
  label,
  children,
  isNew,
}: {
  /** A Tabler icon with `size={20}`. */
  icon: React.ReactNode;
  label: string;
  children?: React.ReactNode;
  isNew?: boolean;
}) {
  return (
    <Box
      className={
        isNew ? 'mgk-enter new-clue stat-clue-box' : 'mgk-enter stat-clue-box'
      }
    >
      <Group gap="xs" wrap="nowrap" align="flex-start">
        {icon}
        <Text size="sm" ta="left">
          <Text span fw={600}>
            {label}
            {children ? ':' : ''}{' '}
          </Text>
          <Text span>{children}</Text>
        </Text>
      </Group>
    </Box>
  );
}
