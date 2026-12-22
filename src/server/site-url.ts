import "server-only";
import { getServerEnv } from "@/lib/env";

/** Public URL of a tenant site, e.g. https://salon.saiti.ge. */
export function siteUrl(subdomain: string): string {
  const root = getServerEnv().PLATFORM_ROOT_DOMAIN;
  const isLocal = root.startsWith("localhost") || root.endsWith(".localhost");
  return `${isLocal ? "http" : "https"}://${subdomain}.${root}`;
}

/** What follows the owner's chosen name in a website address, e.g. ".saiti.ge". */
export function addressSuffix(): string {
  return `.${getServerEnv().PLATFORM_ROOT_DOMAIN}`;
}
