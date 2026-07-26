import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system'

export const Route = createFileRoute('/_dashboard/system/')({
  component: Page,
})
