// The list under a world map: the map itself is for sighted players only.
import { countriesMap, getCountryName } from '../countries/countries';
import { useLanguage } from '../i18n/LanguageProvider';
import type { Language } from '../i18n/types';
import classes from './StatsModal.module.css';

function regionName(code: string, language: Language) {
  const country = countriesMap.get(code);
  if (country) return getCountryName(country, language);
  // Territories the guessing games do not list. `of` throws on other shapes.
  return /^[A-Z]{2}$/.test(code)
    ? (new Intl.DisplayNames([language], { type: 'region' }).of(code) ?? code)
    : code;
}

export function CountryList({
  summary,
  codes,
  names,
}: {
  /** What opens the list, already translated: "View countries covered". */
  summary: string;
  /** The codes of the world map (ISO 3166-1 alpha-2, Greece EL), each once. */
  codes: readonly string[];
  /** Names to use instead of the kit's, by code. */
  names?: ReadonlyMap<string, string>;
}) {
  const { language } = useLanguage();
  const rows = codes
    .map((code) => ({
      code,
      name: names?.get(code) ?? regionName(code, language),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, language));
  return (
    <details className={classes.countryList}>
      <summary>{summary}</summary>
      <ul>
        {rows.map(({ code, name }) => (
          <li key={code}>{name}</li>
        ))}
      </ul>
    </details>
  );
}
