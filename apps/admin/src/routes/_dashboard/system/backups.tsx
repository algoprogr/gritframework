import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/backups'

export const Route = createFileRoute('/_dashboard/system/backups')({
  component: Page,
})
