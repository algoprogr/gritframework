import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/support'

export const Route = createFileRoute('/_dashboard/system/support/')({
  component: Page,
})
