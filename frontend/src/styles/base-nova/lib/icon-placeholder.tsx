import * as LucideIcons from "lucide-react"

type LucideIconName = keyof typeof LucideIcons

export function IconPlaceholder({
  lucide,
  ...props
}: {
  lucide: string
  tabler?: string
  hugeicons?: string
  phosphor?: string
  remixicon?: string
} & React.ComponentProps<"svg">) {
  const Icon = LucideIcons[lucide as LucideIconName] as
    | React.ComponentType<React.ComponentProps<"svg">>
    | undefined

  if (!Icon) {
    return null
  }

  return <Icon {...props} />
}
