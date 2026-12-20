import nodemailer from "nodemailer";

const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com";
const SMTP_PORT = Number(process.env.SMTP_PORT || 587);
const SMTP_USER = process.env.SMTP_USER || "";
const SMTP_PASS = process.env.SMTP_PASS || process.env.SMTP_PASSWORD || "";
const EMAIL_FROM = process.env.EMAIL_FROM || (SMTP_USER ? `FreshFruit <${SMTP_USER}>` : "FreshFruit <noreply@freshfruit.local>");

const hasRealSmtp =
  Boolean(SMTP_USER) &&
  Boolean(SMTP_PASS) &&
  !SMTP_USER.includes("<your_gmail") &&
  !SMTP_PASS.includes("<16_char");

const transporter = hasRealSmtp
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
      tls: { minVersion: "TLSv1.2" },
    })
  : null;

export async function sendEmail({
  to,
  subject,
  html,
  text,
}: {
  to: string;
  subject: string;
  html: string;
  text?: string;
}) {
  if (!transporter) {
    if (process.env.NODE_ENV === "development") {
      console.info(`[DEV EMAIL] To: ${to} | Subject: ${subject}\n${text || ""}`);
    }
    return { mocked: true };
  }

  try {
    return await transporter.sendMail({
      from: EMAIL_FROM,
      to,
      subject,
      html,
      text,
    });
  } catch (err) {
    console.error("[SMTP ERROR]", {
      host: SMTP_HOST,
      port: SMTP_PORT,
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}

export function renderOtpEmail(code: string, purposeLabel: string, expiryMinutes = 5) {
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #F8F8F0; padding: 32px; color: #1a2e22;">
      <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border-radius: 20px; padding: 32px; border: 1px solid #e5eadf;">
        <div style="font-size: 22px; font-weight: 700; color: #245C3A; margin-bottom: 8px;">FreshFruit</div>
        <p style="font-size: 15px; color: #4a5d52; margin: 0 0 24px;">${purposeLabel}</p>
        <div style="background: #F8F8F0; border: 1px dashed #4C9A5F; border-radius: 14px; padding: 20px; text-align: center; margin-bottom: 24px;">
          <div style="font-size: 34px; font-weight: 800; letter-spacing: 8px; color: #245C3A;">${code}</div>
        </div>
        <p style="font-size: 13px; color: #64746b; margin: 0;">
          This code is valid for <strong>${expiryMinutes} minutes</strong>. If you did not request this, you can safely ignore this email.
        </p>
      </div>
    </div>
  `;
}

export async function sendOtpEmail(to: string, code: string, purpose: string) {
  const labels: Record<string, { subject: string; heading: string }> = {
    admin_login: {
      subject: "FreshFruit Admin Verification Code",
      heading: "Use this one-time verification code to complete your admin sign-in.",
    },
    register: {
      subject: "Verify your FreshFruit account",
      heading: "Welcome to FreshFruit! Enter this code to verify your email address.",
    },
    reset_password: {
      subject: "Reset your FreshFruit password",
      heading: "Enter this code to reset your FreshFruit password.",
    },
    step_up: {
      subject: "FreshFruit Sensitive Action Verification",
      heading: "Confirm this sensitive admin action with the code below.",
    },
  };

  const info = labels[purpose] || {
    subject: "FreshFruit Verification Code",
    heading: "Your verification code:",
  };

  const expiry = Number(process.env.OTP_EXPIRY_MINUTES || 5);
  await sendEmail({
    to,
    subject: info.subject,
    html: renderOtpEmail(code, info.heading, expiry),
    text: `${info.heading}\n\nCode: ${code}\nValid for ${expiry} minutes.`,
  });
}
