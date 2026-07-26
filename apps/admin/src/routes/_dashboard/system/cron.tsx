import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/cron'

export const Route = createFileRoute('/_dashboard/system/cron')({
  component: Page,
})
