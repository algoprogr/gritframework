import { createFileRoute } from '@tanstack/react-router'
import Page from '@/pages/sign-up'

export const Route = createFileRoute('/_auth/sign-up')({
  component: Page,
})
