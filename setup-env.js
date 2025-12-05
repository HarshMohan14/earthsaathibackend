import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envContent = `# Server Configuration
PORT=5000

# MongoDB Configuration
# For local MongoDB:
MONGODB_URI=mongodb://localhost:27017/earthsaathi

# For MongoDB Atlas (Cloud), use this format instead:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/earthsaathi?retryWrites=true&w=majority

# CORS Configuration
# Update these URLs to match your frontend development URLs
FRONTEND_URL=http://localhost:5173
ADMIN_PANEL_URL=http://localhost:5174

# JWT Secret (for future authentication)
# Generate a secure random string for production
JWT_SECRET=your-secret-key-here-change-in-production

# Email Configuration (for newsletter sending)
# For Gmail: Enable 2FA and use App Password
# IMPORTANT: Use App Password (16 characters), NOT your regular Gmail password
# Generate App Password: Google Account → Security → 2-Step Verification → App passwords
# Remove all spaces from the App Password (should be 16 characters without spaces)
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_APP_PASSWORD=your-16-char-app-password-no-spaces

# Environment
NODE_ENV=development
`;

const envPath = path.join(__dirname, '.env');

if (fs.existsSync(envPath)) {
  console.log('⚠️  .env file already exists. Skipping creation.');
  console.log('   If you want to recreate it, delete the existing .env file first.');
} else {
  fs.writeFileSync(envPath, envContent);
  console.log('✅ .env file created successfully!');
  console.log('📝 Please update the MongoDB URI and other configuration values as needed.');
}

