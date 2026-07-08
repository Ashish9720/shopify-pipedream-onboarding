/**
 * STEP 5 — Send the "discount unlocked" email (after the 5-minute delay)
 * ----------------------------------------------------------------------
 * RECOMMENDED: use the no-code "Gmail → Send Email" action (see README).
 * This code version mirrors step 3.
 */
import { axios } from "@pipedream/platform";

export default defineComponent({
  props: {
    gmail: { type: "app", app: "gmail" },
  },
  async run({ steps, $ }) {
    const { customerEmail, customerFirstName } =
      steps.filter_conditions.$return_value;

    const subject = "🎁 A special discount just unlocked for you";
    const html = `
      <p>Hi ${customerFirstName},</p>
      <p>Good news — you've unlocked an exclusive discount as one of our new customers!</p>
      <p>Use code <strong>WELCOME15</strong> at checkout for <strong>15% off</strong>
      your next order. It's our way of saying thanks for coming on board.</p>
      <p>Happy shopping,<br/>The Team</p>
    `;

    const raw = Buffer.from(
      [
        `To: ${customerEmail}`,
        `Subject: ${subject}`,
        "MIME-Version: 1.0",
        "Content-Type: text/html; charset=utf-8",
        "",
        html,
      ].join("\r\n")
    )
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    return await axios($, {
      method: "POST",
      url: "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      headers: { Authorization: `Bearer ${this.gmail.$auth.oauth_access_token}` },
      data: { raw },
    });
  },
});
