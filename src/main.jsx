import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { NotFoundPage } from './components/NotFoundPage.jsx'

const path = window.location.pathname;
let theme = 'light';
try {
  theme = localStorage.getItem('theme') === 'dark' ? 'dark' : 'light';
} catch {
  theme = 'light';
}

document.documentElement.classList.toggle('dark-theme', theme === 'dark');
document.body.classList.toggle('dark-theme', theme === 'dark');

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      {path === '/' ? <App /> : <NotFoundPage />}
    </ErrorBoundary>
  </StrictMode>,
)
