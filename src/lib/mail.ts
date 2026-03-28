import nodemailer from "nodemailer";

export async function sendMail(opts: { to: string; subject: string; text: string }) {
  const host = process.env.SMTP_HOST;
  if (!host) {
    return { sent: false as const, reason: "SMTP not configured" };
  }

  const port = Number(process.env.SMTP_PORT || "587");
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth:
      process.env.SMTP_USER && process.env.SMTP_PASS
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || "no-reply@school.local",
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
  });

  return { sent: true as const };
}
