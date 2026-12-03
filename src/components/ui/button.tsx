import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type * as React from 'react'

import { cn } from '@/lib/utils'

/*
 * Socketed buttons, built like the HealthBar: a dark 4px socket (the border) holds a
 * top-lit gradient face (the padding box, so no fill bleeds into the rim), with white
 * banner caps outlined in black, like the bar's numbers. Hover lights the rim, pressing
 * sinks the face (it darkens and moves down 2px into the socket), and a disabled face turns into an empty bar cell.
 * Labels are 20px bold, so the faces count as large text (3:1, see contrast.test.ts).
 * Every size keeps the 56px minimum tap target (#1).
 * Focus is shown by the global :focus-visible ring in index.css.
 */
const SOCKET =
  'border-4 border-stone-950 bg-clip-padding [text-shadow:0_2px_0_rgb(0_0_0/0.7),0_0_3px_rgb(0_0_0/0.9)] shadow-[inset_0_2px_0_rgb(255_255_255/0.25),var(--tk-glow,0_0_#0000),0_4px_12px_rgb(0_0_0/0.45)] hover:brightness-115 hover:[--tk-glow:0_0_0_1px_rgb(255_210_122/0.45),0_0_18px_rgb(242_149_46/0.3)] active:translate-y-0.5 active:brightness-90 active:shadow-[inset_0_3px_5px_rgb(0_0_0/0.45),0_4px_12px_rgb(0_0_0/0.45)] ' +
  // Disabled: an empty bar cell (stone-500/35 on the stone-950 trough, made opaque so it
  // looks the same on parchment).
  'disabled:bg-none disabled:bg-[#352e27] disabled:text-stone-300 disabled:shadow-[0_4px_12px_rgb(0_0_0/0.3)] disabled:[text-shadow:none]'

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] font-banner text-xl font-bold tracking-wide whitespace-nowrap uppercase transition-[filter,box-shadow,translate] duration-100 select-none disabled:pointer-events-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:drop-shadow-[0_2px_1px_rgb(0_0_0/0.8)] [&_svg:not([class*='size-'])]:size-6",
  {
    variants: {
      variant: {
        /** Torch orange with a warm glow: the main action on a screen. */
        default: `${SOCKET} bg-linear-to-b from-torch-600 to-torch-800 text-white [--tk-glow:0_0_18px_rgb(242_149_46/0.28)]`,
        /** Stone: ordinary actions and the ±1 steps beside every bar. */
        secondary: `${SOCKET} bg-linear-to-b from-stone-600 to-stone-700 text-parchment-50`,
        /** Empty socket with a parchment line: toggles and quiet choices. */
        outline: `${SOCKET} bg-stone-950/40 text-parchment-100 shadow-[inset_0_0_0_1px_rgb(217_191_140/0.4),var(--tk-glow,0_0_#0000),0_4px_12px_rgb(0_0_0/0.45)] [text-shadow:none]`,
        /** Blood red, the health cells' own gradient: destructive or danger actions. */
        destructive: `${SOCKET} bg-linear-to-b from-health-light to-health-dark text-white`,
        /** Wood socket for parchment panels. */
        wood: `${SOCKET} border-wood-900 bg-linear-to-b from-wood-600 to-wood-800 text-parchment-50 shadow-[inset_0_2px_0_rgb(255_255_255/0.25),var(--tk-glow,0_0_#0000),0_1px_0_rgb(255_255_255/0.25),0_3px_8px_rgb(78_50_29/0.45)]`,
        ghost: 'text-parchment-100 hover:bg-stone-800 disabled:opacity-45',
        link: 'font-sans text-base font-semibold tracking-normal text-torch-300 normal-case underline-offset-4 hover:underline disabled:opacity-45',
      },
      size: {
        default: 'min-h-tap px-5 py-2',
        lg: 'min-h-16 px-7 py-3 text-2xl',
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
