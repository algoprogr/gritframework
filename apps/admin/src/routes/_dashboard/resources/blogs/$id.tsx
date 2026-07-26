import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/resources/blog-detail'

export const Route = createFileRoute('/_dashboard/resources/blogs/$id')({
  component: Page,
})
