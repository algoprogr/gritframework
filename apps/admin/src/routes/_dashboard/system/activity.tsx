import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/activity'

export const Route = createFileRoute('/_dashboard/system/activity')({
  component: Page,
})
