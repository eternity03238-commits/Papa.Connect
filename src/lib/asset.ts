/** Prefixes a file in /public with the deployment's base path (static hosting under a sub-path). */
export function asset(p: string): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${p}`;
}
