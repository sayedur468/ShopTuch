
import { create } from "zustand";
import type { Session, User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import type { AppRole, Profile } from "../types";

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  roles: AppRole[];
  loading: boolean;
  initialized: boolean;
  rolesLoaded: boolean;
  initialize: () => () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  profile: null,
  roles: [],
  loading: true,
  initialized: false,
  rolesLoaded: false,

  refreshProfile: async () => {
    const user = get().user;

    if (!supabase || !user) {
      set({ profile: null, roles: [], rolesLoaded: true });
      return;
    }

    try {
      const [profileResult, rolesResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, phone")
          .eq("id", user.id)
          .maybeSingle(),

        supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id),
      ]);

      if (profileResult.error) throw profileResult.error;
      if (rolesResult.error) throw rolesResult.error;

      set({
        profile: profileResult.data as Profile | null,
        roles: (rolesResult.data ?? []).map(
          (item: { role: AppRole }) => item.role
        ),
      });
    } catch (error) {
      console.error("Could not load account permissions:", error);
      set({ profile: null, roles: [] });
    } finally {
      set({ rolesLoaded: true });
    }
  },

  initialize: () => {
    if (!supabase || !isSupabaseConfigured) {
      set({
        loading: false,
        initialized: true,
        rolesLoaded: true,
      });
      return () => undefined;
    }

    let alive = true;

    const loadSession = async (session: Session | null) => {
      set({
        session,
        user: session?.user ?? null,
        loading: true,
        rolesLoaded: !session?.user,
      });

      if (session?.user) {
        await get().refreshProfile();
      } else {
        set({ profile: null, roles: [], rolesLoaded: true });
      }

      if (alive) {
        set({ loading: false, initialized: true });
      }
    };

    const { data } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        void loadSession(session);
      }
    );

    void supabase.auth.getSession().then(({ data: result, error }) => {
      if (!alive) return;

      if (error) {
        set({
          loading: false,
          initialized: true,
          rolesLoaded: true,
        });
        return;
      }

      void loadSession(result.session);
    });

    return () => {
      alive = false;
      data.subscription.unsubscribe();
    };
  },

  signIn: async (email, password) => {
    if (!supabase) {
      throw new Error("Supabase is not configured.");
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
  },

  signUp: async (email, password, fullName) => {
    if (!supabase) {
      throw new Error("Supabase is not configured.");
    }

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });

    if (error) throw error;
  },

  signOut: async () => {
    if (!supabase) return;

    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },
}));

