import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import EditApplication from './pages/EditApplication';
import NewApplication from './pages/NewApplication';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="applications/new" element={<NewApplication />} />
        <Route path="applications/:id/edit" element={<EditApplication />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
