import { type NextRequest, NextResponse } from "next/server";

/**
 * O painel mora em /admin, mas só é acessível pelo endereço secreto definido em ADMIN_PATH
 * (ex.: rogerfpv.com.br/painel-x7k2q). Acessar /admin diretamente devolve 404.
 */
export function proxy(request: NextRequest) {
  const slug = (process.env.ADMIN_PATH ?? "").replace(/^\/+|\/+$/g, "");
  const { pathname } = request.nextUrl;

  if (slug && pathname === `/${slug}`) {
    return NextResponse.rewrite(new URL("/admin", request.url));
  }
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return NextResponse.rewrite(new URL("/__nao-encontrado", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next|uploads|media|brand|favicon.ico|icon|robots.txt|sitemap.xml).*)"],
};
