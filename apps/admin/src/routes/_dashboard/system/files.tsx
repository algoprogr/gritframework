import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/files'

export const Route = createFileRoute('/_dashboard/system/files')({
  component: Page,
})
