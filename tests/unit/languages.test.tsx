// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider, useLanguage } from '../../src/i18n/LanguageProvider';

function Probe() {
  const { language, languages } = useLanguage();
  return (
    <p>
      {language}/{languages.length}
    </p>
  );
}

describe('languages on offer', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(navigator, 'language', 'get').mockReturnValue('fr-FR');
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('follows the browser by default, as before', () => {
    render(
      <LanguageProvider game="g">
        <Probe />
      </LanguageProvider>,
    );
    expect(screen.getByText('fr/4')).toBeTruthy();
  });

  it('with only English, ignores the browser and a saved choice', () => {
    localStorage.setItem('g-lang', 'de');
    render(
      <LanguageProvider game="g" languages={['en']}>
        <Probe />
      </LanguageProvider>,
    );
    expect(screen.getByText('en/1')).toBeTruthy();
    expect(document.documentElement.lang).toBe('en');
  });
});
