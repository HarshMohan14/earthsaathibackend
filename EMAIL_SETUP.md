# Email Configuration Guide

To enable newsletter email sending, you need to configure email service credentials in your `.env` file.

## Quick Setup

Add these variables to your `backend/.env` file:

```env
# Email Configuration
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password
# OR use EMAIL_APP_PASSWORD for Gmail App Password
EMAIL_APP_PASSWORD=your-gmail-app-password
```

## Gmail Setup (Recommended for Development)

1. **Enable 2-Factor Authentication** on your Gmail account
2. **Generate App Password**:
   - Go to Google Account Settings
   - Security → 2-Step Verification → App passwords
   - Generate a new app password for "Mail"
   - Copy the 16-character password
3. **Add to `.env`**:
   ```env
   EMAIL_SERVICE=gmail
   EMAIL_USER=your-email@gmail.com
   EMAIL_APP_PASSWORD=your-16-char-app-password
   ```

## Other Email Services

### SendGrid
```env
EMAIL_SERVICE=smtp
EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_USER=apikey
EMAIL_PASSWORD=your-sendgrid-api-key
```

### Mailgun
```env
EMAIL_SERVICE=smtp
EMAIL_HOST=smtp.mailgun.org
EMAIL_PORT=587
EMAIL_USER=your-mailgun-username
EMAIL_PASSWORD=your-mailgun-password
```

### AWS SES
```env
EMAIL_SERVICE=ses
EMAIL_HOST=email-smtp.region.amazonaws.com
EMAIL_PORT=587
EMAIL_USER=your-aws-access-key
EMAIL_PASSWORD=your-aws-secret-key
```

## Testing Email Configuration

After setting up, test by:
1. Creating a newsletter in the admin panel
2. Publishing it (status: published)
3. Clicking "Send Newsletter" button
4. Check your email inbox

## Production Recommendations

For production, use professional email services:
- **SendGrid** - Free tier: 100 emails/day
- **Mailgun** - Free tier: 5,000 emails/month
- **AWS SES** - Very affordable, pay per email
- **Postmark** - Great deliverability

## Troubleshooting

### "Invalid login" error
- Check your email and password are correct
- For Gmail, make sure you're using App Password, not regular password
- Ensure 2FA is enabled if using Gmail

### Emails not sending
- Check email service credentials
- Verify SMTP settings
- Check spam folder
- Review email service logs

### Rate limiting
- Email services have rate limits
- The system sends in batches of 10 with 1-second delays
- For large lists, consider using a queue system

