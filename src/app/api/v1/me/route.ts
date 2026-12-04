import { deleteAccount, setUsername } from "@/lib/account-service";
import { fail, fromResult, ok, publicUser, readJson, requireUser } from "@/lib/api";
import { comments, uploads } from "@/lib/db";

/** Oturumdaki kullanıcı ve sayaçları. */
export async function GET() {
  const r = await requireUser();
  if ("response" in r) return r.response;
  const [commentCount, publishCount] = await Promise.all([
    comments().countDocuments({ userId: r.user.id }),
    uploads().countDocuments({ userId: r.user.id, status: "applied" }),
  ]);
  return ok({ user: publicUser(r.user), stats: { comments: commentCount, published: publishCount } });
}

/** Kullanıcı adını değiştirir: { "username": "yusuf.enes" } */
export async function PATCH(req: Request) {
  const r = await requireUser();
  if ("response" in r) return r.response;
  const { username } = await readJson(req);
  if (typeof username !== "string") return fail("Kullanıcı adı gerekli.");
  return fromResult(await setUsername(username));
}

/** Hesabı kalıcı siler: { "confirm": "SİL" }. Bearer token da geçersiz olur. */
export async function DELETE(req: Request) {
  const r = await requireUser();
  if ("response" in r) return r.response;
  const { confirm } = await readJson(req);
  return fromResult(await deleteAccount(typeof confirm === "string" ? confirm : ""));
}
