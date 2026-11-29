import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster
          position="top-center"
          toastOptions={{
            style: { borderRadius: '14px', background: '#1f2a2a', color: '#f7f6f1', fontSize: '14px' },
            success: { iconTheme: { primary: '#8fd3b6', secondary: '#1f2a2a' } },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
