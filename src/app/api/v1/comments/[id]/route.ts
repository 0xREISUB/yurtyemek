import { fromResult, requireUser } from "@/lib/api";
import { deleteComment } from "@/lib/services";

/** Yorumu siler (sahibi ya da yönetici). */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const r = await requireUser();
  if ("response" in r) return r.response;
  const { id } = await params;
  return fromResult(await deleteComment(id));
}
