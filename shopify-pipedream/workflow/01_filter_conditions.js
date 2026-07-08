/**
 * STEP 2 (code) — filter_conditions
 * -----------------------------------
 * Runs right after the HTTP trigger. Validates the three gate conditions
 * against the Shopify `orders/create` webhook payload:
 *
 *   1. Order      has the tag   "MakeOrder"
 *   2. Customer   has the tag   "ColdCustomer"
 *   3. Order total is > 2500 (INR)
 *
 * If ANY condition fails, we call $.flow.exit() to stop the whole workflow
 * so no emails are sent. If all pass, we export the fields the email steps
 * need (reference them later as steps.filter_conditions.$return_value.*).
 *
 * Shopify payload reference:
 *   https://shopify.dev/docs/api/admin-rest/2023-10/resources/webhook#event-topics-orders-create
 */
export default defineComponent({
  async run({ steps, $ }) {
    // Pipedream parses the JSON body of the webhook into steps.trigger.event.body
    const order = steps.trigger.event.body;

    if (!order || typeof order !== "object") {
      return $.flow.exit("No JSON body found on the webhook. Stopping flow.");
    }

    // Shopify sends tags as a single comma-separated string, e.g. "MakeOrder, VIP".
    // Normalise into a lowercase array so the match is exact + case-insensitive.
    const parseTags = (tags) =>
      String(tags || "")
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

    const orderTags = parseTags(order.tags);
    const customerTags = parseTags(order.customer?.tags);

    // total_price is a STRING in Shopify (e.g. "2999.00"). Fall back to
    // current_total_price if total_price is missing.
    const orderAmount = parseFloat(
      order.total_price ?? order.current_total_price ?? "0"
    );

    const hasOrderTag = orderTags.includes("makeorder");
    const hasCustomerTag = customerTags.includes("coldcustomer");
    const amountOk = orderAmount > 2500;

    // Where to send the emails: prefer the customer record, fall back to the
    // order-level contact email.
    const customerEmail =
      order.customer?.email || order.email || order.contact_email;

    // --- The gate -----------------------------------------------------------
    if (!hasOrderTag || !hasCustomerTag || !amountOk) {
      return $.flow.exit(
        `Conditions not met — MakeOrder:${hasOrderTag}, ` +
          `ColdCustomer:${hasCustomerTag}, amount>2500:${amountOk} ` +
          `(amount=${orderAmount}). Stopping flow.`
      );
    }

    if (!customerEmail) {
      return $.flow.exit("All tags matched but no customer email present. Stopping flow.");
    }

    // --- Passed: export data for the downstream email steps -----------------
    return {
      customerEmail,
      customerFirstName: order.customer?.first_name || "there",
      orderName: order.name || `#${order.order_number || ""}`.trim(),
      orderAmount,
      currency: order.currency || "INR",
    };
  },
});
