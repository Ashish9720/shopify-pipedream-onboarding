/**
 * STEP 4 (code) — delay_5_minutes
 * -------------------------------
 * Pauses the workflow for 5 minutes between the two emails.
 *
 * $.flow.delay does NOT count against compute time while paused — the workflow
 * enters a "Paused" state and resumes automatically after the delay.
 *
 * Alternative (no-code): add the built-in "Delay" action and set it to
 * 5 minutes. Both do the same thing under the hood.
 *   Docs: https://pipedream.com/docs/workflows/building-workflows/code/nodejs/delay
 */
export default defineComponent({
  async run({ steps, $ }) {
    // 5 minutes = 5 * 60 * 1000 milliseconds
    return $.flow.delay(5 * 60 * 1000);
  },
});
