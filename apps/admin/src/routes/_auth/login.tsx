import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/login'

export const Route = createFileRoute('/_auth/login')({
  component: Page,
})
