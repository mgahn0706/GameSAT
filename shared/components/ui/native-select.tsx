import type { ComponentProps } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/shared/lib/utils";

export function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <div className="relative min-w-0">
      <select
        {...props}
        className={cn("w-full appearance-none pe-9 forced-colors:appearance-auto forced-colors:pe-2.5", className)}
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 forced-colors:hidden"
      />
    </div>
  );
}
