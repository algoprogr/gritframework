import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/observability'

export const Route = createFileRoute('/_dashboard/system/observability')({
  component: Page,
})
