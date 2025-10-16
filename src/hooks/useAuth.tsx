import { useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

export interface UserProfile {
  id: string;
  full_name: string;
  role: "professor" | "aluno";
  avatar_url: string | null;
}

export interface SubscriptionInfo {
  subscribed: boolean;
  onTrial: boolean;
  product_id?: string;
  subscription_end?: string;
  status?: string;
  source?: string;
}

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(() => {
    // Tentar carregar do localStorage na inicialização
    try {
      const cached = localStorage.getItem('profile_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        // Verificar se o cache é recente (menos de 5 minutos)
        if (parsed.timestamp && Date.now() - parsed.timestamp < 5 * 60 * 1000) {
          return parsed.data;
        }
      }
    } catch (error) {
      console.error('Error loading profile cache:', error);
    }
    return null;
  });
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(() => {
    // Tentar carregar do localStorage na inicialização
    try {
      const cached = localStorage.getItem('subscription_cache');
      if (cached) {
        const parsed = JSON.parse(cached);
        // Verificar se o cache é recente (menos de 5 minutos)
        if (parsed.timestamp && Date.now() - parsed.timestamp < 5 * 60 * 1000) {
          return parsed.data;
        }
      }
    } catch (error) {
      console.error('Error loading subscription cache:', error);
    }
    return null;
  });
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const checkSubscription = async (currentSession?: Session) => {
    const sessionToUse = currentSession || session;
    if (!sessionToUse) return;
    
    try {
      const { data, error } = await supabase.functions.invoke('check-subscription', {
        headers: {
          Authorization: `Bearer ${sessionToUse.access_token}`,
        },
      });

      if (error) throw error;
      console.log('Subscription check result:', data);
      
      // Salvar no localStorage com timestamp
      try {
        localStorage.setItem('subscription_cache', JSON.stringify({
          data,
          timestamp: Date.now()
        }));
      } catch (error) {
        console.error('Error saving subscription cache:', error);
      }
      
      setSubscription(data);
      return data;
    } catch (error) {
      console.error('Error checking subscription:', error);
      const fallbackData = { subscribed: false, onTrial: false };
      
      // Limpar cache em caso de erro
      try {
        localStorage.removeItem('subscription_cache');
      } catch (e) {
        console.error('Error clearing cache:', e);
      }
      
      setSubscription(fallbackData);
      return fallbackData;
    }
  };

  useEffect(() => {
    let mounted = true;

    // Setup auth state listener
    const { data: { subscription: authSubscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          // Fetch user profile separately
          setTimeout(async () => {
            if (!mounted) return;
            
            const { data: profileData } = await supabase
              .from("profiles")
              .select("*")
              .eq("id", session.user.id)
              .maybeSingle();
            
            if (profileData && mounted) {
              // Salvar no localStorage com timestamp
              try {
                localStorage.setItem('profile_cache', JSON.stringify({
                  data: profileData,
                  timestamp: Date.now()
                }));
              } catch (error) {
                console.error('Error saving profile cache:', error);
              }
              
              setProfile(profileData as UserProfile);
              
              // Check subscription for professors
              if (profileData.role === 'professor') {
                const subData = await checkSubscription(session);
                console.log('Initial subscription check on auth:', subData);
              }
            }
            
            if (mounted) {
              setLoading(false);
            }
          }, 0);
        } else {
          setProfile(null);
          setSubscription(null);
          setLoading(false);
        }
      }
    );

    // Check for existing session
    const initAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!mounted) return;
      
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        const { data: profileData } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .maybeSingle();
        
        if (profileData && mounted) {
          // Salvar no localStorage com timestamp
          try {
            localStorage.setItem('profile_cache', JSON.stringify({
              data: profileData,
              timestamp: Date.now()
            }));
          } catch (error) {
            console.error('Error saving profile cache:', error);
          }
          
          setProfile(profileData as UserProfile);
          
          // Check subscription for professors
          if (profileData.role === 'professor') {
            const subData = await checkSubscription(session);
            console.log('Initial subscription check on load:', subData);
          }
        }
      }
      
      if (mounted) {
        setLoading(false);
      }
    };

    initAuth();

    return () => {
      mounted = false;
      authSubscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const redirectUrl = `${window.location.origin}/`;
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: fullName,
            role: 'professor'
          }
        }
      });

      if (error) throw error;

      toast.success("Conta criada com sucesso! Bem-vindo ao PowerTreino.");
      return { data, error: null };
    } catch (error: any) {
      toast.error(error.message || "Erro ao criar conta");
      return { data: null, error };
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      // Verificar se o usuário está ativo
      if (data.user) {
        // Verificar se é um professor
        const { data: professorMgmt } = await supabase
          .from("professor_management")
          .select("is_active, payment_status")
          .eq("professor_id", data.user.id)
          .single();

        if (professorMgmt && !professorMgmt.is_active) {
          await supabase.auth.signOut();
          const reason = professorMgmt.payment_status === 'inactive' 
            ? "Sua conta foi desativada por falta de pagamento. Entre em contato para reativar."
            : "Sua conta foi desativada pelo administrador. Entre em contato para mais informações.";
          toast.error(reason);
          return { data: null, error: { message: reason } };
        }

        // Verificar se é um aluno
        const { data: studentData } = await supabase
          .from("students")
          .select("is_active")
          .eq("user_id", data.user.id)
          .single();

        if (studentData && !studentData.is_active) {
          await supabase.auth.signOut();
          toast.error("Sua conta de aluno foi desativada. Entre em contato com seu professor.");
          return { data: null, error: { message: "Conta desativada" } };
        }
      }

      toast.success("Login realizado com sucesso!");
      return { data, error: null };
    } catch (error: any) {
      toast.error(error.message || "Erro ao fazer login");
      return { data: null, error };
    }
  };

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      // Limpar cache da assinatura e perfil ao fazer logout
      try {
        localStorage.removeItem('subscription_cache');
        localStorage.removeItem('profile_cache');
      } catch (e) {
        console.error('Error clearing cache on logout:', e);
      }

      toast.success("Logout realizado com sucesso!");
      navigate("/");
    } catch (error: any) {
      toast.error(error.message || "Erro ao fazer logout");
    }
  };

  const createCheckoutSession = async () => {
    if (!session) throw new Error("No session available");
    
    const { data, error } = await supabase.functions.invoke('create-checkout', {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (error) throw error;
    return data;
  };

  const openCustomerPortal = async () => {
    if (!session) throw new Error("No session available");
    
    const { data, error } = await supabase.functions.invoke('customer-portal', {
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    if (error) throw error;
    return data;
  };

  return {
    user,
    session,
    profile,
    subscription,
    loading,
    signUp,
    signIn,
    signOut,
    checkSubscription,
    createCheckoutSession,
    openCustomerPortal,
    isAuthenticated: !!user,
    isProfessor: profile?.role === "professor",
    isAluno: profile?.role === "aluno",
  };
};
