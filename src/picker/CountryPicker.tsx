import { ActionIcon, Autocomplete, Button, Flex, Tooltip } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { IconDice5Filled, IconSearch } from '@tabler/icons-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Country, getCountryName } from '../countries/countries';
import { useLanguage } from '../i18n/LanguageProvider';
import { OnScreenKeyboard } from '../keyboard/OnScreenKeyboard';
import { durations } from '../tokens';
import { COUNTRY_ALIASES } from './aliases';
import {
  animateDiceRoll,
  cleanupDiceRollTimer,
  DICE_ANIMATION_DURATION,
} from './dice';
import { fuzzyCountryFilter, normalize } from './filter';
import useFocusOnKey from './useFocusOnKey';

export type CountryPickerProps = {
  countries: Country[];
  value: string;
  setValue: (value: string) => void;
  /** English names already guessed. */
  guesses: string[];
  /** A valid, new country was submitted (its English name). */
  onGuess: (name: string) => void;
  /** The dice settled on a country. */
  onRoll?: () => void;
  /** On a touch screen, the kit's keyboard in place of the phone's own. */
  onScreenKeyboard?: boolean;
};

function findCountryByName(
  countries: Country[],
  value: string,
  language: Parameters<typeof getCountryName>[1],
) {
  const normalized = normalize(value);
  // A real name wins over another country's alias.
  return (
    countries.find((country) =>
      [country.name, getCountryName(country, language)].some(
        (name) => normalize(name) === normalized,
      ),
    ) ??
    countries.find((country) =>
      COUNTRY_ALIASES[country.name]?.some(
        (alias) => normalize(alias) === normalized,
      ),
    )
  );
}

function localizedCountryName(
  countries: Country[],
  name: string,
  language: Parameters<typeof getCountryName>[1],
) {
  const country = countries.find((item) => item.name === name);
  return country ? getCountryName(country, language) : name;
}

