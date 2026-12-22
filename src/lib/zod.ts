import { z } from "zod";

// In the browser, Zod would otherwise test whether it may use eval, which the
// content policy forbids and reports. Schemas shared with the browser import
// Zod from here, so this is set before any of them is created.
if (typeof window !== "undefined") z.config({ jitless: true });

export { z };
