import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLoading() {
  return (
    <div aria-busy className="flex flex-col gap-8">
      <Skeleton className="h-10 w-72 max-w-full" />
      <div className="flex flex-col gap-5">
        <Skeleton className="h-100 rounded-2xl" />
        <Skeleton className="h-34 rounded-2xl" />
      </div>
    </div>
  );
}
