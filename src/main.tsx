import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import App from './App';
import { initAnalytics } from './analytics';
import './styles/base.css';

const el = document.getElementById('root');
if (!el) throw new Error('#root not found');

initAnalytics();

createRoot(el).render(
  <StrictMode>
    <App />
    <Analytics />
  </StrictMode>,
);
