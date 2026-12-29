import { Resend } from "resend";

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY is not set");
  return new Resend(key);
}

/**
 * Escape characters with HTML meaning so user-supplied values cannot
 * inject markup into an email body (e.g. phishing links via a ban reason).
 */
function escapeHtml(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getAppUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || "https://www.festoug.com").replace(/\/$/, "");
}

/**
 * Shared FESTOUG Editorial 70/20/10 transactional email shell:
 * Pure Obsidian (#0A0A0B) canvas, Warm Alabaster (#F5F3EF) ink,
 * Deep Emerald (#145C43 / #29A87A) accent, and Sculpted Blade F brand header.
 */
function renderBrandedEmail(options: {
  eyebrow: string;
  heading: string;
  headingColor?: string;
  bodyHtml: string;
  cta?: { label: string; href: string };
  footerNote?: string;
}): string {
  const appUrl = getAppUrl();
  const iconUrl = `${appUrl}/brand/logo-app-icon-192.png`;
  const headingColor = options.headingColor || "#F5F3EF";

  return `
    <div style="margin:0;padding:32px 16px;background:#0A0A0B;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#F5F3EF;">
      <table cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;margin:0 auto;border-collapse:collapse;background:#141416;border:1px solid #26262A;border-radius:14px;overflow:hidden;">
        <tr>
          <td style="padding:22px 28px;border-bottom:1px solid #26262A;background:#0F0F11;">
            <table cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
              <tr>
                <td style="padding-right:12px;">
                  <a href="${appUrl}" style="text-decoration:none;display:block;">
                    <img src="${iconUrl}" width="32" height="32" alt="FESTOUG" style="display:block;border:0;border-radius:7px;" />
                  </a>
                </td>
                <td>
                  <a href="${appUrl}" style="text-decoration:none;color:#F5F3EF;font-size:14px;font-weight:700;letter-spacing:0.26em;text-transform:uppercase;">FESTOUG</a>
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:32px 28px 28px;">
            <p style="margin:0 0 10px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#29A87A;">
              ${options.eyebrow}
            </p>
            <h2 style="margin:0 0 14px;font-size:22px;line-height:1.25;font-weight:700;letter-spacing:-0.02em;color:${headingColor};">
              ${options.heading}
            </h2>
            <div style="color:#A1A1AA;font-size:14px;line-height:1.7;">
              ${options.bodyHtml}
            </div>
            ${
              options.cta
                ? `<div style="margin-top:26px;">
                     <a href="${options.cta.href}" style="display:inline-block;background:#145C43;color:#F5F3EF;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">
                       ${options.cta.label}
                     </a>
                   </div>`
                : ""
            }
            ${
              options.footerNote
                ? `<p style="margin:26px 0 0;color:#71717A;font-size:12.5px;line-height:1.6;">
                     ${options.footerNote}
                   </p>`
                : ""
            }
          </td>
        </tr>
        <tr>
          <td style="padding:16px 28px;border-top:1px solid #26262A;background:#0F0F11;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:#71717A;">
            <a href="${appUrl}" style="color:#29A87A;text-decoration:none;">festoug.com</a>
            &nbsp;·&nbsp; Festo Wampamba &nbsp;·&nbsp; Kampala, Uganda
          </td>
        </tr>
      </table>
    </div>
  `;
}

export async function sendTrialWelcomeEmail(
  email: string,
  name: string,
  plan: string,
  trialEndsAt: Date
) {
  const resend = getResend();
  const dashboardUrl = `${getAppUrl()}/dashboard/subscription`;
  const endDate = trialEndsAt.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const safeName = escapeHtml(name);
  const safePlan = escapeHtml(plan);

  await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || "FESTOUG <onboarding@resend.dev>",
    to: email,
    subject: `Your 14-day free trial has started — ${plan} Plan`,
    html: renderBrandedEmail({
      eyebrow: "Free Trial Active",
      heading: `Welcome, ${safeName}.`,
      bodyHtml: `
        <p style="margin:0 0 16px;">
          Your <strong style="color:#29A87A;">${safePlan} Plan</strong> free trial is now active.
          You have full access until <strong style="color:#F5F3EF;">${endDate}</strong>.
        </p>
        <p style="margin:0 0 8px;color:#F5F3EF;font-weight:600;">What's included:</p>
        <ul style="margin:0;padding-left:18px;color:#A1A1AA;font-size:13.5px;line-height:1.9;">
          ${
            plan === "PRO"
              ? "<li>Monthly updates</li><li>Security monitoring</li><li>Uptime checks</li><li>Server management</li><li>Performance tuning</li><li>Priority support</li><li>Monthly report</li>"
              : "<li>Monthly updates</li><li>Security monitoring</li><li>Uptime checks</li><li>Email support</li>"
          }
        </ul>
      `,
      cta: { label: "View Your Trial →", href: dashboardUrl },
      footerNote: "Questions? Reply directly to this email — I read every one.",
    }),
  });
}

