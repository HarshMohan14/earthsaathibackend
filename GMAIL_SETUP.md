# Gmail Setup for Newsletter Sending

## Quick Setup Guide

### Step 1: Enable 2-Factor Authentication

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Under "Signing in to Google", click **2-Step Verification**
3. Follow the prompts to enable 2FA

### Step 2: Generate App Password

1. Go back to [Google Account Security](https://myaccount.google.com/security)
2. Under "Signing in to Google", click **App passwords**
   - If you don't see this option, make sure 2FA is enabled first
3. Select **Mail** as the app
4. Select **Other (Custom name)** as the device
5. Enter "EarthSaathi Backend" as the name
6. Click **Generate**
7. **Copy the 16-character password** (it looks like: `abcd efgh ijkl mnop`)

### Step 3: Configure Backend

Edit `backend/.env` file:

```env
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_APP_PASSWORD=abcdefghijklmnop
```

**Important Notes:**
- Use the **16-character App Password**, NOT your regular Gmail password
- Remove spaces from the App Password (it should be 16 characters without spaces)
- The EMAIL_USER should be your full Gmail address

### Step 4: Restart Backend Server

```bash
cd backend
npm run dev
```

### Step 5: Test

Try sending a newsletter from the admin panel. The error should be resolved.

## Common Issues

### "Invalid login" or "Bad credentials" Error

**Causes:**
1. Using regular Gmail password instead of App Password
2. App Password has spaces (remove them)
3. 2FA is not enabled
4. Wrong email address

**Solutions:**
1. ✅ Generate a new App Password following Step 2 above
2. ✅ Remove all spaces from the App Password
3. ✅ Ensure 2FA is enabled
4. ✅ Double-check EMAIL_USER matches your Gmail address exactly

### "Less secure app access" Error

**Solution:** This is outdated. Use App Passwords instead (as described above).

## Alternative: Use Other Email Services

If Gmail doesn't work, consider:

### SendGrid (Recommended for Production)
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

## Verification

After setup, test by:
1. Creating a newsletter in admin panel
2. Publishing it
3. Clicking "Send Newsletter"
4. Check backend console for success messages
5. Check your email inbox

If you see "Newsletter sent to X subscribers", it's working! ✅

