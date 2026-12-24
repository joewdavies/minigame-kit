import {
  IconBackspace,
  IconCornerDownLeft,
  IconKeyboard,
} from '@tabler/icons-react';
import type { ReactNode, SyntheticEvent } from 'react';
import { useLanguage } from '../i18n/LanguageProvider';
import type { Language } from '../i18n/types';

const QWERTY = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const ROWS: Record<Language, string[]> = {
  en: QWERTY,
  es: QWERTY,
  fr: ['azertyuiop', 'qsdfghjklm', 'wxcvbn'],
  de: ['qwertzuiop', 'asdfghjkl', 'yxcvbnm'],
};

export type OnScreenKeyboardProps = {
  /** A lower-case letter (a to z, no accents) or a space. */
  onKey: (key: string) => void;
  onBackspace: () => void;
  onEnter: () => void;
  /** Adds a key that asks for the phone's own keyboard, for other scripts. */
  onSystemKeyboard?: () => void;
  /** A short vibration on each key press, where the browser can (not iOS). */
  haptics?: boolean;
};

// Mouse events too: browsers differ on which of the two moves the focus.
const keepFocus = (e: SyntheticEvent) => e.preventDefault();

/**
 * A compact keyboard in place of the phone's own; give the text input
 * `inputMode="none"` to keep that one closed. Its keys never take the focus and
 * are not tab stops: a real keyboard types in the input itself.
 */
export function OnScreenKeyboard({
  onKey,
  onBackspace,
  onEnter,
  onSystemKeyboard,
  haptics = false,
}: OnScreenKeyboardProps) {
  const { t, language } = useLanguage();
  const key = (
    label: string,
    onClick: () => void,
    content: ReactNode,
    className?: string,
  ) => (
    <button
      key={label}
      type="button"
      tabIndex={-1}
      className={className}
      aria-label={label}
      onClick={() => {
        if (haptics) navigator.vibrate?.(10);
        onClick();
      }}
    >
      {content}
    </button>
  );
  return (
    <div
      className="mgk-keyboard"
      role="group"
      aria-label={t('Keyboard')}
      onPointerDown={keepFocus}
      onMouseDown={keepFocus}
    >
      {ROWS[language].map((row, i) => (
        <div key={row}>
          {[...row].map((ch) =>
            key(ch.toUpperCase(), () => onKey(ch), ch.toUpperCase()),
          )}
          {i === 2 &&
            key(t('Backspace'), onBackspace, <IconBackspace />, 'wide')}
        </div>
      ))}
      <div>
        {onSystemKeyboard &&
          key(t('System keyboard'), onSystemKeyboard, <IconKeyboard />, 'wide')}
        {key(t('Space'), () => onKey(' '), t('Space'), 'space')}
        {key(t('Enter'), onEnter, <IconCornerDownLeft />, 'wide')}
      </div>
    </div>
  );
}
