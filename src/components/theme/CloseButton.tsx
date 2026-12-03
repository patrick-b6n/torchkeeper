import { X } from 'lucide-react'
import type { ComponentProps } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

/**
 * The × in a dialog header (banner left, this button right), as on the hero picker. Every
 * modal closes through it. Wrap it in `Dialog.Close asChild` or pass `onClick`.
 */
export function CloseButton({
  label,
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, 'children' | 'variant' | 'size'> & { label?: string }) {
  return (
    <Button
      variant="wood"
      size="icon"
      aria-label={label ?? m.setup_close()}
      className={cn('ml-auto', className)}
      {...props}
    >
      <X aria-hidden className="size-7" strokeWidth={3} />
    </Button>
  )
}
