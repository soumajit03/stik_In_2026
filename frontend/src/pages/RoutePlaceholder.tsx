import { Badge } from '@/components/ui/badge'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { NavRouteConfig } from '@/config/navigation'

interface RoutePlaceholderProps {
  route: NavRouteConfig
}

export function RoutePlaceholder({ route }: RoutePlaceholderProps) {
  const Icon = route.icon

  return (
    <div className="mx-auto max-w-7xl px-[var(--space-page-x)] py-[var(--space-page-y)]">
      <div className="mb-[var(--space-section-gap)]">
        <Badge variant="brand" className="mb-3">
          Coming soon
        </Badge>
        <h2 className="type-page-title text-foreground">{route.label}</h2>
        <p className="type-secondary mt-2 max-w-xl">{route.description}</p>
      </div>

      <Card className="max-w-2xl">
        <CardHeader className="flex-row items-start gap-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-subtle text-primary">
            <Icon className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 space-y-1">
            <CardTitle>{route.label} workspace</CardTitle>
            <CardDescription>
              This section is ready in StikIn and will be available in an upcoming update.
            </CardDescription>
          </div>
        </CardHeader>
      </Card>
    </div>
  )
}
