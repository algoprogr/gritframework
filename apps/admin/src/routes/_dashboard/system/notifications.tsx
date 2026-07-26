import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/notifications'

export const Route = createFileRoute('/_dashboard/system/notifications')({
  component: Page,
})
