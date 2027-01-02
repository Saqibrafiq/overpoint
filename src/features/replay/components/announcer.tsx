import { useTranslations } from 'next-intl';
import { scoreText } from '@/shared/ui/cricket/score-text';
import { latestOverEnd, locate, type Position, type Replay } from '../domain/replay';
import { useCricketText } from '@/shared/ui/cricket/use-cricket-text';
import { useInningsName } from './innings-name';

interface AnnouncerProps {
  replay: Replay;
  position: Position;
  isPlaying: boolean;
}

/**
 * Tells screen readers what happened: every ball the visitor moves to, but only whole overs while
 * the replay plays, which would be too much to listen to.
 */
export function Announcer({ replay, position, isPlaying }: AnnouncerProps) {
  const t = useTranslations('replay');
  const { describe } = useCricketText();
  const inningsName = useInningsName();

  const scoreAt = ({ state }: Position) =>
    scoreText({ ...state, maxWickets: state.rules.maxWickets });

  const describeOver = () => {
    const step = latestOverEnd(replay, position.step);
    if (step === null) return '';
    const over = locate(replay, step);
    const values = { team: over.innings.team, score: scoreAt(over) };
    if (over.balls === over.innings.balls.length) return t('announce.innings', values);
    return t('announce.over', { ...values, number: over.state.completedOvers });
  };

  const describeBall = () => {
    const { ball, innings } = position;
    if (!ball) return t('player.before', { innings: inningsName(innings) });
    const values = { label: ball.label, ball: describe(ball.delivery), score: scoreAt(position) };
    return t('announce.ball', values);
  };

  return (
    <p role="status" className="sr-only">
      {isPlaying ? describeOver() : describeBall()}
    </p>
  );
}
