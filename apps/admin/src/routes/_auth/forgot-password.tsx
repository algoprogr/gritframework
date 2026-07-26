import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/forgot-password'

export const Route = createFileRoute('/_auth/forgot-password')({
  component: Page,
})
