import { Flex, Image, Text, Title } from '@mantine/core';
import santaHat from '../assets/santa-hat.png';
import { useChristmas } from '../christmas/ChristmasProvider';
import { useGameConfig } from '../game/config';

type Props = {
  /** See `Header`. */
  switcher?: React.ReactNode;
};

export function Logo({ switcher }: Props) {
  const { christmas } = useChristmas();
  const { name, logo, edition, byline } = useGameConfig();
  const main = edition ? name.slice(0, -edition.length) : name;

  const title = (
    <Flex
      align={'center'}
      gap={4}
      justify={'center'}
      style={{ position: 'relative' }}
    >
      {/* Both icons stay in the DOM so the browser preloads them; CSS swaps them with no flicker. */}
      <Image
        src={logo.light}
        alt={`${name} logo`}
        width={22}
        height={22}
        darkHidden
        style={{ pointerEvents: 'none' }}
      />
      <Image
        src={logo.dark}
        alt={`${name} logo`}
        width={22}
        height={22}
        lightHidden
        style={{ pointerEvents: 'none', opacity: 0.8 }}
      />
      <Title fw={700} order={3} c="var(--mantine-white)">
        {main.toUpperCase()}
        {edition && (
          <Text span inherit fw={400} c="dimmed">
            {edition.toUpperCase()}
          </Text>
        )}
      </Title>
      {switcher}
      {christmas && (
        <Image
          src={logo.santaHat ?? santaHat}
          alt=""
          aria-hidden="true"
          width={18}
          height={18}
          style={{
            position: 'absolute',
            right: -4,
            top: -4,
            pointerEvents: 'none',
          }}
        />
      )}
    </Flex>
  );
  if (!byline) return title;
  return (
    <Flex direction="column" align="center">
      {title}
      <Text className="mgk-byline">{byline}</Text>
    </Flex>
  );
}
