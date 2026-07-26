import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/reset-password'

export const Route = createFileRoute('/_auth/reset-password')({
  component: Page,
})
