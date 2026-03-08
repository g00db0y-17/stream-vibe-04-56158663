

## Wallet "Add Funds" ও "Withdraw" ঠিক করার Plan

### সমস্যা
বর্তমান Wallet পেজে শুধু "Withdraw Funds" বাটন আছে। Screenshot অনুযায়ী "Add Funds" ও "Withdraw" দুটি বাটন থাকা দরকার, এবং দুটোই কাজ করতে হবে।

### করণীয়

**1. Database: `wallet_transactions` টেবিল তৈরি**
- Columns: `id`, `user_id`, `type` (deposit/withdrawal), `amount`, `method` (bkash/nagad/bank/card), `status` (pending/approved/rejected), `transaction_id` (user-submitted), `screenshot_url`, `admin_note`, `created_at`
- RLS: Users can read/insert their own rows
- This tracks both add-funds and withdrawals in one place

**2. UI Redesign: `StudioWallet.tsx`**
- Screenshot-matching hero section: Wallet icon + current balance + "Add Funds" (primary) + "Withdraw" (outline) buttons
- **Add Funds Modal**: User selects payment method (bKash/Nagad/Bank), enters amount and transaction ID, optionally uploads screenshot → inserts into `wallet_transactions` with type "deposit" and status "pending"
- **Withdraw Modal**: Keep existing logic but also insert into `wallet_transactions`
- Balance calculation: Sum of approved deposits minus approved withdrawals
- Transaction history section showing all wallet activity

**3. Files Changed**
- New migration SQL for `wallet_transactions` table
- `src/pages/studio/StudioWallet.tsx` — full rewrite with both modals and updated balance logic

