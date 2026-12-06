import { useGameSession } from '@/games/useGameSession';
import { nextTrainEngine } from './engine';
import { FlowView } from './FlowView';
import { RushView } from './RushView';

export default function NextTrain() {
  const session = useGameSession(nextTrainEngine);
  return session.state.mode === 'flow' ? <FlowView session={session} /> : <RushView session={session} />;
}
