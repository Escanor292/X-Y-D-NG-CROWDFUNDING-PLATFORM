/** No explicit return path: land on the platform home, not the personal wall. */
export function pathAfterLogin(callbackUrl: string) {
  if (!callbackUrl || callbackUrl === "/dashboard") return "/";
  return callbackUrl;
}
