import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/settings/dashboard'

export const Route = createFileRoute('/_dashboard/settings/dashboard')({
  component: Page,
})
