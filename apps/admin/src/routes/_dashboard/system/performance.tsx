import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/performance'

export const Route = createFileRoute('/_dashboard/system/performance')({
  component: Page,
})
