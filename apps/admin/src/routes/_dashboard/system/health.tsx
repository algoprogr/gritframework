import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/health'

export const Route = createFileRoute('/_dashboard/system/health')({
  component: Page,
})
