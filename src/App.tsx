import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './shared/layout/AppShell';
import { Home } from './pages/Home';
import { Dashboard } from './pages/Dashboard';
import { TopicWorkspace } from './pages/TopicWorkspace';
import { SimulatorsHub } from './pages/SimulatorsHub';
import { SimulatorPage } from './pages/SimulatorPage';
import { PracticeHub } from './pages/PracticeHub';
import { PracticeTopic } from './pages/PracticeTopic';
import { Sources } from './pages/Sources';
import { NotFound } from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        <Route path="learn" element={<Dashboard />} />
        <Route path="learn/:topicId" element={<TopicWorkspace />} />
        <Route path="simulators" element={<SimulatorsHub />} />
        <Route path="simulator" element={<Navigate to="/simulators" replace />} />
        <Route path="simulator/:topicId" element={<SimulatorPage />} />
        <Route path="practice" element={<PracticeHub />} />
        <Route path="practice/:topicId" element={<PracticeTopic />} />
        <Route path="sources" element={<Sources />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
