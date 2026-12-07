/** 160px flags; Statle's code for Greece is EL. */
export const getFlagURL = (code: string): string => {
  const lower = code.toLowerCase();
  return `https://flagcdn.com/w160/${lower === 'el' ? 'gr' : lower}.png`;
};
