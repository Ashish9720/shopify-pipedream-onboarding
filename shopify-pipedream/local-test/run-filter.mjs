/**
 * Local test harness for 01_filter_conditions.js
 * -----------------------------------------------
 * Pipedream provides `defineComponent` and the `$` helper at runtime in the
 * cloud. Locally we mock just enough of them so the SAME, unmodified step file
 * runs on your machine with plain Node.js. This lets you check the gate logic
 * before deploying.
 *
 * Run it with:   npm run test:local
 * (or)           node local-test/run-filter.mjs
 */

// 1) Mock the Pipedream global BEFORE importing the component.
globalThis.defineComponent = (component) => component;

// 2) Import the real step file (unchanged).
const { default: component } = await import("../workflow/01_filter_conditions.js");

// 3) A fake `$` object. In the real component, exit/delay are "return"ed, so we
//    just return a tagged sentinel we can detect afterwards.
function makeMock$() {
  return {
    flow: {
      exit: (reason) => ({ __exited: true, reason }),
      delay: (ms) => ({ __delayed: true, ms }),
    },
  };
}

// 4) Test scenarios: [label, orderPayload, shouldSendEmails].
const load = async (file) =>
  JSON.parse(await (await import("node:fs/promises")).readFile(new URL(file, import.meta.url)));

const base = await load("../sample/order.sample.json");

const clone = (obj) => JSON.parse(JSON.stringify(obj));

const scenarios = [
  ["PASS  — all conditions met", clone(base), true],
  [
    "STOP  — order missing MakeOrder tag",
    (() => { const o = clone(base); o.tags = "VIP"; return o; })(),
    false,
  ],
  [
    "STOP  — customer missing ColdCustomer tag",
    (() => { const o = clone(base); o.customer.tags = "newsletter"; return o; })(),
    false,
  ],
  [
    "STOP  — amount not > 2500",
    (() => { const o = clone(base); o.total_price = "1500.00"; return o; })(),
    false,
  ],
];

// 5) Run each scenario through the real run() function.
let failures = 0;
for (const [label, order, shouldSend] of scenarios) {
  const steps = { trigger: { event: { body: order } } };
  const result = await component.run({ steps, $: makeMock$() });

  const stopped = !!result?.__exited;
  const sent = !stopped; // if it didn't exit, it exported data => emails will send
  const ok = sent === shouldSend;
  if (!ok) failures++;

  console.log(`${ok ? "✅" : "❌"} ${label}`);
  if (stopped) {
    console.log(`      -> flow stopped: ${result.reason}`);
  } else {
    console.log(`      -> would email: ${result.customerEmail} (${result.customerFirstName}), amount ${result.orderAmount} ${result.currency}`);
  }
}

console.log(`\n${failures === 0 ? "All checks passed." : failures + " check(s) failed."}`);
process.exit(failures === 0 ? 0 : 1);
