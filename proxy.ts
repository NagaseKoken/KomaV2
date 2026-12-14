import { type NextRequest, NextResponse } from "next/server";

// The page streams, so its own notFound() can only send a 200 with noindex.
// Checking here, before rendering starts, lets unknown ids get a real 404.
export async function proxy(request: NextRequest) {
  const id = request.nextUrl.pathname.split("/")[2];
  if (/^[1-9]\d{0,9}$/.test(id) && (await isUnknownAnime(id)) === false) return;

  // No route matches this path, so Next renders app/not-found.tsx with a 404.
  return NextResponse.rewrite(new URL("/404", request.url));
}

/** false when Taberu has the anime or can't be asked; the page handles errors. */
async function isUnknownAnime(id: string) {
  try {
    const res = await fetch(new URL(`/anime/${id}`, process.env.TABERU_URL), {
      method: "HEAD",
      signal: AbortSignal.timeout(3000),
    });
    return res.status === 404;
  } catch {
    return false;
  }
}

export const config = {
  matcher: "/anime/:id",
};
