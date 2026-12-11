import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getTopic } from '../topics';
import { DfaSimulator } from '../topics/dfa/DfaSimulator';
import { RegexSimulator } from '../topics/regular-expressions/RegexSimulator';
import { RegularLanguagesSimulator } from '../topics/regular-languages/RegularLanguagesSimulator';
import { ClosureRegularSimulator } from '../topics/closure-regular/ClosureRegularSimulator';
import { PdaSimulator } from '../topics/pda/PdaSimulator';
import { GnfSimulator } from '../topics/gnf/GnfSimulator';
import { CnfSimulator } from '../topics/cnf/CnfSimulator';
import { ClosureCflSimulator } from '../topics/closure-cfl/ClosureCflSimulator';
import { PumpingCflSimulator } from '../topics/pumping-cfl/PumpingCflSimulator';
import { TmSimulator } from '../topics/turing-machine/TmSimulator';
import { NotFound } from './NotFound';

const SIMULATORS: Record<string, () => ReactNode> = {
  dfa: () => <DfaSimulator />,
  'regular-expressions': () => <RegexSimulator />,
  'regular-languages': () => <RegularLanguagesSimulator />,
  'closure-regular': () => <ClosureRegularSimulator />,
  pda: () => <PdaSimulator />,
  gnf: () => <GnfSimulator />,
  cnf: () => <CnfSimulator />,
  'closure-cfl': () => <ClosureCflSimulator />,
  'pumping-cfl': () => <PumpingCflSimulator />,
  'turing-machine': () => <TmSimulator />,
};

export function SimulatorPage() {
  const { topicId } = useParams();
  const topic = getTopic(topicId);
  const renderSim = topicId ? SIMULATORS[topicId] : undefined;

  if (!topic || !renderSim) return <NotFound />;

  return (
    <div className="space-y-5">
      <div className="panel flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip border-volt-400/50 text-volt-400">{topic.difficulty}</span>
            <span className="chip border-iris-400/50 text-iris-400">3D Interactive Lab</span>
            {!topic.inNotes && (
              <span className="chip border-amber-400/50 text-amber-200">Not in your notes</span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{topic.name} simulator</h1>
        </div>
        <Link to={`/learn/${topic.id}`} className="btn-ghost">← Back to topic</Link>
      </div>
      {renderSim()}
    </div>
  );
}