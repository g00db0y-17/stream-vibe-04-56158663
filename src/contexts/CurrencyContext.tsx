import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

interface CurrencyInfo {
  code: string;
  symbol: string;
  name: string;
}

interface CurrencyContextType {
  currency: CurrencyInfo;
  rates: Record<string, number>;
  country: string;
  loading: boolean;
  setCurrency: (code: string) => void;
  convert: (amountUSD: number) => number;
  format: (amountUSD: number, options?: { showCode?: boolean }) => string;
  availableCurrencies: CurrencyInfo[];
}

const CURRENCIES: Record<string, CurrencyInfo> = {
  USD: { code: "USD", symbol: "$", name: "US Dollar" },
  BDT: { code: "BDT", symbol: "৳", name: "Bangladeshi Taka" },
  EUR: { code: "EUR", symbol: "€", name: "Euro" },
  GBP: { code: "GBP", symbol: "£", name: "British Pound" },
  INR: { code: "INR", symbol: "₹", name: "Indian Rupee" },
  AED: { code: "AED", symbol: "د.إ", name: "UAE Dirham" },
  SAR: { code: "SAR", symbol: "﷼", name: "Saudi Riyal" },
  JPY: { code: "JPY", symbol: "¥", name: "Japanese Yen" },
  CAD: { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
  AUD: { code: "AUD", symbol: "A$", name: "Australian Dollar" },
  BRL: { code: "BRL", symbol: "R$", name: "Brazilian Real" },
  PKR: { code: "PKR", symbol: "₨", name: "Pakistani Rupee" },
  MYR: { code: "MYR", symbol: "RM", name: "Malaysian Ringgit" },
  SGD: { code: "SGD", symbol: "S$", name: "Singapore Dollar" },
  TRY: { code: "TRY", symbol: "₺", name: "Turkish Lira" },
  NGN: { code: "NGN", symbol: "₦", name: "Nigerian Naira" },
};

const DEFAULT_RATES: Record<string, number> = {
  USD: 1, BDT: 110.5, EUR: 0.92, GBP: 0.79, INR: 83.25,
  AED: 3.67, SAR: 3.75, JPY: 149.5, CAD: 1.36, AUD: 1.53,
  BRL: 4.97, PKR: 278.5, MYR: 4.72, SGD: 1.34, TRY: 30.2, NGN: 1550,
};

const CurrencyContext = createContext<CurrencyContextType>({
  currency: CURRENCIES.BDT,
  rates: DEFAULT_RATES,
  country: "BD",
  loading: true,
  setCurrency: () => {},
  convert: (a) => a,
  format: (a) => `$${a.toFixed(2)}`,
  availableCurrencies: Object.values(CURRENCIES),
});

export const useCurrency = () => useContext(CurrencyContext);

export const CurrencyProvider = ({ children }: { children: ReactNode }) => {
  const [currency, setCurrencyState] = useState<CurrencyInfo>(CURRENCIES.USD);
  const [rates, setRates] = useState<Record<string, number>>(DEFAULT_RATES);
  const [country, setCountry] = useState("US");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check saved preference first
    const saved = localStorage.getItem("preferred_currency");
    if (saved && CURRENCIES[saved]) {
      setCurrencyState(CURRENCIES[saved]);
    }

    // Detect country and fetch rates
    const init = async () => {
      try {
        // Detect country via edge function
        const { data: detectData } = await supabase.functions.invoke("currency-detect", {
          body: { action: "detect" },
        });
        
        if (detectData?.country) {
          setCountry(detectData.country);
          // Auto-set currency if no saved preference
          if (!saved && detectData.currency && CURRENCIES[detectData.currency]) {
            setCurrencyState(CURRENCIES[detectData.currency]);
          }
        }
      } catch {
        // Fallback - use defaults
      }

      try {
        // Fetch exchange rates
        const { data: rateData } = await supabase.functions.invoke("currency-detect", {
          body: { action: "rates", base: "USD" },
        });
        
        if (rateData?.rates) {
          setRates(rateData.rates);
        }
      } catch {
        // Use default rates
      }

      setLoading(false);
    };

    init();

    // Refresh rates every 30 minutes
    const interval = setInterval(async () => {
      try {
        const { data } = await supabase.functions.invoke("currency-detect", {
          body: { action: "rates", base: "USD" },
        });
        if (data?.rates) setRates(data.rates);
      } catch {}
    }, 30 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  const setCurrency = useCallback((code: string) => {
    if (CURRENCIES[code]) {
      setCurrencyState(CURRENCIES[code]);
      localStorage.setItem("preferred_currency", code);
    }
  }, []);

  const convert = useCallback((amountUSD: number): number => {
    const rate = rates[currency.code] || 1;
    return amountUSD * rate;
  }, [rates, currency.code]);

  const format = useCallback((amountUSD: number, options?: { showCode?: boolean }): string => {
    const converted = convert(amountUSD);
    const decimals = ["JPY", "KRW", "BDT", "PKR", "NGN", "IDR"].includes(currency.code) ? 0 : 2;
    const formatted = converted.toLocaleString(undefined, { 
      minimumFractionDigits: decimals, 
      maximumFractionDigits: decimals 
    });
    const result = `${currency.symbol}${formatted}`;
    return options?.showCode ? `${result} ${currency.code}` : result;
  }, [convert, currency]);

  return (
    <CurrencyContext.Provider value={{
      currency,
      rates,
      country,
      loading,
      setCurrency,
      convert,
      format,
      availableCurrencies: Object.values(CURRENCIES),
    }}>
      {children}
    </CurrencyContext.Provider>
  );
};
