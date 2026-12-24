import {
  IconBackspace,
  IconCornerDownLeft,
  IconKeyboard,
} from '@tabler/icons-react';
import { useEffect, useRef, type ReactNode, type SyntheticEvent } from 'react';
import { useLanguage } from '../i18n/LanguageProvider';
import type { Language } from '../i18n/types';
import { durations } from '../tokens';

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
  /** On each press, and again and again while it is held. */
  onBackspace: () => void;
  onEnter: () => void;
  /** Adds a key that asks for the phone's own keyboard, for other scripts. */
  onSystemKeyboard?: () => void;
  /** A short vibration on each key press, where the browser can (not iOS). */
  haptics?: boolean;
};

// Mouse events too: browsers differ on which of the two moves the focus.
const keepFocus = (e: SyntheticEvent) => e.preventDefault();

/** Erases as it is pressed, and again and again while it is held. */
function BackspaceKey({
  onBackspace,
  haptics,
}: Pick<OnScreenKeyboardProps, 'onBackspace' | 'haptics'>) {
  const { t } = useLanguage();
  const buzz = () => {
    if (haptics) navigator.vibrate?.(10);
  };

  // The newest one: the game's may only know the text of its own render.
  const erase = useRef(onBackspace);
  useEffect(() => {
    erase.current = onBackspace;
  });
  const timer = useRef<number>();
  const pressed = useRef(false);
  // One timer id for both: browsers share them between timeouts and intervals.
  const stop = () => window.clearInterval(timer.current);
  useEffect(() => {
    document.addEventListener('visibilitychange', stop);
    return () => {
      document.removeEventListener('visibilitychange', stop);
      stop();
    };
  }, []);
  return (
    <button
      type="button"
      tabIndex={-1}
      className="wide hold"
      aria-label={t('Backspace')}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        // A finger is held to the key by default, and would never leave it.
        const target = e.target as Element;
        if (target.hasPointerCapture?.(e.pointerId))
          target.releasePointerCapture(e.pointerId);
        stop();
        pressed.current = true;
        buzz();
        erase.current();
        timer.current = window.setTimeout(() => {
          timer.current = window.setInterval(
            () => erase.current(),
            durations.keyRepeat,
          );
        }, durations.keyRepeatDelay);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onPointerLeave={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // The press has erased already; a real key or a screen reader has not.
        if (e.detail === 0 || !pressed.current) {
          buzz();
          erase.current();
        }
        pressed.current = false;
      }}
    >
      <IconBackspace />
    </button>
  );
}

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
          {i === 2 && (
            <BackspaceKey onBackspace={onBackspace} haptics={haptics} />
          )}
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
