import { createRootRoute, Outlet } from '@tanstack/react-router'
import NotFound from '@/pages/not-found'

export const Route = createRootRoute({
  component: () => <Outlet />,
  // Unmatched URLs render the same branded 404 the Next.js admin ships,
  // instead of TanStack's bare "Not Found" text.
  notFoundComponent: NotFound,
})
