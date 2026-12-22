import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './index.css';
import App from './App.tsx';
import { warmForPath } from '@/lib/prefetch';

// Start the opened page's queries while the sign-in check runs; nothing is
// shown until auth confirms the session (`shared-load-cache`).
warmForPath(window.location.pathname);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
