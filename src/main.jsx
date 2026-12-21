import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ToastContainer } from 'react-toastify';
import { BrowserRouter } from 'react-router-dom';
import { Router } from './routes';
import AppProvider from './hooks';
import { Elements } from '@stripe/react-stripe-js';

import GlobalStyles from './styles/GlobalStyles';
import stripePromise from './Config/stripeConfig.js';
import { ThemeProvider } from 'styled-components';
import { standardTheme } from './styles/themes/standard.js';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider theme={standardTheme}>
      <BrowserRouter>
        <AppProvider>
          <Elements stripe={stripePromise}>
            <Router />
          </Elements>
          <GlobalStyles />
          <ToastContainer autoClose={2000} theme="dark" />
        </AppProvider>
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>,
);
