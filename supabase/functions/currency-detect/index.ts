import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Country to currency mapping
const COUNTRY_CURRENCY: Record<string, { code: string; symbol: string }> = {
  BD: { code: "BDT", symbol: "৳" },
  US: { code: "USD", symbol: "$" },
  GB: { code: "GBP", symbol: "£" },
  DE: { code: "EUR", symbol: "€" },
  FR: { code: "EUR", symbol: "€" },
  IT: { code: "EUR", symbol: "€" },
  ES: { code: "EUR", symbol: "€" },
  NL: { code: "EUR", symbol: "€" },
  BE: { code: "EUR", symbol: "€" },
  AT: { code: "EUR", symbol: "€" },
  PT: { code: "EUR", symbol: "€" },
  IE: { code: "EUR", symbol: "€" },
  FI: { code: "EUR", symbol: "€" },
  GR: { code: "EUR", symbol: "€" },
  IN: { code: "INR", symbol: "₹" },
  AE: { code: "AED", symbol: "د.إ" },
  SA: { code: "SAR", symbol: "﷼" },
  JP: { code: "JPY", symbol: "¥" },
  CN: { code: "CNY", symbol: "¥" },
  KR: { code: "KRW", symbol: "₩" },
  AU: { code: "AUD", symbol: "A$" },
  CA: { code: "CAD", symbol: "C$" },
  BR: { code: "BRL", symbol: "R$" },
  PK: { code: "PKR", symbol: "₨" },
  MY: { code: "MYR", symbol: "RM" },
  SG: { code: "SGD", symbol: "S$" },
  TH: { code: "THB", symbol: "฿" },
  PH: { code: "PHP", symbol: "₱" },
  ID: { code: "IDR", symbol: "Rp" },
  NG: { code: "NGN", symbol: "₦" },
  ZA: { code: "ZAR", symbol: "R" },
  TR: { code: "TRY", symbol: "₺" },
  RU: { code: "RUB", symbol: "₽" },
  MX: { code: "MXN", symbol: "Mex$" },
  EG: { code: "EGP", symbol: "E£" },
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action } = await req.json();

    if (action === "detect") {
      // Use IP-based geolocation via free API
      let countryCode = "BD";
      try {
        const geoResp = await fetch("https://ipapi.co/json/", { 
          headers: { "User-Agent": "StreamVault/1.0" }
        });
        if (geoResp.ok) {
          const geoData = await geoResp.json();
          countryCode = geoData.country_code || "US";
        }
      } catch {
        // Fallback to US
      }

      const currency = COUNTRY_CURRENCY[countryCode] || { code: "USD", symbol: "$" };
      
      return new Response(JSON.stringify({
        country: countryCode,
        currency: currency.code,
        symbol: currency.symbol,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "rates") {
      const { base } = await req.json().catch(() => ({ base: "USD" }));
      // Use free exchange rate API
      try {
        const rateResp = await fetch(`https://open.er-api.com/v6/latest/${base || "USD"}`);
        if (rateResp.ok) {
          const rateData = await rateResp.json();
          return new Response(JSON.stringify({
            base: rateData.base_code,
            rates: rateData.rates,
            updated: rateData.time_last_update_utc,
          }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      } catch {
        // Fallback rates
      }

      return new Response(JSON.stringify({
        base: "USD",
        rates: { USD: 1, BDT: 110.5, EUR: 0.92, GBP: 0.79, INR: 83.25, AED: 3.67, SAR: 3.75, JPY: 149.5 },
        updated: new Date().toISOString(),
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Unknown action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
