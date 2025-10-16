import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "https://esm.sh/stripe@18.5.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const logStep = (step: string, details?: any) => {
  const detailsStr = details ? ` - ${JSON.stringify(details)}` : '';
  console.log(`[CHECK-SUBSCRIPTION] ${step}${detailsStr}`);
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const supabaseClient = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    { auth: { persistSession: false } }
  );

  try {
    logStep("Function started");

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("STRIPE_SECRET_KEY is not set");
    logStep("Stripe key verified");

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("No authorization header provided");
    logStep("Authorization header found");

    const token = authHeader.replace("Bearer ", "");
    logStep("Authenticating user with token");
    
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError) throw new Error(`Authentication error: ${userError.message}`);
    const user = userData.user;
    if (!user?.email) throw new Error("User not authenticated or email not available");
    logStep("User authenticated", { userId: user.id, email: user.email });

    // Primeiro, verificar se há acesso manual concedido pelo admin
    const { data: managementData } = await supabaseClient
      .from("professor_management")
      .select("subscription_end_date, is_active, payment_status")
      .eq("professor_id", user.id)
      .maybeSingle();

    if (managementData) {
      logStep("Found manual management record", managementData);
      
      // Se há uma data de término e está ativo
      if (managementData.subscription_end_date && managementData.is_active) {
        const endDate = new Date(managementData.subscription_end_date);
        const now = new Date();
        
        // Verificar se ainda está dentro do período
        if (endDate >= now) {
          logStep("Manual access is valid", { endDate: managementData.subscription_end_date });
          return new Response(JSON.stringify({
            subscribed: true,
            onTrial: false,
            subscription_end: managementData.subscription_end_date,
            status: 'active',
            source: 'manual'
          }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
            status: 200,
          });
        } else {
          logStep("Manual access expired", { endDate: managementData.subscription_end_date });
        }
      }
    }

    // Se não há acesso manual válido, verificar Stripe
    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    const customers = await stripe.customers.list({ email: user.email, limit: 1 });
    
    if (customers.data.length === 0) {
      logStep("No customer found");
      return new Response(JSON.stringify({ subscribed: false, onTrial: false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const customerId = customers.data[0].id;
    logStep("Found Stripe customer", { customerId });

    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: "all",
      limit: 1,
    });
    
    if (subscriptions.data.length === 0) {
      logStep("No subscription found");
      return new Response(JSON.stringify({ subscribed: false, onTrial: false }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      });
    }

    const subscription = subscriptions.data[0];
    const isActive = subscription.status === "active" || subscription.status === "trialing";
    const onTrial = subscription.status === "trialing";
    const subscriptionEnd = new Date(subscription.current_period_end * 1000).toISOString();
    const productId = subscription.items.data[0].price.product as string;

    logStep("Subscription found", { 
      subscriptionId: subscription.id, 
      status: subscription.status,
      endDate: subscriptionEnd,
      onTrial 
    });

    return new Response(JSON.stringify({
      subscribed: isActive,
      onTrial: onTrial,
      product_id: productId,
      subscription_end: subscriptionEnd,
      status: subscription.status,
      source: 'stripe'
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logStep("ERROR in check-subscription", { message: errorMessage });
    return new Response(JSON.stringify({ error: errorMessage }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
