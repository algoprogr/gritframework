import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/dashboard'

export const Route = createFileRoute('/_dashboard/dashboard')({
  component: Page,
})
