"use client"

import * as React from "react"
import { Progress as ProgressPrimitive } from "radix-ui"

import { cn } from "@/lib/utils"

function Progress({
  className,
  value,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root>) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      className={cn(
        // h-1 was a 4px hairline. h-2 is the W5 group's --prog-track-h, shared
        // with every progress surface in the group.
        "relative flex h-2 w-full items-center overflow-x-hidden rounded-full bg-[var(--prog-track)]",
        className
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        // `transition-all` replaced per MASTER's G10 rule: the transform is the
        // only animated property. The shared 420ms ease-out is what makes a
        // study session's progress read as filling rather than jumping.
        className="size-full flex-1 rounded-full bg-[var(--prog-fill)] transition-transform duration-[var(--prog-fill-duration)] ease-[var(--prog-fill-ease)]"
        style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
