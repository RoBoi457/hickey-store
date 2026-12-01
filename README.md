# Hickey storefront

A responsive storefront with a 13-design keychain collection, interactive FAQ, persistent basket, product previews, contact forms, and Razorpay Standard Web Checkout powered by Cloudflare Pages Functions. Current catalog prices are placeholders: ₹299 per single charm and ₹499 for the matching pair.

## Preview

Open `index.html` locally to explore the storefront. Checkout requires the deployed Pages Functions, Razorpay account configuration, and D1 database; it does not work from a `file://` preview.

## Product photo carousels

Clicking a product opens a carousel. Stickers show three generated views by default: the flat sticker, the sticker on a laptop, and a pack on a notebook. Real photos replace those generated views when a product has a gallery entry.

Keep photos in one shared Google Drive folder, with a subfolder per product ID (`stk-01`, `kathor-clock`, and so on). Inside each product folder use `1-sticker`, `2-product`, and `3-pack` files. Share the parent folder as **Anyone with the link → Viewer**, then import it:

```bash
python3 tools/import-drive-gallery.py --url "https://drive.google.com/drive/folders/FOLDER_ID"
```

The script copies photos into `assets/product-gallery/<product-id>/` and regenerates `product-gallery.js`. See `assets/product-gallery/README.md` for the full folder layout and manual workflow.

## Cloudflare Pages setup

The repository is connected to Cloudflare Pages on `main`; with automatic deployments enabled, a push to `main` publishes the website and its Pages Functions. The current static site uses no build step: leave the build command blank and set the output directory to `.`.

### Connect order storage

1. In Cloudflare, open **Workers & Pages → D1 SQL Database** and create a database.
2. Open the Pages project → **Settings → Functions → D1 database bindings**. Add a binding named exactly `DB` and select the database. Add a binding for Production, and for Preview too if you want checkout working in branch previews. Save and redeploy.
3. In the D1 database **Console**, apply these five files once each, in order, against the same database: `0001_create_orders.sql`, `0002_add_customer_name.sql`, `0003_add_customer_email.sql`, `0003_standard_checkout_payment_methods.sql`, then `0004_customer_accounts.sql`. If the first four are already applied, apply only `0004_customer_accounts.sql`.

### Enable customer accounts and Google sign-in

1. Confirm `migrations/0004_customer_accounts.sql` has been applied to the same D1 database bound as `DB`. It adds customer accounts, hashed sessions, saved baskets, and the account link on new orders.
2. In Google Cloud Console, create a **Web application** OAuth client for Google Identity Services. Add your production storefront domain and any Cloudflare Pages preview domain under **Authorized JavaScript origins**.
3. In Cloudflare Pages → **Settings → Variables and Secrets**, add `GOOGLE_CLIENT_ID` with that client ID to Preview and Production as needed, then redeploy. The client ID is public; do not add a client secret to the site.
4. Email/password accounts work without Google setup. Passwords must be 12–128 characters. This project does not yet send email verification or password-reset messages, so customers must remember their password or use Google sign-in.

Customers sign in before adding items to their basket. Basket contents and new order history are stored in D1 and tied to the account. The admin desk shows registered email addresses in **Customer accounts** and on each order. Shipping name, address, and phone continue to be collected at checkout and stored with each order. Existing orders are not automatically attached to new accounts; only orders made after sign-in appear in a customer's history.

### Configure Razorpay safely

1. Generate a matching API Key ID and Key Secret pair in the Razorpay account that will receive payments. Keep Test Mode keys for Preview and Live Mode keys for Production; never mix the two.
2. In Cloudflare Pages → **Settings → Variables and Secrets**, set `RAZORPAY_KEY_ID` and encrypted `RAZORPAY_KEY_SECRET` for the matching environment. The Key ID is used by checkout; the Key Secret stays server-side. Do not put either value in source files or commit it to Git.
3. Cloudflare Pages Functions call Razorpay's HTTPS API directly and use Web Crypto for signature checks, so this project does not need a Razorpay SDK package or a local `.env` file. The repository already ignores `.env` and `.dev.vars`; use Cloudflare's encrypted settings for deployed secrets.
4. Save and redeploy. Use Preview with Test Mode keys for test payments. Before accepting real orders, confirm Production uses the Live Mode key pair and production D1 binding, then place and verify a small live payment.

