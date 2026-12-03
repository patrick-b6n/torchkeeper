import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type * as React from 'react'

import { cn } from '@/lib/utils'

/*
 * Torchlit buttons, kept simple: an even border, one gradient and a soft drop shadow. No
 * ledge or inner highlight lines, and the fill stops inside the border (bg-clip-padding),
 * so no bright fringe shows at the rounded corners.
 * Every size keeps the 56px minimum tap target (#1).
 * Focus is shown by the global :focus-visible ring in index.css.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-clip-padding font-banner text-lg font-bold tracking-wide whitespace-nowrap uppercase transition-[transform,filter,background-color] select-none active:translate-y-px disabled:pointer-events-none disabled:opacity-45 disabled:saturate-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-6",
  {
    variants: {
      variant: {
        /** Torch orange: the main action on a screen. */
        default:
          'border-2 border-torch-700 bg-linear-to-b from-torch-300 to-torch-500 text-ember shadow-[0_4px_12px_rgb(0_0_0/0.5)] hover:brightness-110',
        /** Stone tile: ordinary actions. */
        secondary:
          'border-2 border-stone-950 bg-linear-to-b from-[#4a3f35] to-stone-700 text-parchment-50 shadow-[0_4px_12px_rgb(0_0_0/0.45)] hover:brightness-125',
        /** Parchment outline on the dark background: toggles and quiet choices. */
        outline:
          'border-2 border-parchment-300/70 bg-stone-950/40 text-parchment-100 hover:border-torch-300 hover:bg-stone-800',
        /** Blood-red banner: destructive or danger actions. */
        destructive:
          'border-2 border-health-dark bg-destructive text-destructive-foreground shadow-[0_4px_12px_rgb(0_0_0/0.45)] hover:brightness-115',
        /** Dark leather: secondary actions, mostly on parchment panels. */
        wood: 'border-2 border-wood-900 bg-linear-to-b from-[#5a4330] to-[#3b2a1c] text-parchment-50 shadow-[0_4px_12px_rgb(0_0_0/0.35)] hover:brightness-125',
        ghost: 'text-parchment-100 hover:bg-stone-800',
        link: 'font-sans text-base font-semibold tracking-normal text-torch-300 normal-case underline-offset-4 hover:underline',
      },
      size: {
        default: 'min-h-tap px-5 py-2',
        lg: 'min-h-16 px-7 py-3 text-xl',
        icon: 'size-tap',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function Button({
  className,
  variant,
  size,
  asChild = false,
  type = 'button',
  ...props
}: React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : 'button'

  return (
    <Comp
      data-slot="button"
      type={asChild ? undefined : type}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
