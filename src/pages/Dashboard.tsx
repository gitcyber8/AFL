import { topics } from '../topics';
import { TopicCard } from '../shared/ui/TopicCard';

export function Dashboard() {
  return (
    <div>
      <h1 className="text-3xl font-bold">Learning dashboard</h1>
      <p className="mt-2 max-w-2xl text-mist-300">
        Ten topics, listed in a suggested order. Open a topic to read its scope and definitions, then continue to its simulator and practice pages.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {topics.map((t) => <TopicCard key={t.id} topic={t} />)}
      </div>
    </div>
  );
}
