# Lumina Beauty — Security Specification (Phase 0)

## 1. Data Invariants
- Every authenticated user's role is determined from `/users/{uid}` (with bootstrap Developer email `tutorial.cs4@gmail.com` requiring `request.auth.token.email_verified == true`).
- A newly registered user (`create /users/{uid}`) may ONLY assign `role == 'customer'` (unless bootstrapped Developer email).
- Users cannot escalate their own `role` or `status`. Only Developer can arbitrarily modify roles; Admin can only promote `customer -> reseller`.
- Public reads are strictly limited to storefront catalog collections (`/categories`, `/products`, `/banners`, `/settings`).
- All PII (`/users/{uid}`, `/orders`, `/reseller_applications`, `/conversations`, `/messages`, `/carts`, `/wishlists`) is isolated to the owning user UID or authorized staff (`admin`, `owner`, `developer`).
- Sensitive financial data (`/expenses`) is strictly isolated to `owner` and `developer` — `admin` cannot read or write `/expenses`.
- Audit trails (`/activity_logs`, `/login_history`) are append-only (`update` and `delete` denied).
- Document IDs must match `^[a-zA-Z0-9_\-]+$` and be `<= 128` characters.

## 2. The Dirty Dozen Adversarial Payloads
1. **Role Self-Escalation on Signup**: `POST /users/{uid}` with `{ role: "developer" }` -> DENIED.
2. **Role Escalation on Profile Update**: `PATCH /users/{uid}` by customer changing `role` -> DENIED.
3. **Unverified Admin Email Spoof**: Request with `email: "tutorial.cs4@gmail.com"` and `email_verified: false` -> DENIED.
4. **Cross-Customer Order Read**: Customer A reading Customer B's `/orders/{orderB}` -> DENIED.
5. **Blanket Order List Scraping**: Customer calling unbounded `list /orders` without `where('userId', '==', uid)` -> DENIED.
6. **Admin Reading Owner Expenses**: Admin calling `get /expenses/{expId}` or `list /expenses` -> DENIED.
7. **Shadow Ghost Field Injection**: `PATCH /users/{uid}` adding `{ isVerified: true }` -> DENIED via `hasOnly()`.
8. **ID Poisoning Attack**: Writing `/products/<2000-char-junk>` -> DENIED via `isValidId()`.
9. **Tampering with Audit Logs**: `DELETE /activity_logs/{id}` or `UPDATE /activity_logs/{id}` by Owner/Admin -> DENIED.
10. **Cross-User Chat Snooping**: Customer A reading messages belonging to Customer B (`participantId != uid`) -> DENIED.
11. **Negative Price / Stock Poisoning**: Creating `/products/{id}` with `normalPrice: -500` or `stock: -1` -> DENIED.
12. **Customer Confirming Own Payment**: Customer updating `/orders/{id}` changing `paymentStatus` to `Lunas` -> DENIED.
