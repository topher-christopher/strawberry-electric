import { useGameSession } from '@/games/useGameSession';
import { nextTrainEngine } from './engine';
import { RushView } from './RushView';

export default function NextTrain() {
  const session = useGameSession(nextTrainEngine);
  return <RushView session={session} />;
}
