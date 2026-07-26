import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/callback'

export const Route = createFileRoute('/_auth/callback')({
  component: Page,
})
