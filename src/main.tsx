import './polyfills';
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.tsx'
import { ThemeProvider } from '@/context/theme-provider'
import { LanguageProvider } from '@/context/language-provider'
import { WDKProvider } from '@/context/WDKProvider'
import { ExternalBCHWalletProvider } from '@/context/ExternalBCHWalletProvider'
import { BCHWalletProvider } from '@/context/BCHWalletProvider'
import { BCHSwapProvider } from '@/context/BCHSwapContext'
import { Toaster } from '@/components/ui/sonner'
import './index.css'
import { SolanaWalletProvider } from '@/context/SolanaWalletProvider'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '@/lib/queryClient'

ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
        <QueryClientProvider client={queryClient}>
            <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
                <LanguageProvider>
                    <WDKProvider>
                        <ExternalBCHWalletProvider>
                            <BCHWalletProvider>
                                <SolanaWalletProvider>
                                    <BCHSwapProvider>
                                        <App />
                                        <Toaster />
                                    </BCHSwapProvider>
                                </SolanaWalletProvider>
                            </BCHWalletProvider>
                        </ExternalBCHWalletProvider>
                    </WDKProvider>
                </LanguageProvider>
            </ThemeProvider>
        </QueryClientProvider>
    </React.StrictMode>,
);
