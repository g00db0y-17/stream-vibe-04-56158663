import { useState, useEffect, useRef, useCallback } from "react";
import { MessageCircle, X, Send, Loader2, ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface Message {
  id: string;
  message: string;
  is_admin: boolean;
  sender_id: string;
  created_at: string;
}

interface Ticket {
  id: string;
  subject: string;
  status: string;
  created_at: string;
  updated_at: string;
}

type View = "home" | "new" | "chat";

const SupportChat = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("home");
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [activeTicket, setActiveTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unread, setUnread] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch user's tickets
  const fetchTickets = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("support_tickets")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false });
    setTickets((data as Ticket[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (open && user) fetchTickets();
  }, [open, user, fetchTickets]);

  // Fetch messages for active ticket
  useEffect(() => {
    if (!activeTicket) return;
    supabase
      .from("support_messages")
      .select("*")
      .eq("ticket_id", activeTicket.id)
      .order("created_at", { ascending: true })
      .then(({ data }) => setMessages((data as Message[]) || []));

    const channel = supabase
      .channel(`support-${activeTicket.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "support_messages", filter: `ticket_id=eq.${activeTicket.id}` },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [activeTicket]);

  // Listen for new admin messages across all tickets (for unread badge)
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("support-unread")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "support_messages" },
        (payload: any) => {
          if (payload.new.is_admin && payload.new.sender_id !== user.id) {
            if (!open) setUnread((p) => p + 1);
          }
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, open]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const createTicket = async () => {
    if (!user || !subject.trim() || !description.trim()) {
      toast.error("সাবজেক্ট ও বিস্তারিত লিখুন");
      return;
    }
    setSending(true);
    const { data, error } = await supabase
      .from("support_tickets")
      .insert({ user_id: user.id, subject: subject.trim(), description: description.trim() })
      .select()
      .single();
    if (error) {
      toast.error("টিকেট তৈরি হয়নি");
      setSending(false);
      return;
    }
    // Send first message
    await supabase.from("support_messages").insert({
      ticket_id: data.id,
      sender_id: user.id,
      message: description.trim(),
      is_admin: false,
    });
    setActiveTicket(data as Ticket);
    setView("chat");
    setSubject("");
    setDescription("");
    setSending(false);
    toast.success("সাপোর্ট টিকেট তৈরি হয়েছে!");
  };

  const sendMessage = async () => {
    if (!user || !activeTicket || !input.trim()) return;
    setSending(true);
    const { error } = await supabase.from("support_messages").insert({
      ticket_id: activeTicket.id,
      sender_id: user.id,
      message: input.trim(),
      is_admin: false,
    });
    if (!error) {
      setInput("");
      // Update ticket timestamp
      await supabase.from("support_tickets").update({ updated_at: new Date().toISOString() } as any).eq("id", activeTicket.id);
    }
    setSending(false);
  };

  const openTicketChat = (ticket: Ticket) => {
    setActiveTicket(ticket);
    setView("chat");
  };

  const handleOpen = () => {
    setOpen(true);
    setUnread(0);
  };

  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "এইমাত্র";
    if (mins < 60) return `${mins} মিনিট আগে`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} ঘণ্টা আগে`;
    return `${Math.floor(hrs / 24)} দিন আগে`;
  };

  if (!user) return null;

  return (
    <>
      {/* Floating button */}
      <button
        onClick={handleOpen}
        className={cn(
          "fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:opacity-90 transition-all",
          open && "hidden"
        )}
      >
        <MessageCircle className="h-6 w-6" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {/* Chat panel */}
      <AnimatePresence>
        {open ? (
          <motion.div
            key="support-chat"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-5 right-5 z-50 w-[360px] max-h-[520px] flex flex-col rounded-2xl border border-border bg-card shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center gap-3 bg-primary px-4 py-3">
              {view !== "home" && (
                <button
                  onClick={() => {
                    setView("home");
                    setActiveTicket(null);
                  }}
                  className="text-primary-foreground/80 hover:text-primary-foreground"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-sm text-primary-foreground">
                  {view === "home" ? "সাপোর্ট" : view === "new" ? "নতুন টিকেট" : activeTicket?.subject}
                </h3>
                <p className="text-[11px] text-primary-foreground/70">
                  {view === "home" ? "আমরা আপনাকে সাহায্য করতে প্রস্তুত" : view === "chat" ? "লাইভ চ্যাট" : "বিস্তারিত লিখুন"}
                </p>
              </div>
              <button
                onClick={() => {
                  setOpen(false);
                  setView("home");
                  setActiveTicket(null);
                }}
                className="text-primary-foreground/80 hover:text-primary-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            {view === "home" && (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <button
                  onClick={() => setView("new")}
                  className="w-full rounded-xl border border-border bg-secondary/50 p-4 text-left hover:bg-secondary transition-colors"
                >
                  <p className="font-semibold text-sm text-foreground">💬 নতুন কথোপকথন শুরু করুন</p>
                  <p className="text-xs text-muted-foreground mt-1">আমাদের টিমের সাথে লাইভ চ্যাট করুন</p>
                </button>

                {loading ? (
                  <div className="flex justify-center py-6">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : tickets.length > 0 ? (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-muted-foreground uppercase px-1">আগের কথোপকথন</p>
                    {tickets.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => openTicketChat(t)}
                        className="w-full flex items-center gap-3 rounded-lg p-3 text-left hover:bg-secondary transition-colors"
                      >
                        <div
                          className={cn(
                            "h-2 w-2 rounded-full shrink-0",
                            t.status === "open" ? "bg-green-500" : t.status === "in_progress" ? "bg-yellow-500" : "bg-muted-foreground"
                          )}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-foreground truncate">{t.subject}</p>
                          <p className="text-[11px] text-muted-foreground">{timeAgo(t.updated_at)}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-xs text-muted-foreground py-4">কোনো আগের কথোপকথন নেই</p>
                )}
              </div>
            )}

            {view === "new" && (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">সাবজেক্ট</label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="যেমন: ভিডিও আপলোড সমস্যা"
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">বিস্তারিত</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                    placeholder="আপনার সমস্যা বিস্তারিত লিখুন..."
                    className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                  />
                </div>
                <button
                  onClick={createTicket}
                  disabled={sending || !subject.trim() || !description.trim()}
                  className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50 transition-opacity flex items-center justify-center gap-2"
                >
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  চ্যাট শুরু করুন
                </button>
              </div>
            )}

            {view === "chat" && (
              <>
                <div className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[280px] max-h-[350px]">
                  {messages.length === 0 && (
                    <p className="text-center text-xs text-muted-foreground py-8">কোনো মেসেজ নেই — চ্যাট শুরু করুন!</p>
                  )}
                  {messages.map((msg) => (
                    <div key={msg.id} className={cn("flex", msg.is_admin ? "justify-start" : "justify-end")}>
                      <div
                        className={cn(
                          "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm",
                          msg.is_admin ? "bg-secondary text-foreground rounded-bl-md" : "bg-primary text-primary-foreground rounded-br-md"
                        )}
                      >
                        {msg.is_admin && <p className="text-[10px] font-semibold text-primary mb-0.5">সাপোর্ট টিম</p>}
                        <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                        <p
                          className={cn(
                            "text-[10px] mt-1",
                            msg.is_admin ? "text-muted-foreground" : "text-primary-foreground/60"
                          )}
                        >
                          {new Date(msg.created_at).toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="border-t border-border p-3">
                  <form onSubmit={(e) => { e.preventDefault(); sendMessage(); }} className="flex items-center gap-2">
                    <input
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="মেসেজ লিখুন..."
                      className="flex-1 rounded-full border border-border bg-background px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    />
                    <button
                      type="submit"
                      disabled={sending || !input.trim()}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50 transition-opacity shrink-0"
                    >
                      {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    </button>
                  </form>
                </div>
              </>
            )}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
};

export default SupportChat;
