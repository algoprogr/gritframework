import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/security'

export const Route = createFileRoute('/_dashboard/system/security')({
  component: Page,
})
