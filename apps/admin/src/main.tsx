import React from 'react'
import ReactDOM from 'react-dom/client'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { routeTree } from './routeTree.gen'
import './globals.css'

// Mirrors the Next.js admin's NEXT_PUBLIC_THEME: index.html bakes in the theme
// picked at scaffold time, and VITE_THEME overrides it at runtime, so changing
// the theme in .env repaints the dashboard without re-scaffolding.
const envTheme = (import.meta as any).env?.VITE_THEME
if (envTheme) {
  document.documentElement.setAttribute('data-theme', envTheme)
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
})

const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </React.StrictMode>,
)
