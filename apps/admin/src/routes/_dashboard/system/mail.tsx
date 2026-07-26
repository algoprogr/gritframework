import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/system/mail'

export const Route = createFileRoute('/_dashboard/system/mail')({
  component: Page,
})
