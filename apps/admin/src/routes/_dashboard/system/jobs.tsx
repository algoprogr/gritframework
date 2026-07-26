import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/jobs'

export const Route = createFileRoute('/_dashboard/system/jobs')({
  component: Page,
})