export function CountryPicker({
  countries,
  value,
  setValue,
  guesses,
  onGuess,
  onRoll,
  onScreenKeyboard = false,
}: CountryPickerProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const autoCompleteRef = useRef<HTMLInputElement>(null);
  const diceRef = useRef<HTMLButtonElement>(null);
  const flickIntervalRef = useRef<number | null>(null);
  const flickTimeoutRef = useRef<number | null>(null);
  const { t, language } = useLanguage();
  const [listOpen, setListOpen] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const coarse = useMediaQuery('(pointer: coarse)', false, {
    getInitialValueInEffect: false,
  });
  const touch = onScreenKeyboard && coarse;
  /** The keyboard in use while the input has the focus. */
  const [keyboard, setKeyboard] = useState<'ours' | 'system'>();
  const ours = touch && keyboard === 'ours';

  // Just above the keyboard, so that the clues have the rest of the screen.
  useEffect(() => {
    if (ours) rowRef.current?.scrollIntoView({ block: 'end' });
  }, [ours]);

  // New suggestions start at the best match.
  useEffect(() => {
    const list = rowRef.current?.querySelector('[role="listbox"]');
    if (touch && list) list.scrollLeft = 0;
  }, [touch, value]);

  /** Our keyboard types at the caret, as a real one does. */
  function type(text: string, erase = 0) {
    const input = autoCompleteRef.current!;
    const end = input.selectionEnd!;
    let start = input.selectionStart!;
    if (start === end) start = Math.max(0, start - erase);
    input.setRangeText(text, start, end, 'end');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function askSystemKeyboard() {
    // Focused anew: a phone only opens its keyboard on focus.
    autoCompleteRef.current!.blur();
    flushSync(() => setKeyboard('system'));
    autoCompleteRef.current!.focus();
  }

  // Mantine says whether the list is open only in a data attribute, and
  // overwrites an aria-expanded passed as a prop.
  useEffect(() => {
    autoCompleteRef.current?.setAttribute('aria-expanded', String(listOpen));
  }, [listOpen]);

  const handleCountrySubmit = useCallback(() => {
    const trimmed = value.trim();
    const match = findCountryByName(countries, trimmed, language);

    if (!trimmed) {
      notifications.show({
        color: 'red',
        title: t('No country selected'),
        message: t('Please select a country'),
      });
      return;
    }

    if (!match) {
      notifications.show({
        color: 'red',
        title: t('Country not found'),
        message: t('Please select a valid country'),
      });
      return;
    }

    const selectedName = match.name; // always the canonical name

    if (guesses.includes(selectedName)) {
      notifications.show({
        color: 'red',
        title: t('Already guessed'),
        message: t('Please select a different country'),
      });
      return;
    }
    onGuess(selectedName);
    // On touch screens close the keyboard, so the new clue is not under it.
    if (window.matchMedia?.('(pointer: coarse)').matches) {
      autoCompleteRef.current?.blur();
    }
  }, [value, countries, language, t, guesses, onGuess]);

  useEffect(() => {
    const autoComplete = autoCompleteRef.current;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        const trimmed = value.trim();
        const match = findCountryByName(countries, trimmed, language);
        if (match) {
          // set the value to canonical name (optional) then submit
          setValue(match.name);
          handleCountrySubmit();
        }
      }
    };

    autoComplete?.addEventListener('keydown', handleKeyDown);
    return () => {
      autoComplete?.removeEventListener('keydown', handleKeyDown);
    };
  }, [value, countries, language, handleCountrySubmit, setValue]);

  useFocusOnKey('/', autoCompleteRef);

  function handleKeyboardOptionSubmit(newValue: string) {
    // newValue comes from an option (should already be the canonical name),
    // but trim just in case and set the canonical form from countries list.
    const trimmed = newValue.trim();
    const match = findCountryByName(countries, trimmed, language);
    setValue(match ? match.name : trimmed);
  }

  const autoItems = countries.map((c) => {
    const aliases = COUNTRY_ALIASES[c.name] ?? [];
    const displayName = getCountryName(c, language);
    return {
      value: displayName, // what gets inserted on select
      // Mantine drops extra fields (like keywords) from items that have no label
      label: displayName,
      // whole names, so that typing one exactly puts it first
      terms: [displayName, c.name, ...aliases].map(normalize),
      // a hidden searchable field with normalized name + aliases + code
      keywords: [displayName, c.name, ...aliases, c.code ?? '']
        .map(normalize)
        .join(' '),
    };
  });

  // ---------- roll-the-dice helper ----------
  function pickRandomCountryName(): string | null {
    const remaining = countries
      .map((c) => c.name)
      .filter((n) => !guesses.includes(n));
    if (remaining.length === 0) return null;
    const idx = Math.floor(Math.random() * remaining.length);
    return remaining[idx]!;
  }

  function handleRollClick() {
    // If button already animating, do nothing
    if (diceRef.current?.dataset.rolling === 'true') return;

    // trigger the visual roll animation you already have
    animateDiceRoll(diceRef.current);

    const remaining = countries
      .map((c) => c.name)
      .filter((n) => !guesses.includes(n));

    if (remaining.length === 0) {
      notifications.show({
        color: 'yellow',
        title: t('No countries left'),
        message: t('You have guessed everything!'),
      });
      return;
    }

    // pick final result now (deterministic)
    const finalPick = pickRandomCountryName();
    if (!finalPick) return;

    // Respect reduced-motion: avoid flicking if user prefers reduced motion
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // clear any previous flicking
    if (flickIntervalRef.current) {
      window.clearInterval(flickIntervalRef.current);
      flickIntervalRef.current = null;
    }
    if (flickTimeoutRef.current) {
      window.clearTimeout(flickTimeoutRef.current);
      flickTimeoutRef.current = null;
    }

    if (!prefersReduced) {
      // Create a shuffled copy so flick looks random
      const shuffled = remaining.slice();
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
      }

      const tickMs = durations.diceTick;
      let pos = 0;

      flickIntervalRef.current = window.setInterval(() => {
        setValue(shuffled[pos % shuffled.length]!);
        pos += 1;
      }, tickMs);

      // stop flicking after the dice animation duration (use the exported constant)
      flickTimeoutRef.current = window.setTimeout(() => {
        if (flickIntervalRef.current) {
          window.clearInterval(flickIntervalRef.current);
          flickIntervalRef.current = null;
        }

        // finalise selection and focus input (keeps previous behaviour)
        setValue(finalPick);

        setTimeout(() => {
          autoCompleteRef.current?.focus();
          const input = autoCompleteRef.current;
          if (input?.setSelectionRange) {
            const len = input.value.length;
            input.setSelectionRange(len, len);
          }
        }, 0);

        notifications.show({
          color: 'gray',
          title: t('You rolled the dice!'),
          message: `${t('selection set to:')} ${localizedCountryName(countries, finalPick, language)}`,
          autoClose: durations.diceToast,
        });

        onRoll?.();
      }, DICE_ANIMATION_DURATION);
    } else {
      // reduced-motion: just set final pick and focus
      setValue(finalPick);
      setTimeout(() => {
        autoCompleteRef.current?.focus();
        const input = autoCompleteRef.current;
        if (input?.setSelectionRange) {
          const len = input.value.length;
          input.setSelectionRange(len, len);
        }
      }, 0);

      notifications.show({
        color: 'gray',
        title: t('You rolled the dice!'),
        message: `${t('selection set to:')} ${localizedCountryName(countries, finalPick, language)}`,
        autoClose: durations.diceToast,
      });

      onRoll?.();
    }
  }
  // ---------- end roll-the-dice ----------

  // CLEANUP
  useEffect(() => {
    return () => {
      if (flickIntervalRef.current) {
        window.clearInterval(flickIntervalRef.current);
        flickIntervalRef.current = null;
      }
      if (flickTimeoutRef.current) {
        window.clearTimeout(flickTimeoutRef.current);
        flickTimeoutRef.current = null;
      }
      // also clear any timer internal to the dice util (robustness)
      if (typeof cleanupDiceRollTimer === 'function') {
        cleanupDiceRollTimer();
      }
    };
  }, []);

  return (
    <>
      <Flex
        ref={rowRef}
        className={touch ? 'mgk-picker-touch' : undefined}
        data-typing={(touch && !!keyboard) || undefined}
        gap={10}
        align={'center'}
        justify={'center'}
        direction={'row'}
        w={'100%'}
      >
        <Autocomplete
          data={autoItems}
          aria-label={t('Country')}
          role="combobox"
          aria-autocomplete="list"
          onDropdownOpen={() => setListOpen(true)}
          onDropdownClose={() => setListOpen(false)}
          placeholder={t('Select country')}
          radius="md"
          size="md"
          onOptionSubmit={handleKeyboardOptionSubmit}
          value={value}
          onChange={setValue}
          ref={autoCompleteRef}
          withScrollArea={false}
          // The list itself scrolls, not the box around it: the list is what the
          // combobox points at, so keyboard and screen reader users reach it.
          // 190 + the box's padding and border keeps it 200px high.
          styles={
            touch
              ? undefined
              : { options: { maxHeight: 190, overflowY: 'auto' } }
          }
          {...(touch && {
            inputMode: keyboard === 'system' ? 'text' : 'none',
            autoCorrect: 'off',
            spellCheck: false,
            onFocus: () => setKeyboard((now) => now ?? 'ours'),
            onBlur: () => setKeyboard(undefined),
            // Upwards: the keyboard is below.
            comboboxProps: {
              position: 'top-start',
              offset: 4,
              middlewares: { flip: false, shift: false },
              withinPortal: false,
            },
          })}
          flex={2}
          inputSize="md"
          leftSection={<IconSearch size={18} />}
          // key bit: custom filter that is accent/alias aware
          filter={fuzzyCountryFilter}
          // (Optional) show more hits
          limit={200}
          rightSectionWidth={44} // reserve space for the dice icon
          rightSection={
            <Tooltip
              label={t('Roll suggestion')}
              withArrow
              openDelay={durations.tooltipDelay}
            >
              <ActionIcon
                size="lg"
                variant="outline"
                onClick={handleRollClick}
                ref={diceRef}
                color="var(--mgk-dice)"
                aria-label={t('Roll suggestion')}
                title={t('Roll suggestion')}
                tabIndex={0}
                style={{
                  border: 'none',
                }}
                onMouseDown={(e) => e.preventDefault()} // prevent input blur on click
              >
                <span className="dice-button-inner" aria-hidden>
                  <span className="dice-wrapper" aria-hidden>
                    <IconDice5Filled size={'100%'} />
                  </span>
                  <span className="dice-shadow" aria-hidden />
                </span>
              </ActionIcon>
            </Tooltip>
          }
        />

        <Button
          size="md"
          ref={btnRef}
          onClick={handleCountrySubmit}
          // The keyboard stays open when the guess is not valid.
          onMouseDown={touch ? (e) => e.preventDefault() : undefined}
        >
          {t('Guess')}
        </Button>
      </Flex>
      {ours && (
        <div className="mgk-keyboard-dock">
          <OnScreenKeyboard
            haptics
            onKey={(key) => type(key)}
            onBackspace={() => type('', 1)}
            onEnter={handleCountrySubmit}
            onSystemKeyboard={askSystemKeyboard}
          />
        </div>
      )}
    </>
  );
}