### Open the private order desk

1. Make a long random admin token on your Mac (Terminal): `openssl rand -hex 32`.
2. In Cloudflare Pages → **Settings → Variables and Secrets**, add `ADMIN_TOKEN` as an encrypted secret for Production. Add it to Preview only if you need the order desk there. Do not put this token in the repository.
3. Redeploy, then open `https://YOUR-PAGES-DOMAIN/admin.html`. Enter the token. It stays in the current browser tab session; use **Lock desk** on shared devices.
4. Review the 14-day revenue chart, paid/pending totals, order details and payment references. Search or filter by status/date, then choose **Download CSV** to open the records in Numbers, Excel, or Google Sheets.

The dashboard at `/admin.html` calls a server-side Pages Function protected by `ADMIN_TOKEN`. It reads only from D1, uses parameterized database queries, and returns private no-cache responses. The CSV is intended for your bookkeeping; store it securely because it contains customer names, phone numbers, and delivery addresses. Keep Cloudflare and Razorpay account access limited and protected with 2FA.

## How checkout works

The server validates the customer's name, phone and address; recalculates prices from its own product catalog; creates a Razorpay Order for that exact total; and saves it as pending in D1 before returning the public Key ID and order ID to the browser. Standard Checkout opens Razorpay's hosted payment modal. After a successful checkout response, the browser sends the three Razorpay fields to the Pages Function. The server checks the HMAC signature against the order ID saved in D1, confirms the order and captured payment with Razorpay, and only then marks it paid. The Key Secret stays only in encrypted Cloudflare server-side configuration.

The checkout confirmation flow verifies payments while the checkout page is open. For a live launch, configure a Razorpay `order.paid` webhook with signature validation and test it, so payment records can be synchronized even when a customer closes checkout. Do not ship an order based only on a screenshot or customer claim; verify its captured status in Razorpay. You can see the authoritative payment and settlement details in Razorpay Dashboard → **Transactions → Payments**. Match the Payment ID there with the order desk.

## Where data lives

- **Customer emails, orders and shipping details:** Hickey's D1 database, visible in `/admin.html` and the Cloudflare D1 console. The dashboard can export filtered orders to CSV.
- **Payment, refund and settlement records:** Razorpay Dashboard → **Transactions → Payments**. Match by Razorpay Payment ID.
- **Ideas, feedback, and custom design requests:** the contact forms open the visitor's email app and only send after the visitor presses Send; they do not save to D1. Replace `hello@hickey.store` in `script.js` and the contact link with an inbox you control before launch.

## Move from test to live

After the Test Mode flow works and Razorpay activates your account, replace the Production `RAZORPAY_KEY_ID` and encrypted `RAZORPAY_KEY_SECRET` with a newly generated **Live Mode** key pair, then redeploy and make a small real payment. Keep Test and Live keys in their matching Razorpay modes. Use a Production D1 binding for real orders. Do not enable real sales until the live payment, order record, and fulfillment process are confirmed.

## References

- [Cloudflare Pages Functions bindings](https://developers.cloudflare.com/pages/functions/bindings/)
- [Cloudflare D1 getting started](https://developers.cloudflare.com/d1/get-started/)
- Razorpay [Standard Web Checkout integration](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) and [Orders API](https://razorpay.com/docs/api/orders/create/)
- [Razorpay payment dashboard](https://razorpay.com/docs/payments/payments/dashboard/)
- [Razorpay security checklist](https://razorpay.com/security/checklist/)
