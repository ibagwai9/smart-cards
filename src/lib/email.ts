import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.EMAIL_FROM || 'noreply@smartcardstudio.com';

export async function sendDownloadReady(to: string, orgName: string, downloadUrl: string) {
  return resend.emails.send({
    from: FROM,
    to,
    subject: 'Your ID cards are ready — SmartCard Studio',
    html: `<p>Hi ${orgName},</p><p>Your ID cards have been generated. <a href="${downloadUrl}">Download PDF</a></p><p>Link expires in 1 hour.</p>`,
  });
}

export async function sendOrderConfirmation(to: string, orderId: string, amount: number) {
  return resend.emails.send({
    from: FROM,
    to,
    subject: `Order confirmed — SmartCard Studio #${orderId}`,
    html: `<p>Your print order has been received. Amount: ₦${(amount / 100).toLocaleString()}. We'll notify you when it ships.</p>`,
  });
}
