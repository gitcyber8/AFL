import { Link } from 'react-router-dom';

export function NotFound() {
  return (
    <div className="panel mx-auto mt-10 max-w-lg p-8 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-mist-300">That address does not match any page or topic. Pick a topic from the dashboard instead.</p>
      <Link to="/learn" className="btn-primary mt-6">Open the dashboard</Link>
    </div>
  );
}
