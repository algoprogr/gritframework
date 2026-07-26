import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/ticket'

export const Route = createFileRoute('/_dashboard/system/support/$id')({
  component: Page,
})
