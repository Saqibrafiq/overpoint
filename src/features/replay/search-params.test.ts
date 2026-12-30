import { describe, expect, it } from 'vitest';
import { replayParsers, serializeReplay } from './search-params';

describe('the ball in the URL', () => {
  it.each(['2-17.3', '1-0.1', '10-49.12'])('accepts %s', (ref) => {
    expect(replayParsers.ball.parse(ref)).toBe(ref);
  });

  it.each(['', '17.3', '2-17', '2-17.3x', '<b>', '222-1.1'])('ignores "%s"', (ref) => {
    expect(replayParsers.ball.parse(ref)).toBeNull();
  });

  it('is left out at the start of the match', () => {
    expect(serializeReplay('/en/match/1', { ball: '2-17.3' })).toBe('/en/match/1?ball=2-17.3');
    expect(serializeReplay('/en/match/1', { ball: null })).toBe('/en/match/1');
  });
});
