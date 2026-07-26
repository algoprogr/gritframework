import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/resources/blogs'

export const Route = createFileRoute('/_dashboard/resources/blogs/')({
  component: Page,
})
