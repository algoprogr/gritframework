import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/resources/users'

export const Route = createFileRoute('/_dashboard/resources/users/')({
  component: Page,
})
