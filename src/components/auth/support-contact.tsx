import { getServerEnv } from "@/lib/env";

/** Last way back in for owners who cannot receive the reset email. Nothing is shown without SUPPORT_EMAIL. */
export function SupportContact({ text }: { text: string }) {
  const email = getServerEnv().SUPPORT_EMAIL;
  if (!email) return null;
  return (
    <p className="mt-6">
      {text}{" "}
      <a href={`mailto:${email}`} className="font-medium text-foreground wrap-anywhere hover:underline">
        {email}
      </a>
    </p>
  );
}
