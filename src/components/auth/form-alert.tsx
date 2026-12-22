import { Icon } from "@/components/ui/icon";
import { cn } from "@/lib/cn";

export function FormAlert({ tone, children }: { tone: "error" | "success"; children: string }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex gap-2.5 rounded-lg px-3 py-2.5 text-sm",
        tone === "error"
          ? "bg-danger/8 text-danger"
          : "bg-success/8 text-success",
      )}
    >
      <Icon name={tone === "error" ? "alert" : "check"} className="mt-0.5" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
