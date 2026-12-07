import {
  createHistoryService,
  type GameConfig,
} from '@joewdavies/minigame-kit';

export const game: GameConfig = {
  id: 'mygame', // prefixes every storage key: never change it after launch
  name: 'My game',
  firstPuzzle: '2027-01-01',
  maxGuesses: 6,
  url: 'https://joewdavies.github.io/my-game',
  repoUrl: 'https://github.com/joewdavies/my-game',
  logo: { light: './img/icon.svg', dark: './img/icon-darkmode.svg' },
};

export const history = createHistoryService(game.id, game.name);
