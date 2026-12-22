import { getAuth } from "@/server/auth";

// All Better Auth endpoints (sign-in, sign-up, OAuth callbacks, password reset, ...).
export function GET(request: Request) {
  return getAuth().handler(request);
}

export function POST(request: Request) {
  return getAuth().handler(request);
}
