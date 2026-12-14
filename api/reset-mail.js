import nodemailer from "nodemailer";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ message: "Method not allowed." });
    return;
  }

  const secret = process.env.RESET_MAIL_SECRET || "";
  const provided = req.headers["x-reset-secret"] || "";

  if (!secret || provided !== secret) {
    res.status(401).json({ message: "Unauthorized." });
    return;
  }

  const to = String(req.body?.to || "").trim();
  const subject = String(req.body?.subject || "").trim();
  const text = String(req.body?.text || "");
  const html = String(req.body?.html || "");
  const user = (process.env.GMAIL_USER || "").trim();
  const pass = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s/g, "");

  if (!to || !subject || !text || !user || !pass) {
    res.status(400).json({ message: "Missing fields." });
    return;
  }

  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 587,
      secure: false,
      auth: { user, pass },
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 8000,
    });

    await transporter.sendMail({
      from: { name: "NexuvoSaudi", address: user },
      replyTo: user,
      to,
      subject,
      text,
      html: html || undefined,
    });

    res.status(200).json({ ok: true });
  } catch {
    res.status(502).json({ message: "Could not send the email." });
  }
}
