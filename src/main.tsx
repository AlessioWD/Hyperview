import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { HyperviewProvider } from './context/HyperviewContext';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <HyperviewProvider>
        <App />
      </HyperviewProvider>
    </BrowserRouter>
  </React.StrictMode>
);
