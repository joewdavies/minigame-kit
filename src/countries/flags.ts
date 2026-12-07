/** 160px flags; Statle's codes for Greece and the UK may be EL and UK. */
export const getFlagURL = (code: string): string => {
  const lower = code.toLowerCase();
  const iso = lower === 'el' ? 'gr' : lower === 'uk' ? 'gb' : lower;
  return `https://flagcdn.com/w160/${iso}.png`;
};
