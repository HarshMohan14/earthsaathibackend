import nodemailer from 'nodemailer';
import crypto from 'crypto';
import NewsletterSubscriber from '../models/NewsletterSubscriber.js';

// Email transporter configuration
// For production, use environment variables for credentials
const createTransporter = () => {
  // Check if email credentials are configured
  if (!process.env.EMAIL_USER) {
    throw new Error('EMAIL_USER is not configured in .env file');
  }

  const emailPassword = process.env.EMAIL_APP_PASSWORD || process.env.EMAIL_PASSWORD;
  if (!emailPassword) {
    throw new Error('EMAIL_APP_PASSWORD or EMAIL_PASSWORD is not configured in .env file. For Gmail, you must use an App Password (not your regular password).');
  }

  // Using Gmail as example - update with your email service
  // For production, use services like SendGrid, Mailgun, AWS SES, etc.
  return nodemailer.createTransport({
    service: process.env.EMAIL_SERVICE || 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: emailPassword.trim() // Remove any whitespace
    },
    // Additional options for better compatibility
    secure: true,
    tls: {
      rejectUnauthorized: false
    }
  });
};

// Send newsletter to a single subscriber
export const sendNewsletterToSubscriber = async (subscriber, newsletter, baseUrl = 'http://localhost:5173') => {
  try {
    // Verify email configuration before attempting to send
    if (!process.env.EMAIL_USER || (!process.env.EMAIL_PASSWORD && !process.env.EMAIL_APP_PASSWORD)) {
      return {
        success: false,
        error: 'Email service is not configured. Please set EMAIL_USER and EMAIL_APP_PASSWORD in .env file. See backend/GMAIL_SETUP.md for instructions.'
      };
    }

    let transporter;
    try {
      transporter = createTransporter();
    } catch (configError) {
      return {
        success: false,
        error: configError.message
      };
    }
    
    // Verify connection before sending (optional - can be slow, so we'll catch errors during send instead)
    // await transporter.verify();

    const unsubscribeUrl = `${baseUrl}/unsubscribe/${subscriber.unsubscribeToken}`;

    const mailOptions = {
      from: `"EarthSaathi" <${process.env.EMAIL_USER}>`,
      to: subscriber.email,
      subject: newsletter.subject,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${newsletter.subject}</title>
            <style>
              body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #01DC98 0%, #021358 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
              .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
              .footer { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; font-size: 12px; color: #666; }
              .unsubscribe { color: #999; text-decoration: none; }
              .button { display: inline-block; padding: 12px 24px; background: #01DC98; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            </style>
          </head>
          <body>
            <div class="header">
              <h1>EarthSaathi</h1>
            </div>
            <div class="content">
              <h2>${newsletter.title}</h2>
              ${newsletter.excerpt ? `<p style="font-style: italic; color: #666;">${newsletter.excerpt}</p>` : ''}
              <div style="white-space: pre-wrap;">${newsletter.content.replace(/\n/g, '<br>')}</div>
              ${newsletter.author ? `<p style="margin-top: 30px;"><strong>— ${newsletter.author}</strong></p>` : ''}
            </div>
            <div class="footer">
              <p>You received this email because you subscribed to EarthSaathi newsletter.</p>
              <p>
                <a href="${unsubscribeUrl}" class="unsubscribe">Unsubscribe from this list</a>
              </p>
              <p style="margin-top: 20px;">© ${new Date().getFullYear()} EarthSaathi. All rights reserved.</p>
            </div>
          </body>
        </html>
      `,
      text: `
        ${newsletter.title}\n\n
        ${newsletter.excerpt ? newsletter.excerpt + '\n\n' : ''}
        ${newsletter.content}\n\n
        ${newsletter.author ? `— ${newsletter.author}\n\n` : ''}
        ---
        You received this email because you subscribed to EarthSaathi newsletter.
        Unsubscribe: ${unsubscribeUrl}
      `
    };

    const info = await transporter.sendMail(mailOptions);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error(`Error sending email to ${subscriber.email}:`, error);
    
    // Provide more helpful error messages
    let errorMessage = error.message;
    if (error.code === 'EAUTH') {
      errorMessage = 'Gmail authentication failed. Please check your EMAIL_USER and EMAIL_APP_PASSWORD in .env file. Make sure you are using a Gmail App Password (not your regular password) and that 2FA is enabled.';
    } else if (error.code === 'ECONNECTION') {
      errorMessage = 'Cannot connect to email server. Check your internet connection and email service configuration.';
    }
    
    return { success: false, error: errorMessage };
  }
};

// Send newsletter to all active subscribers
export const sendNewsletterToAllSubscribers = async (newsletter, baseUrl = 'http://localhost:5173') => {
  try {
    const activeSubscribers = await NewsletterSubscriber.find({ status: 'active' });
    
    if (activeSubscribers.length === 0) {
      return { 
        success: false, 
        message: 'No active subscribers found',
        sent: 0,
        failed: 0
      };
    }

    const results = {
      total: activeSubscribers.length,
      sent: 0,
      failed: 0,
      errors: []
    };

    // Send emails in batches to avoid overwhelming the email service
    const batchSize = 10;
    for (let i = 0; i < activeSubscribers.length; i += batchSize) {
      const batch = activeSubscribers.slice(i, i + batchSize);
      
      await Promise.all(
        batch.map(async (subscriber) => {
          const result = await sendNewsletterToSubscriber(subscriber, newsletter, baseUrl);
          if (result.success) {
            results.sent++;
          } else {
            results.failed++;
            results.errors.push({
              email: subscriber.email,
              error: result.error
            });
          }
        })
      );

      // Small delay between batches to avoid rate limiting
      if (i + batchSize < activeSubscribers.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return {
      success: results.failed === 0,
      message: `Newsletter sent to ${results.sent} subscribers${results.failed > 0 ? `, ${results.failed} failed` : ''}`,
      ...results
    };
  } catch (error) {
    console.error('Error sending newsletter to all subscribers:', error);
    return {
      success: false,
      error: error.message,
      sent: 0,
      failed: 0
    };
  }
};

