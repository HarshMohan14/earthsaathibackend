import nodemailer from 'nodemailer';
import { config } from './config.js';

const { mail } = config;
export const mailReady = Boolean(mail.user && mail.pass);

const transporter = mailReady
  ? nodemailer.createTransport({
      ...(mail.smtpHost ? { host: mail.smtpHost, port: mail.smtpPort, secure: mail.smtpSecure } : { service: 'gmail' }),
      auth: { user: mail.user, pass: mail.pass },
      disableFileAccess: true,
      disableUrlAccess: true,
    })
  : null;

export const esc = (v = '') =>
  String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const oneLine = (s) => String(s || '').replace(/[\r\n]+/g, ' ').slice(0, 200);
const filled = (rows) => rows.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '');

function html(title, rows, adminLink) {
  const body = filled(rows)
    .map(
      ([k, v]) => `<tr>
  <td style="padding:10px 14px;border-bottom:1px solid #e6ecf3;color:#6b7690;font-size:13px;width:170px;vertical-align:top">${esc(k)}</td>
  <td style="padding:10px 14px;border-bottom:1px solid #e6ecf3;color:#0b1d5e;font-size:15px;white-space:pre-wrap">${esc(v)}</td></tr>`,
    )
    .join('');
  return `<!doctype html><html><body style="margin:0;background:#f3f9f7;font-family:Inter,Arial,sans-serif">
<div style="max-width:620px;margin:24px auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e6ecf3">
<div style="background:#0b1d5e;padding:22px 24px;color:#fff">
<div style="font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:#01dc98">EarthSaathi website</div>
<div style="font-size:22px;font-weight:700;margin-top:6px">${esc(title)}</div></div>
<table style="width:100%;border-collapse:collapse">${body}</table>
<div style="padding:16px 24px;color:#6b7690;font-size:12px">Reply to this email to answer the sender directly.${
    adminLink ? ` Also saved in the <a href="${esc(adminLink)}" style="color:#0d7a56">admin panel</a>.` : ''
  }<br/>Received ${esc(new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }))} IST</div></div></body></html>`;
}

export async function deliver({ subject, title, rows, replyTo, attachments, adminPath }) {
  if (!transporter) {
    const err = new Error('Email is not configured on the server.');
    err.status = 503;
    throw err;
  }
  await transporter.sendMail({
    from: { name: 'EarthSaathi Website', address: mail.user },
    to: mail.to,
    replyTo: replyTo || undefined,
    subject: oneLine(subject),
    html: html(title, rows, adminPath ? `${config.siteUrl}${adminPath}` : ''),
    text: `${title}\n\n${filled(rows).map(([k, v]) => `${k}: ${v}`).join('\n')}\n`,
    attachments,
  });
}
