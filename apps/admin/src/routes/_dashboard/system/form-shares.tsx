import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/form-shares'

export const Route = createFileRoute('/_dashboard/system/form-shares')({
  component: Page,
})
