import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";

import { observeSession } from "../services/supabase/auth";

/**
 * Current Supabase session, kept in sync with sign-in/sign-out from any screen.
 * Null while signed out (guest) or before the client is configured.
 */
export function useAuthSession(): Session | null {
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => observeSession(setSession), []);

  return session;
}