export async function sendTrialReminderEmail(
  email: string,
  name: string,
  plan: string,
  trialId: string,
  trialEndsAt: Date
) {
  const resend = getResend();
  const subscribeUrl = `${getAppUrl()}/trial/subscribe?id=${trialId}`;
  const endDate = trialEndsAt.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || "FESTOUG <onboarding@resend.dev>",
    to: email,
    subject: `Your free trial ends in 2 days — subscribe to keep access`,
    html: renderBrandedEmail({
      eyebrow: "Trial Reminder",
      heading: `Your trial ends ${endDate}`,
      bodyHtml: `
        <p style="margin:0;">
          Hi ${escapeHtml(name)}, your <strong style="color:#29A87A;">${escapeHtml(plan)} Plan</strong> trial is almost up.
          Subscribe now to keep your site protected and maintained with no interruption.
        </p>
      `,
      cta: { label: "Subscribe Now →", href: subscribeUrl },
      footerNote: `If you decide not to continue, your trial will simply expire on ${endDate}. No charge, ever.`,
    }),
  });
}

export async function sendSubscriptionConfirmedEmail(
  email: string,
  name: string,
  plan: string,
  billingCycle: string,
  nextRenewal: Date
) {
  const resend = getResend();
  const dashboardUrl = `${getAppUrl()}/dashboard/subscription`;
  const renewalDate = nextRenewal.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const price =
    plan === "PRO"
      ? billingCycle === "ANNUAL"
        ? "$990/year"
        : "$99/month"
      : billingCycle === "ANNUAL"
        ? "$290/year"
        : "$29/month";

  await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || "FESTOUG <onboarding@resend.dev>",
    to: email,
    subject: `Subscription confirmed — ${plan} Plan (${billingCycle})`,
    html: renderBrandedEmail({
      eyebrow: "Subscription Confirmed",
      heading: `You're all set, ${escapeHtml(name)}.`,
      bodyHtml: `
        <p style="margin:0;">
          Your <strong style="color:#29A87A;">${escapeHtml(plan)} Plan</strong> subscription is active at
          <strong style="color:#F5F3EF;">${price}</strong>. Next renewal: <strong style="color:#F5F3EF;">${renewalDate}</strong>.
        </p>
      `,
      cta: { label: "View Subscription →", href: dashboardUrl },
      footerNote: "To cancel or make changes at any time, reply directly to this email.",
    }),
  });
}

export async function sendPaymentAcknowledgmentEmail(inquiry: {
  name: string;
  email: string;
  plan: string;
  paymentStatus: string;
  paymentNote?: string | null;
}) {
  const resend = getResend();
  const appUrl = getAppUrl();
  const isDeposit = inquiry.paymentStatus === "DEPOSIT_RECEIVED";
  const safeName = escapeHtml(inquiry.name);
  const safePlan = escapeHtml(inquiry.plan);
  const safeNote = escapeHtml(inquiry.paymentNote);
  const subject = isDeposit
    ? `Deposit received — your project is confirmed`
    : `Payment received in full — let's get started!`;
  const heading = isDeposit
    ? `Deposit received, ${safeName}.`
    : `Full payment received, ${safeName}.`;
  const body = isDeposit
    ? `I've received your deposit for the <strong style="color:#29A87A;">${safePlan}</strong>. Your project is confirmed and I'll be in touch within one business day to kick things off.`
    : `I've received your full payment for the <strong style="color:#29A87A;">${safePlan}</strong>. Development begins now — I'll follow up shortly with milestones and timelines.`;

  await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || "FESTOUG <onboarding@resend.dev>",
    to: inquiry.email,
    subject,
    html: renderBrandedEmail({
      eyebrow: isDeposit ? "Deposit Confirmed" : "Payment Confirmed",
      heading,
      bodyHtml: `
        <p style="margin:0;">${body}</p>
        ${
          safeNote
            ? `<div style="background:#0F0F11;border:1px solid #26262A;border-radius:10px;padding:14px 16px;margin-top:20px;">
                 <p style="margin:0 0 6px;color:#71717A;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;">Note from Festo</p>
                 <p style="margin:0;color:#F5F3EF;font-size:13.5px;line-height:1.6;">${safeNote}</p>
               </div>`
            : ""
        }
      `,
      cta: { label: "View Project Brief →", href: `${appUrl}/get-started` },
      footerNote: "Questions? Reply directly to this email — I read every one.",
    }),
  });
}

