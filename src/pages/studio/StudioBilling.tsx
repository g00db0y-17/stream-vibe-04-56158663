import { useState, useEffect } from "react";
import { Wallet, CreditCard, MapPin, Clock, Plus, DollarSign, ArrowUpRight, ArrowDownLeft, Loader2, Save, Trash2, XCircle, Smartphone, CheckCircle } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const PAYMENT_ICONS: Record<string, string> = {
  bkash: "🟪",
  nagad: "🟧",
  paypal: "🔵",
  binance: "🟡",
  stripe: "💳",
  bank: "🏦",
};

const DEPOSIT_METHODS = [
  { id: "bkash", name: "bKash", instructions: "Send to: 01XXXXXXXXX" },
  { id: "nagad", name: "Nagad", instructions: "Send to: 01XXXXXXXXX" },
  { id: "bank", name: "Bank Transfer", instructions: "Account details will be shown" },
];

const WITHDRAW_METHODS = [
  { id: "bkash", name: "bKash", field: "bkash_number" },
  { id: "nagad", name: "Nagad", field: "nagad_number" },
  { id: "paypal", name: "PayPal", field: "paypal_email" },
  { id: "binance", name: "Binance", field: "binance_id" },
  { id: "bank", name: "Bank Transfer", field: "bank_account_number" },
];

const WITHDRAW_FEE = 1;
const MIN_WITHDRAW = 5;
const MIN_DEPOSIT = 1;

