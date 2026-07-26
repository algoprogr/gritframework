import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/roles'

export const Route = createFileRoute('/_dashboard/system/roles')({
  component: Page,
})
