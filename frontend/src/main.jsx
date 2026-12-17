import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './theme-engine.jsx';
import { ANIMATIONS_CSS } from './theme-engine.jsx';
import App from './App.jsx';
import './index.css';

const style = document.createElement('style');
style.textContent = ANIMATIONS_CSS;
document.head.appendChild(style);

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <ThemeProvider defaultTheme="midnight">
      <App />
    </ThemeProvider>
  </BrowserRouter>
);
