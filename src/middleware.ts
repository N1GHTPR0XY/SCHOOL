import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import { Role } from "@/generated/prisma/enums";

const guard: { prefix: string; roles: Role[] }[] = [
  { prefix: "/dashboard/admin", roles: [Role.ADMIN] },
  { prefix: "/dashboard/teacher", roles: [Role.TEACHER] },
  { prefix: "/dashboard/student", roles: [Role.STUDENT] },
  { prefix: "/dashboard/parent", roles: [Role.PARENT] },
];

export default withAuth(
  function middleware(req) {
    const path = req.nextUrl.pathname;
    const role = req.nextauth.token?.role as Role | undefined;

    for (const { prefix, roles } of guard) {
      if (path === prefix || path.startsWith(`${prefix}/`)) {
        if (!role || !roles.includes(role)) {
          return NextResponse.redirect(new URL("/dashboard", req.url));
        }
      }
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  },
);

export const config = {
  matcher: ["/dashboard/:path*"],
};
