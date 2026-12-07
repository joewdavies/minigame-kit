// Words for screen readers only. One live region is on the page from the start,
// because a region that arrives with its text is often not read.
import { VisuallyHidden } from '@mantine/core';
import { useEffect, useState } from 'react';
import { durations } from '../tokens';

const listeners = new Set<(text: string) => void>();
let pending: string[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;

/** Say something politely. Messages close together are read as one. */
export function announce(message: string): void {
  pending.push(message);
  clearTimeout(timer);
  timer = setTimeout(() => {
    const text = pending.join(' ');
    pending = [];
    listeners.forEach((listener) => listener(text));
  }, durations.announce);
}

export function Announcer() {
  const [text, setText] = useState('');
  useEffect(() => {
    listeners.add(setText);
    return () => {
      listeners.delete(setText);
    };
  }, []);
  return (
    <VisuallyHidden>
      <span role="status" data-testid="announcer">
        {text}
      </span>
    </VisuallyHidden>
  );
}
