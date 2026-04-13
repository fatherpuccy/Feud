import { getGameSlug, getPlayUrl } from '../../lib/gamePlayUrl';

describe('gamePlayUrl', () => {
  describe('getGameSlug', () => {
    it('returns slug from game.slug', () => {
      expect(getGameSlug({ slug: 'trivia-blast' })).toBe('trivia-blast');
    });

    it('returns slug from game.game_slug when slug is missing', () => {
      expect(getGameSlug({ game_slug: 'quiz-rush' })).toBe('quiz-rush');
    });

    it('returns empty string for null game', () => {
      expect(getGameSlug(null)).toBe('');
      expect(getGameSlug(undefined)).toBe('');
    });

    it('returns empty string when no slug fields exist', () => {
      expect(getGameSlug({})).toBe('');
    });

    it('normalizes slug to lowercase and strips special chars', () => {
      // The regex replaces one or more non-alphanumeric chars with single dash
      expect(getGameSlug({ slug: 'My Game! V2' })).toBe('my-game-v2');
    });
  });

  describe('getPlayUrl', () => {
    it('returns empty string for null game', () => {
      expect(getPlayUrl(null)).toBe('');
    });

    it('returns absolute play_url unchanged', () => {
      const game = { slug: 'test', play_url: 'https://cdn.example.com/game.html' };
      expect(getPlayUrl(game)).toBe('https://cdn.example.com/game.html');
    });

    it('returns play_url starting with / unchanged', () => {
      const game = { slug: 'test', play_url: '/games/test/index.html' };
      expect(getPlayUrl(game)).toBe('/games/test/index.html');
    });

    it('normalizes relative play_url with games/ prefix', () => {
      const game = { slug: 'test', play_url: 'games/test/index.html' };
      expect(getPlayUrl(game)).toBe('/games/test/index.html');
    });

    it('builds default URL from slug when no play_url', () => {
      const game = { slug: 'trivia-blast' };
      expect(getPlayUrl(game)).toBe('/games/trivia-blast/index.html');
    });

    it('returns empty string when no slug and no play_url', () => {
      expect(getPlayUrl({})).toBe('');
    });
  });
});
