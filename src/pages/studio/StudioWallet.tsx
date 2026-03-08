import { useState, useEffect } from "react";
import { Wallet, ArrowUpRight, ArrowDownLeft, DollarSign, Clock, CheckCircle, XCircle, TrendingUp, Smartphone, CreditCard, Plus, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const WITHDRAW_METHODS = [
  { id: "bkash", name: "bKash", field: "bkash_number" },
  { id: "nagad", name: "Nagad", field: "nagad_number" },
  { id: "paypal", name: "PayPal", field: "paypal_email" },
  { id: "binance", name: "Binance", field: "binance_id" },
  { id: "bank", name: "Bank Transfer", field: "bank_account_number" },
];

const DEPOSIT_METHODS = [
  { id: "bkash", name: "bKash", instructions: "Send to: 01XXXXXXXXX" },
  { id: "nagad", name: "Nagad", instructions: "Send to: 01XXXXXXXXX" },
  { id: "bank", name: "Bank Transfer", instructions: "Account details will be shown" },
];

const WITHDRAW_FEE = 1;
const MIN_WITHDRAW = 5;
const MIN_DEPOSIT = 1;

const StudioWallet = () => {
  const { user } = useAuth();
  const [earnings, setEarnings] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [walletTxns, setWalletTxns] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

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
      const [earningsRes, withdrawRes, profileRes, walletRes] = await Promise.all([
        supabase.from("creator_earnings").select("*").eq("creator_id", user.id).order("created_at", { ascending: false }),
        supabase.from("withdrawal_requests").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("profiles").select("*").eq("user_id", user.id).single(),
        supabase.from("wallet_transactions").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      setEarnings(earningsRes.data || []);
      setWithdrawals(withdrawRes.data || []);
      setProfile(profileRes.data);
      setWalletTxns(walletRes.data || []);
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
  const pendingDeposits = walletTxns.filter(t => t.type === "deposit" && t.status === "pending").reduce((s, t) => s + Number(t.amount), 0);

  const availableBalance = totalEarnings + approvedDeposits - totalWithdrawn - approvedWalletWithdrawals - pendingWithdrawals - pendingWalletWithdrawals;

  const refreshWalletTxns = async () => {
    if (!user) return;
    const { data } = await supabase.from("wallet_transactions").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
    setWalletTxns(data || []);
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
      await refreshWalletTxns();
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
      // Insert into both withdrawal_requests (legacy) and wallet_transactions
      const [legacyRes, walletRes] = await Promise.all([
        supabase.from("withdrawal_requests").insert({
          user_id: user.id,
          amount,
          fee: WITHDRAW_FEE,
          net_amount: netAmount,
          method: withdrawMethod,
          status: "pending",
        }),
        supabase.from("wallet_transactions").insert({
          user_id: user.id,
          type: "withdrawal",
          amount,
          method: withdrawMethod,
          status: "pending",
        }),
      ]);
      if (legacyRes.error) throw legacyRes.error;

      toast.success("Withdrawal request submitted! Admin will process it.");
      setShowWithdraw(false);
      setWithdrawAmount("");
      setWithdrawMethod(null);

      const [wRes] = await Promise.all([
        supabase.from("withdrawal_requests").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      ]);
      setWithdrawals(wRes.data || []);
      await refreshWalletTxns();
    } catch (e: any) {
      toast.error(e.message || "Failed");
    } finally {
      setWithdrawProcessing(false);
    }
  };

  const statusBadge = (status: string) => {
    const cls = status === "approved" ? "bg-emerald-500/20 text-emerald-500" :
      status === "pending" ? "bg-amber-500/20 text-amber-500" :
      "bg-destructive/20 text-destructive";
    return <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${cls}`}>{status}</span>;
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div>
      <h1 className="font-heading text-2xl font-bold text-foreground flex items-center gap-2">
        <Wallet className="h-6 w-6 text-primary" /> Creator Wallet
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">Manage your funds — add money or withdraw earnings</p>

      {/* Balance cards */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <TrendingUp className="h-5 w-5 text-emerald-500" />
          <p className="mt-2 text-2xl font-bold text-foreground">${totalEarnings.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground">Total Earned</p>
        </div>
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
          <DollarSign className="h-5 w-5 text-primary" />
          <p className="mt-2 text-2xl font-bold text-primary">${availableBalance.toFixed(2)}</p>
          <p className="text-xs text-muted-foreground">Available Balance</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <ArrowUpRight className="h-5 w-5 text-blue-500" />
          <p className="mt-2 text-2xl font-bold text-foreground">${(totalWithdrawn + approvedWalletWithdrawals).toFixed(2)}</p>
          <p className="text-xs text-muted-foreground">Withdrawn</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <Clock className="h-5 w-5 text-amber-500" />
          <p className="mt-2 text-2xl font-bold text-foreground">${(pendingWithdrawals + pendingWalletWithdrawals).toFixed(2)}</p>
          <p className="text-xs text-muted-foreground">Pending</p>
        </div>
      </div>

      {/* Action buttons */}
      <div className="mt-4 flex gap-3">
        <Button onClick={() => setShowAddFunds(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Add Funds
        </Button>
        <Button variant="outline" onClick={() => setShowWithdraw(true)} disabled={availableBalance < MIN_WITHDRAW} className="gap-2">
          <ArrowUpRight className="h-4 w-4" /> Withdraw
        </Button>
      </div>
      <p className="text-xs text-muted-foreground mt-1">Min withdraw: ${MIN_WITHDRAW} • Fee: ${WITHDRAW_FEE}</p>

      {/* Wallet Transactions */}
      <h2 className="mt-8 text-lg font-bold text-foreground">Wallet Transactions</h2>
      <div className="mt-3 space-y-2">
        {walletTxns.length === 0 && earnings.length === 0 && (
          <div className="rounded-xl border border-border bg-card p-8 text-center">
            <Wallet className="mx-auto h-8 w-8 text-muted-foreground/30" />
            <p className="mt-2 text-sm text-muted-foreground">No transactions yet</p>
          </div>
        )}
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
        {/* Also show earnings */}
        {earnings.map((e) => (
          <div key={e.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-emerald-500/10 p-2"><DollarSign className="h-4 w-4 text-emerald-500" /></div>
              <div>
                <p className="text-sm font-semibold text-foreground">{e.source === "course" ? "📚 Course Sale" : e.source}</p>
                <p className="text-xs text-muted-foreground">Commission: {e.commission_rate}% (-${Number(e.commission_amount).toFixed(2)})</p>
                <p className="text-xs text-muted-foreground">{new Date(e.created_at).toLocaleDateString()}</p>
              </div>
            </div>
            <p className="text-lg font-bold text-emerald-500">+${Number(e.net_amount).toFixed(2)}</p>
          </div>
        ))}
      </div>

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
              <p className="text-center text-[10px] text-muted-foreground">
                Admin will verify your payment and credit your wallet within 24 hours
              </p>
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
                      <button key={m.id} onClick={() => hasInfo && setWithdrawMethod(m.id)}
                        disabled={!hasInfo}
                        className={`w-full flex items-center gap-3 rounded-xl border-2 p-3 text-left transition-all ${
                          withdrawMethod === m.id ? "border-primary bg-primary/5" : !hasInfo ? "border-border opacity-40 cursor-not-allowed" : "border-border hover:border-primary/30"
                        }`}>
                        <Smartphone className="h-4 w-4 text-muted-foreground" />
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-foreground">{m.name}</p>
                          <p className="text-xs text-muted-foreground">{hasInfo ? profile[m.field] : "Not configured in profile"}</p>
                        </div>
                        {withdrawMethod === m.id && <CheckCircle className="h-4 w-4 text-primary" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Button onClick={handleWithdraw} className="w-full"
                disabled={!withdrawMethod || !withdrawAmount || parseFloat(withdrawAmount) < MIN_WITHDRAW || withdrawProcessing}>
                {withdrawProcessing ? <><Loader2 className="h-4 w-4 animate-spin" /> Processing...</> : "Submit Withdrawal Request"}
              </Button>
              <p className="text-center text-[10px] text-muted-foreground">
                Withdrawal will be processed by admin within 24-48 hours
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudioWallet;
