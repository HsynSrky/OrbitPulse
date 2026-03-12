import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import CosmicThreat from './pages/CosmicThreat';
import ISSLive from './pages/ISSLive';
import AstroBio from './pages/AstroBio';
import HypothesisGenerator from './pages/HypothesisGenerator';
import './index.css';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<CosmicThreat />} />
          <Route path="/iss-live" element={<ISSLive />} />
          <Route path="/astro-bio" element={<AstroBio />} />
          <Route path="/hypothesis" element={<HypothesisGenerator />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
