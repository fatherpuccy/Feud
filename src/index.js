import React from 'react';
import ReactDOM from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import './index.css';
import './responsive.css';
import App from './App';
import reportWebVitals from './reportWebVitals';

// Keep pages in light mode by default.
try {
  document.documentElement.classList.remove('dark-mode');
  localStorage.setItem('theme', 'light');
} catch (_) {
  document.documentElement.classList.remove('dark-mode');
}

const container = document.getElementById('root');
const app = (
  <React.StrictMode>
    <App />
    <Analytics />
    <SpeedInsights />
  </React.StrictMode>
);

ReactDOM.createRoot(container).render(app);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
