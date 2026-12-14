import { type NextRequest, NextResponse } from "next/server";

const ID = /^[1-9]\d{0,9}$/;

// The pages stream, so their own notFound() can only send a 200 with noindex.
// Checking here, before rendering starts, lets unknown ids and unaired
// episodes get a real 404.
export async function proxy(request: NextRequest) {
  // "/anime/:id" or "/anime/:id/watch/:ep"
  const [, , id, watch, ep] = request.nextUrl.pathname.split("/");
  const path = watch === undefined ? `/anime/${id}` : `/anime/${id}/episodes/${ep}/embed`;
  const valid = ID.test(id) && (watch === undefined || ID.test(ep));
  if (valid && (await isMissing(path)) === false) return;

  // No route matches this path, so Next renders app/not-found.tsx with a 404.
  return NextResponse.rewrite(new URL("/404", request.url));
}

/** false when Taberu has the resource or can't be asked; the page handles errors. */
async function isMissing(path: string) {
  try {
    const res = await fetch(new URL(path, process.env.TABERU_URL), {
      method: "HEAD",
      signal: AbortSignal.timeout(3000),
    });
    return res.status === 404;
  } catch {
    return false;
  }
}

export const config = {
  matcher: ["/anime/:id", "/anime/:id/watch/:ep"],
};
