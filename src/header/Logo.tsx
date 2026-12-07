import { Flex, Title, Image } from '@mantine/core';
import santaHat from '../assets/santa-hat.png';
import { useChristmas } from '../christmas/ChristmasProvider';
import { useGameConfig } from '../game/config';

export function Logo() {
  const { christmas } = useChristmas();
  const { name, logo } = useGameConfig();

  return (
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
        {name.toUpperCase()}
      </Title>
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
}