const StudioBilling = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profile, setProfile] = useState<any>(null);

  // Billing address
  const [billingName, setBillingName] = useState("");
  const [billingAddress, setBillingAddress] = useState("");
  const [billingCity, setBillingCity] = useState("");
  const [billingCountry, setBillingCountry] = useState("");
  const [billingZip, setBillingZip] = useState("");

  // Payment methods from profile
  const [bkash, setBkash] = useState("");
  const [nagad, setNagad] = useState("");
  const [paypal, setPaypal] = useState("");
  const [binance, setBindance] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [bankRouting, setBankRouting] = useState("");
  const [bankBranch, setBankBranch] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");

  // Transactions
  const [transactions, setTransactions] = useState<any[]>([]);

  // Wallet data
  const [walletBalance, setWalletBalance] = useState(0);
  const [walletTxns, setWalletTxns] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);

  // Modals
  const [showAddFunds, setShowAddFunds] = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);

  // Add Funds form
  const [depositMethod, setDepositMethod] = useState<string | null>(null);
  const [depositAmount, setDepositAmount] = useState("");
  const [depositTxnId, setDepositTxnId] = useState("");
  const [depositProcessing, setDepositProcessing] = useState(false);

  // Withdraw form
  const [withdrawMethod, setWithdrawMethod] = useState<string | null>(null);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawProcessing, setWithdrawProcessing] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [profileRes, txnsRes, walletRes, earningsRes, withdrawRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("payments").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
        supabase.from("wallet_transactions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("creator_earnings").select("*").eq("creator_id", user.id).order("created_at", { ascending: false }),
        supabase.from("withdrawal_requests").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);

      const p = profileRes.data;
      if (p) {
        setProfile(p);
        setBillingName(p.display_name || "");
        setBkash(p.bkash_number || "");
        setNagad(p.nagad_number || "");
        setPaypal(p.paypal_email || "");
        setBindance(p.binance_id || "");
        setBankName(p.bank_name || "");
        setBankAccount(p.bank_account_number || "");
        setBankRouting(p.bank_routing_number || "");
        setBankBranch(p.bank_branch || "");
        setBankAccountName(p.bank_account_name || "");
      }

      setTransactions(txnsRes.data || []);
      setWalletTxns(walletRes.data || []);
      setEarnings(earningsRes.data || []);
      setWithdrawals(withdrawRes.data || []);
      setLoading(false);
    };
    load();
  }, [user]);

  // Balance calculation
  const totalEarnings = earnings.reduce((s, e) => s + Number(e.net_amount), 0);
  const approvedDeposits = walletTxns.filter(t => t.type === "deposit" && t.status === "approved").reduce((s, t) => s + Number(t.amount), 0);
  const totalWithdrawn = withdrawals.filter(w => w.status === "approved").reduce((s, w) => s + Number(w.net_amount), 0);
  const approvedWalletWithdrawals = walletTxns.filter(t => t.type === "withdrawal" && t.status === "approved").reduce((s, t) => s + Number(t.amount), 0);
  const pendingWithdrawals = withdrawals.filter(w => w.status === "pending").reduce((s, w) => s + Number(w.amount), 0);
  const pendingWalletWithdrawals = walletTxns.filter(t => t.type === "withdrawal" && t.status === "pending").reduce((s, t) => s + Number(t.amount), 0);
  const availableBalance = totalEarnings + approvedDeposits - totalWithdrawn - approvedWalletWithdrawals - pendingWithdrawals - pendingWalletWithdrawals;

  const totalDeposits = walletTxns.filter(t => t.type === "deposit" && t.status === "approved").reduce((s, t) => s + Number(t.amount), 0);

  const refreshData = async () => {
    if (!user) return;
    const [walletRes, withdrawRes] = await Promise.all([
      supabase.from("wallet_transactions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("withdrawal_requests").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);
    setWalletTxns(walletRes.data || []);
    setWithdrawals(withdrawRes.data || []);
  };

  const handleAddFunds = async () => {
    if (!user || !depositMethod) return;
    const amount = parseFloat(depositAmount);
    if (isNaN(amount) || amount < MIN_DEPOSIT) {
      toast.error(`Minimum deposit is $${MIN_DEPOSIT}`);
      return;
    }
    if (!depositTxnId.trim()) {
      toast.error("Transaction ID is required");
      return;
    }
    setDepositProcessing(true);
    try {
      const { error } = await supabase.from("wallet_transactions").insert({
        user_id: user.id,
        type: "deposit",
        amount,
        method: depositMethod,
        transaction_id: depositTxnId.trim(),
        status: "pending",
      });
      if (error) throw error;
      toast.success("Deposit request submitted! Admin will verify and approve.");
      setShowAddFunds(false);
      setDepositAmount("");
      setDepositTxnId("");
      setDepositMethod(null);
      await refreshData();
    } catch (e: any) {
      toast.error(e.message || "Failed to submit");
    } finally {
      setDepositProcessing(false);
    }
  };

  const handleWithdraw = async () => {
    if (!user || !withdrawMethod) return;
    const amount = parseFloat(withdrawAmount);
    if (isNaN(amount) || amount < MIN_WITHDRAW) {
      toast.error(`Minimum withdrawal is $${MIN_WITHDRAW}`);
      return;
    }
    if (amount > availableBalance) {
      toast.error("Insufficient balance");
      return;
    }
    setWithdrawProcessing(true);
    try {
      const netAmount = amount - WITHDRAW_FEE;
      await Promise.all([
        supabase.from("withdrawal_requests").insert({
          user_id: user.id, amount, fee: WITHDRAW_FEE, net_amount: netAmount, method: withdrawMethod, status: "pending",
        }),
        supabase.from("wallet_transactions").insert({
          user_id: user.id, type: "withdrawal", amount, method: withdrawMethod, status: "pending",
        }),
      ]);
      toast.success("Withdrawal request submitted!");
      setShowWithdraw(false);
      setWithdrawAmount("");
      setWithdrawMethod(null);
      await refreshData();
    } catch (e: any) {
      toast.error(e.message || "Failed");
    } finally {
      setWithdrawProcessing(false);
    }
  };

  const handleSaveBilling = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: billingName.trim() || undefined,
        bkash_number: bkash.trim() || null,
        nagad_number: nagad.trim() || null,
        paypal_email: paypal.trim() || null,
        binance_id: binance.trim() || null,
        bank_name: bankName.trim() || null,
        bank_account_number: bankAccount.trim() || null,
        bank_routing_number: bankRouting.trim() || null,
        bank_branch: bankBranch.trim() || null,
        bank_account_name: bankAccountName.trim() || null,
      })
      .eq("user_id", user.id);

    setSaving(false);
    if (error) {
      toast.error("Failed to save billing info");
    } else {
      toast.success("Billing information saved!");
    }
  };

  const savedMethods = [
    bkash && { type: "bkash", label: "bKash", value: bkash },
    nagad && { type: "nagad", label: "Nagad", value: nagad },
    paypal && { type: "paypal", label: "PayPal", value: paypal },
    binance && { type: "binance", label: "Binance", value: binance },
    bankAccount && { type: "bank", label: bankName || "Bank", value: `****${bankAccount.slice(-4)}` },
  ].filter(Boolean) as { type: string; label: string; value: string }[];

  const statusBadge = (status: string) => {
    const cls = status === "approved" || status === "completed" ? "bg-emerald-500/20 text-emerald-500" :
      status === "pending" ? "bg-amber-500/20 text-amber-500" :
      "bg-destructive/20 text-destructive";
    return <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${cls}`}>{status}</span>;
  };

  if (loading) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground">Billing & Wallet</h1>
      <p className="mt-1 text-sm text-muted-foreground">Manage your billing information, payment methods, and wallet</p>

      {/* Wallet Overview */}
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-5">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5 text-primary" />
            <p className="text-sm text-muted-foreground">Wallet Balance</p>
          </div>
          <p className="mt-2 text-3xl font-bold text-foreground">${availableBalance.toFixed(2)}</p>
          <p className="mt-1 text-xs text-muted-foreground">Available for withdrawal</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2">
            <ArrowDownLeft className="h-5 w-5 text-green-500" />
            <p className="text-sm text-muted-foreground">Total Deposits</p>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">${totalDeposits.toFixed(2)}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-primary" />
            <p className="text-sm text-muted-foreground">Payment Methods</p>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{savedMethods.length}</p>
          <p className="mt-1 text-xs text-muted-foreground">saved methods</p>
        </div>
      </div>

      <Tabs defaultValue="billing" className="mt-6">
        <TabsList className="bg-secondary">
          <TabsTrigger value="billing">Billing Address</TabsTrigger>
          <TabsTrigger value="methods">Payment Methods</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="wallet">Wallet</TabsTrigger>
        </TabsList>

        {/* Billing Address Tab */}
        <TabsContent value="billing" className="mt-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center gap-2">
              <MapPin className="h-5 w-5 text-primary" />
              <h3 className="font-semibold text-foreground">Billing Information</h3>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Full Name</label>
                <input value={billingName} onChange={(e) => setBillingName(e.target.value)} placeholder="Your full name" maxLength={100}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Country</label>
                <input value={billingCountry} onChange={(e) => setBillingCountry(e.target.value)} placeholder="Bangladesh" maxLength={100}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Street Address</label>
              <input value={billingAddress} onChange={(e) => setBillingAddress(e.target.value)} placeholder="123 Main Street" maxLength={255}
                className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-medium text-muted-foreground">City</label>
                <input value={billingCity} onChange={(e) => setBillingCity(e.target.value)} placeholder="Dhaka" maxLength={100}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">ZIP / Postal Code</label>
                <input value={billingZip} onChange={(e) => setBillingZip(e.target.value)} placeholder="1205" maxLength={20}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
            </div>
            <button onClick={handleSaveBilling} disabled={saving}
              className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Billing Info
            </button>
          </div>
        </TabsContent>

        {/* Payment Methods Tab */}
        <TabsContent value="methods" className="mt-4 space-y-4">
          {savedMethods.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-foreground">Saved Payment Methods</h3>
              {savedMethods.map((m) => (
                <div key={m.type} className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{PAYMENT_ICONS[m.type]}</span>
                    <div>
                      <p className="text-sm font-medium text-foreground">{m.label}</p>
                      <p className="text-xs text-muted-foreground">{m.value}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-green-500/10 px-2.5 py-1 text-xs font-medium text-green-500">Active</span>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <h3 className="font-semibold text-foreground">Add / Edit Payment Methods</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><span>🟪</span> bKash Number</label>
                <input value={bkash} onChange={(e) => setBkash(e.target.value)} placeholder="01XXXXXXXXX" maxLength={15}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><span>🟧</span> Nagad Number</label>
                <input value={nagad} onChange={(e) => setNagad(e.target.value)} placeholder="01XXXXXXXXX" maxLength={15}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><span>🔵</span> PayPal Email</label>
                <input value={paypal} onChange={(e) => setPaypal(e.target.value)} placeholder="email@paypal.com" maxLength={255}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><span>🟡</span> Binance ID</label>
                <input value={binance} onChange={(e) => setBindance(e.target.value)} placeholder="Binance Pay ID" maxLength={100}
                  className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <h4 className="text-sm font-medium text-foreground mb-3">🏦 Bank Account</h4>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs text-muted-foreground">Bank Name</label>
                  <input value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="Bank name" maxLength={100}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Account Holder Name</label>
                  <input value={bankAccountName} onChange={(e) => setBankAccountName(e.target.value)} placeholder="Account name" maxLength={100}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Account Number</label>
                  <input value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} placeholder="Account number" maxLength={50}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Routing Number</label>
                  <input value={bankRouting} onChange={(e) => setBankRouting(e.target.value)} placeholder="Routing number" maxLength={50}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground">Branch</label>
                  <input value={bankBranch} onChange={(e) => setBankBranch(e.target.value)} placeholder="Branch name" maxLength={100}
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
              </div>
            </div>

            <button onClick={handleSaveBilling} disabled={saving}
              className="flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save Payment Methods
            </button>
          </div>
        </TabsContent>

        {/* Transactions Tab */}
        <TabsContent value="transactions" className="mt-4">
          {transactions.length === 0 && walletTxns.length === 0 ? (
            <div className="flex flex-col items-center py-16 rounded-xl border border-border">
              <Clock className="h-12 w-12 text-muted-foreground" />
              <h2 className="mt-4 font-heading text-lg font-bold text-foreground">No transactions yet</h2>
              <p className="mt-2 text-sm text-muted-foreground">Your deposit and withdrawal history will appear here.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {walletTxns.map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center gap-3">
                    {t.type === "deposit" ? (
                      <div className="rounded-full bg-emerald-500/10 p-2"><ArrowDownLeft className="h-4 w-4 text-emerald-500" /></div>
                    ) : (
                      <div className="rounded-full bg-blue-500/10 p-2"><ArrowUpRight className="h-4 w-4 text-blue-500" /></div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-foreground capitalize">{t.type} — {t.method}</p>
                      {t.transaction_id && <p className="text-xs text-muted-foreground">TxnID: {t.transaction_id}</p>}
                      <p className="text-xs text-muted-foreground">{new Date(t.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className={`text-lg font-bold ${t.type === "deposit" ? "text-emerald-500" : "text-blue-500"}`}>
                      {t.type === "deposit" ? "+" : "-"}${Number(t.amount).toFixed(2)}
                    </p>
                    {statusBadge(t.status)}
                  </div>
                </div>
              ))}
              {transactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-primary/10 p-2"><DollarSign className="h-4 w-4 text-primary" /></div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">Payment — {tx.method}</p>
                      {tx.reference_number && <p className="text-xs text-muted-foreground">Ref: {tx.reference_number}</p>}
                      <p className="text-xs text-muted-foreground">{new Date(tx.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="text-lg font-bold text-foreground">${Number(tx.amount).toFixed(2)}</p>
                    {statusBadge(tx.status)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Wallet Tab */}
        <TabsContent value="wallet" className="mt-4 space-y-4">
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-6 text-center">
            <Wallet className="mx-auto h-10 w-10 text-primary" />
            <p className="mt-3 text-3xl font-bold text-foreground">${availableBalance.toFixed(2)}</p>
            <p className="mt-1 text-sm text-muted-foreground">Current wallet balance</p>
            <div className="mt-4 flex justify-center gap-3">
              <Button onClick={() => setShowAddFunds(true)} className="gap-2">
                <ArrowDownLeft className="h-4 w-4" /> Add Funds
              </Button>
              <Button variant="outline" onClick={() => setShowWithdraw(true)} disabled={availableBalance < MIN_WITHDRAW} className="gap-2">
                <ArrowUpRight className="h-4 w-4" /> Withdraw
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="font-semibold text-foreground">How Wallet Works</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2"><span className="mt-0.5 text-primary">•</span>Add funds to your wallet using bKash, Nagad, PayPal, Binance, or Stripe</li>
              <li className="flex items-start gap-2"><span className="mt-0.5 text-primary">•</span>Use wallet balance to boost videos, purchase promotions, or pay for services</li>
              <li className="flex items-start gap-2"><span className="mt-0.5 text-primary">•</span>Withdraw earnings anytime to your saved payment method</li>
              <li className="flex items-start gap-2"><span className="mt-0.5 text-primary">•</span>All transactions are tracked and visible in the history tab</li>
            </ul>
          </div>
        </TabsContent>
      </Tabs>

      {/* Add Funds Modal */}
      {showAddFunds && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border p-5">
              <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" /> Add Funds
              </h3>
              <button onClick={() => setShowAddFunds(false)} className="rounded-full p-1.5 hover:bg-secondary">
                <XCircle className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="text-sm font-semibold text-foreground">Payment Method</label>
                <div className="mt-2 space-y-2">
                  {DEPOSIT_METHODS.map((m) => (
                    <button key={m.id} onClick={() => setDepositMethod(m.id)}
                      className={`w-full flex items-center gap-3 rounded-xl border-2 p-3 text-left transition-all ${
                        depositMethod === m.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/30"
                      }`}>
                      <Smartphone className="h-4 w-4 text-muted-foreground" />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-foreground">{m.name}</p>
                        <p className="text-xs text-muted-foreground">{m.instructions}</p>
                      </div>
                      {depositMethod === m.id && <CheckCircle className="h-4 w-4 text-primary" />}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground">Amount ($)</label>
                <Input type="number" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder={`Min $${MIN_DEPOSIT}`} min={MIN_DEPOSIT} className="mt-1.5" />
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground">Transaction ID</label>
                <Input value={depositTxnId} onChange={(e) => setDepositTxnId(e.target.value)}
                  placeholder="Enter your payment transaction ID" className="mt-1.5" />
                <p className="text-xs text-muted-foreground mt-1">Enter the transaction ID from your payment app</p>
              </div>
              <Button onClick={handleAddFunds} className="w-full"
                disabled={!depositMethod || !depositAmount || parseFloat(depositAmount) < MIN_DEPOSIT || !depositTxnId.trim() || depositProcessing}>
                {depositProcessing ? <><Loader2 className="h-4 w-4 animate-spin" /> Processing...</> : "Submit Deposit Request"}
              </Button>
              <p className="text-center text-[10px] text-muted-foreground">Admin will verify your payment and credit your wallet within 24 hours</p>
            </div>
          </div>
        </div>
      )}

      {/* Withdraw Modal */}
      {showWithdraw && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border p-5">
              <h3 className="text-lg font-bold text-foreground">Withdraw Funds</h3>
              <button onClick={() => setShowWithdraw(false)} className="rounded-full p-1.5 hover:bg-secondary">
                <XCircle className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-center">
                <p className="text-xs text-muted-foreground">Available Balance</p>
                <p className="text-3xl font-bold text-primary">${availableBalance.toFixed(2)}</p>
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground">Amount ($)</label>
                <Input type="number" value={withdrawAmount} onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder={`Min $${MIN_WITHDRAW}`} min={MIN_WITHDRAW} max={availableBalance} className="mt-1.5" />
                {withdrawAmount && parseFloat(withdrawAmount) >= MIN_WITHDRAW && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Fee: ${WITHDRAW_FEE} • You'll receive: ${(parseFloat(withdrawAmount) - WITHDRAW_FEE).toFixed(2)}
                  </p>
                )}
              </div>
              <div>
                <label className="text-sm font-semibold text-foreground">Withdraw To</label>
                <div className="mt-2 space-y-2">
                  {WITHDRAW_METHODS.map((m) => {
                    const hasInfo = profile?.[m.field];
                    return (
                      <button key={m.id} onClick={() => hasInfo && setWithdrawMethod(m.id)} disabled={!hasInfo}
                        className={`w-full flex items-center gap-3 rounded-xl border-2 p-3 text-left transition-all ${
                          withdrawMethod === m.id ? "border-primary bg-primary/5" : hasInfo ? "border-border hover:border-primary/30" : "border-border/50 opacity-40 cursor-not-allowed"
                        }`}>
                        <span className="text-lg">{PAYMENT_ICONS[m.id]}</span>
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-foreground">{m.name}</p>
                          <p className="text-xs text-muted-foreground">{hasInfo ? `****${String(hasInfo).slice(-4)}` : "Not configured"}</p>
                        </div>
                        {withdrawMethod === m.id && <CheckCircle className="h-4 w-4 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              </div>
              <Button onClick={handleWithdraw} className="w-full"
                disabled={!withdrawMethod || !withdrawAmount || parseFloat(withdrawAmount) < MIN_WITHDRAW || parseFloat(withdrawAmount) > availableBalance || withdrawProcessing}>
                {withdrawProcessing ? <><Loader2 className="h-4 w-4 animate-spin" /> Processing...</> : `Withdraw $${withdrawAmount || "0.00"}`}
              </Button>
              <p className="text-center text-[10px] text-muted-foreground">Min: ${MIN_WITHDRAW} • Fee: ${WITHDRAW_FEE} • Processing: 1-3 business days</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudioBilling;
