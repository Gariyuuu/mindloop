"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Star, MoreVertical, Trash2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toggleFavoriteSet, deleteStudySet } from "@/server/study-sets";
import { toast } from "sonner";

type SetHeaderProps = {
  set: {
    id: string;
    title: string;
    status: string;
    isFavorite: boolean;
    subject: { name: string } | null;
    terms: unknown[];
  };
};

export function SetHeader({ set }: SetHeaderProps) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="font-display text-2xl font-semibold">{set.title}</h1>
          {set.status === "generating" && (
            <Badge variant="secondary" className="animate-pulse gap-1">
              <RefreshCw className="size-3 animate-spin" /> Generating
            </Badge>
          )}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          {set.subject ? `${set.subject.name} · ` : ""}
          {set.terms.length} terms
        </p>
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              await toggleFavoriteSet(set.id, !set.isFavorite);
            })
          }
        >
          <Star className={set.isFavorite ? "size-4 fill-amber-400 text-amber-400" : "size-4"} />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem
              variant="destructive"
              onClick={() =>
                startTransition(async () => {
                  await deleteStudySet(set.id);
                  toast.success("Study set deleted");
                  router.push("/library");
                })
              }
            >
              <Trash2 className="size-4" /> Delete set
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
