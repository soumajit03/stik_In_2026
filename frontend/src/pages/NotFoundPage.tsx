import { Link } from 'react-router-dom'
import { ArrowLeft, Compass } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-7xl items-center justify-center px-[var(--space-page-x)] py-[var(--space-page-y)]">
      <Card className="mt-8 w-full max-w-md text-center">
        <CardHeader className="items-center">
          <div className="mb-2 flex size-12 items-center justify-center rounded-xl bg-primary-subtle text-primary">
            <Compass className="size-6" aria-hidden="true" />
          </div>
          <p className="type-label">Error 404</p>
          <CardTitle className="text-xl">Page not found</CardTitle>
          <CardDescription>
            The page you are looking for does not exist or has been moved.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Button asChild>
            <Link to="/dashboard">
              <ArrowLeft />
              Back to Dashboard
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
