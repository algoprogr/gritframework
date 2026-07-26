import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/profile'

export const Route = createFileRoute('/_dashboard/profile')({
  component: Page,
})
