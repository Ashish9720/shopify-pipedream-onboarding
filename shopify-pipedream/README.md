# Shopify → Pipedream Order Onboarding Automation

A Pipedream workflow that listens for a Shopify **`orders/create`** webhook and, if the
order qualifies, sends the customer two onboarding emails — one immediately and one after
a 5-minute delay.

## Qualifying conditions (all must be true)

1. The **order** has the tag `MakeOrder`
2. The **customer** has the tag `ColdCustomer`
3. The **order total** is greater than **₹2500**

If any condition fails, the workflow stops immediately and no email is sent.

## Flow

```
HTTP trigger (webhook)
        │  receives Shopify orders/create JSON
        ▼
[ 2 ] filter_conditions  (code)   ── fails? → $.flow.exit() → STOP
        │  all conditions pass
        ▼
[ 3 ] Gmail: Send Email           →  immediate greeting email
        │
        ▼
[ 4 ] delay_5_minutes  (code)     →  $.flow.delay(5 * 60 * 1000)
        │
        ▼
[ 5 ] Gmail: Send Email           →  "discount unlocked" email
```

## Repository contents

| Path | Purpose |
|------|---------|
| `workflow/01_filter_conditions.js` | Core logic — checks the 3 conditions, stops the flow if unmet, exports customer data |
| `workflow/02_send_greeting_email.js` | *Optional* code version of the immediate email (no-code Gmail action recommended) |
| `workflow/03_delay_5_minutes.js` | 5-minute pause between emails |
| `workflow/04_send_discount_email.js` | *Optional* code version of the discount email |
| `emails/greeting.html`, `emails/discount.html` | Email bodies |
| `sample/order.sample.json` | A sample payload that satisfies all conditions, for testing |

---

## Build & deploy (≈5 minutes)

### 1. Create the workflow
- Sign up at <https://pipedream.com> (free tier is enough).
- **New Workflow** → add a trigger → **HTTP / Webhook → New Requests**.
- Deploy. Pipedream gives you a unique endpoint URL — this is the URL you'd register
  in Shopify under **Settings → Notifications → Webhooks** for the `orders/create` event.
  (For grading you can just POST the sample payload to it — see Testing below.)

### 2. Add the condition check
- Add a step → **Run custom code (Node.js)**.
- Rename the step to exactly **`filter_conditions`** (the email steps reference this name).
- Paste the contents of `workflow/01_filter_conditions.js`.

### 3. Immediate greeting email
- Add a step → search **Gmail** → **Send Email** → connect your Google account.
- Configure:
  - **To:** `{{steps.filter_conditions.$return_value.customerEmail}}`
  - **Subject:** `We've received your order 🎉`
  - **Body (HTML):** paste `emails/greeting.html`; swap the placeholders for the
    variable picker values `steps.filter_conditions.$return_value.customerFirstName`
    and `...orderName`.
- (Or use the code step `workflow/02_send_greeting_email.js` instead.)

### 4. Delay 5 minutes
- Add a step → **Run custom code (Node.js)** → paste `workflow/03_delay_5_minutes.js`.
- (Or use the built-in **Delay** action set to 5 minutes.)

### 5. Discount email
- Add another **Gmail → Send Email** step, same **To** field, body from
  `emails/discount.html`. (Or code step `workflow/04_send_discount_email.js`.)

### 6. Deploy
- Click **Deploy**. The workflow is now live at your HTTP endpoint.

---

## Testing

Send the sample order to your trigger URL (replace with your real endpoint):

```bash
curl -X POST https://<your-endpoint>.m.pipedream.net \
  -H "Content-Type: application/json" \
  -d @sample/order.sample.json
```

- With `sample/order.sample.json` (has both tags + ₹2999) → both emails send.
- Edit the file to remove a tag or drop the amount below 2500 → the workflow should
  stop at `filter_conditions` and send nothing. Check the **Inspect** / Event History
  panel: the exit reason is logged there.

---

## Notes on design choices

- **Stopping the flow:** the code step uses `$.flow.exit(reason)`, the documented way to
  end a workflow early. Pipedream also offers a no-code **Filter → Exit Workflow on Custom
  Condition** action that does the same thing if you prefer zero code for the gate.
- **Tag matching** is case-insensitive and exact (tags are split on commas and trimmed),
  so `MakeOrder` won't accidentally match something like `MakeOrderLater`.
- **Amount:** Shopify sends `total_price` as a string in the store's currency; we
  `parseFloat` it and compare `> 2500`. If your store isn't in INR you'd also want to
  check `order.currency === "INR"`.
- **Delay** uses `$.flow.delay`, which pauses the workflow without consuming compute time.

---

## Submission details

- **Source Code / GitHub Repository:** _<add your repo link after pushing this folder>_
- **Deployment Link:** _<your Pipedream workflow / HTTP endpoint URL>_
- **Full Name:** _<your name>_
- **Phone Number:** _<your number>_
