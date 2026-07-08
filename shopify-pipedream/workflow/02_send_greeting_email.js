/**
 * STEP 3 — Send the immediate greeting email
 * ------------------------------------------
 * RECOMMENDED: use the no-code "Gmail → Send Email" action instead of this
 * file (see README). This code version is provided so the whole flow can be
 * expressed as source if you prefer. It sends via the Gmail API using the
 * OAuth token from the connected Gmail account.
 */
import { axios } from "@pipedream/platform";

export default defineComponent({
  props: {
    gmail: { type: "app", app: "gmail" },
  },
  async run({ steps, $ }) {
    const { customerEmail, customerFirstName, orderName } =
      steps.filter_conditions.$return_value;

    const subject = `We've received your order ${orderName} 🎉`;
    const html = `
      <p>Hi ${customerFirstName},</p>
      <p>Thanks so much for your order <strong>${orderName}</strong> — it's landed with us
      and we're already on it.</p>
      <p>We're genuinely excited to onboard you and get you set up. You'll hear from us
      again shortly with something special. 👀</p>
      <p>Warmly,<br/>The Team</p>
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
