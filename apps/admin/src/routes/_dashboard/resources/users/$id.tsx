import { createFileRoute } from '@tanstack/react-router'
import { ResourceDetailPage } from '@/components/resource/resource-detail-page'
import { usersResource } from '@/resources/users'

export const Route = createFileRoute('/_dashboard/resources/users/$id')({
  component: RouteComponent,
})

function RouteComponent() {
  const { id } = Route.useParams()
  return <ResourceDetailPage resource={usersResource} id={id} />
}
