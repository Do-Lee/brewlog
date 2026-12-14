import type { Session } from "@supabase/supabase-js";
import { supabase } from "./client";

const auth = supabase?.auth;

export const accountAuth = auth && {
  signIn: (email: string, password: string) => auth.signInWithPassword({ email, password }),
  signUp: (email: string, password: string) => auth.signUp({ email, password }),
  reset: (email: string) => auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/reset`,
  }),
  changePassword: (password: string) => auth.updateUser({ password }),
  signOut: () => auth.signOut(),
};

export function observeSession(update: (session: Session | null) => void) {
  if (!auth) return;
  let awaitingInitial = true;
  const { data } = auth.onAuthStateChange((_event, session) => {
    awaitingInitial = false;
    update(session);
  });
  void auth.getSession().then(({ data }) => {
    if (awaitingInitial) update(data.session);
  });
  return () => {
    awaitingInitial = false;
    data.subscription.unsubscribe();
  };
}
