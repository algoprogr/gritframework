import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/access-reviews'

export const Route = createFileRoute('/_dashboard/system/access-reviews')({
  component: Page,
})