export async function sendAccountBannedEmail(
  email: string,
  name: string | null,
  reason: string
) {
  const resend = getResend();
  const displayName = escapeHtml(name) || "there";
  const safeEmail = escapeHtml(email);
  const safeReason = escapeHtml(reason);

  await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || "FESTOUG <onboarding@resend.dev>",
    to: email,
    subject: "Your FESTOUG account has been suspended",
    html: renderBrandedEmail({
      eyebrow: "Account Notice",
      heading: `Account suspended, ${displayName}`,
      headingColor: "#F87171",
      bodyHtml: `
        <p style="margin:0;">
          Your FESTOUG account associated with <strong style="color:#F5F3EF;">${safeEmail}</strong> has been permanently suspended.
        </p>
        <div style="background:#1C0F10;border:1px solid #5C1D21;border-radius:10px;padding:14px 16px;margin-top:20px;">
          <p style="margin:0 0 6px;color:#FCA5A5;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;">Reason</p>
          <p style="margin:0;color:#FECACA;font-size:13.5px;line-height:1.6;">${safeReason}</p>
        </div>
      `,
      footerNote: "If you believe this is a mistake, reply to this email to appeal.",
    }),
  });
}

export async function sendProjectInquiryNotification(inquiry: {
  name: string;
  email: string;
  company?: string | null;
  plan: string;
  timeline: string;
  vision: string;
}) {
  const resend = getResend();
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL || "festotechug@gmail.com";
  const appUrl = getAppUrl();

  const safeName = escapeHtml(inquiry.name);
  const safeEmail = escapeHtml(inquiry.email);
  const safeCompany = escapeHtml(inquiry.company);
  const safePlan = escapeHtml(inquiry.plan);
  const safeTimeline = escapeHtml(inquiry.timeline);
  const safeVision = escapeHtml(inquiry.vision).replace(/\n/g, "<br/>");

  await resend.emails.send({
    from: process.env.RESEND_FROM_EMAIL || "FESTOUG <onboarding@resend.dev>",
    to: adminEmail,
    subject: `New Project Inquiry — ${inquiry.plan} from ${inquiry.name}`,
    html: renderBrandedEmail({
      eyebrow: "New Client Inquiry",
      heading: `Project brief from ${safeName}`,
      bodyHtml: `
        <p style="margin:0 0 20px;">Submitted via <strong style="color:#29A87A;">${safePlan}</strong> on festoug.com.</p>
        <table cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;margin-bottom:20px;">
          <tr><td style="padding:7px 0;color:#71717A;font-size:13px;width:110px;">Name</td><td style="padding:7px 0;color:#F5F3EF;font-size:13.5px;">${safeName}</td></tr>
          <tr><td style="padding:7px 0;color:#71717A;font-size:13px;">Email</td><td style="padding:7px 0;font-size:13.5px;"><a href="mailto:${safeEmail}" style="color:#29A87A;text-decoration:none;">${safeEmail}</a></td></tr>
          ${safeCompany ? `<tr><td style="padding:7px 0;color:#71717A;font-size:13px;">Company</td><td style="padding:7px 0;color:#F5F3EF;font-size:13.5px;">${safeCompany}</td></tr>` : ""}
          <tr><td style="padding:7px 0;color:#71717A;font-size:13px;">Plan</td><td style="padding:7px 0;color:#29A87A;font-size:13.5px;font-weight:600;">${safePlan}</td></tr>
          <tr><td style="padding:7px 0;color:#71717A;font-size:13px;">Timeline</td><td style="padding:7px 0;color:#F5F3EF;font-size:13.5px;">${safeTimeline}</td></tr>
        </table>
        <div style="background:#0F0F11;border:1px solid #26262A;border-radius:10px;padding:16px;">
          <p style="margin:0 0 8px;color:#71717A;font-size:11px;text-transform:uppercase;letter-spacing:0.08em;">Vision / Requirements</p>
          <p style="margin:0;color:#F5F3EF;font-size:13.5px;line-height:1.7;">${safeVision}</p>
        </div>
      `,
      cta: { label: "Open in Admin →", href: `${appUrl}/admin/inquiries` },
    }),
  });
}
