import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './design-system.js';
import { ANIMATIONS_CSS } from './design-system.js';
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
