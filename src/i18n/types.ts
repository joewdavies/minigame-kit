export type Language = 'en' | 'es' | 'fr' | 'de';
export type Translations = Partial<Record<Language, Record<string, string>>>;
