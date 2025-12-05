# Environment Variables Setup

## Quick Setup

Run the setup script to automatically create the `.env` file:

```bash
npm run setup-env
```

## Manual Setup

If you prefer to create the `.env` file manually:

1. Create a new file named `.env` in the `backend` directory
2. Copy and paste the following content:

```env
# Server Configuration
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

# Environment
NODE_ENV=development
```

3. Update the values according to your setup:
   - **MONGODB_URI**: Your MongoDB connection string
     - Local: `mongodb://localhost:27017/earthsaathi`
     - Atlas: `mongodb+srv://username:password@cluster.mongodb.net/earthsaathi`
   - **FRONTEND_URL**: URL where your main EarthSaathi site runs (default: `http://localhost:5173`)
   - **ADMIN_PANEL_URL**: URL where your admin panel runs (default: `http://localhost:5174`)
   - **JWT_SECRET**: A secure random string for authentication (change in production)

## MongoDB Setup Options

### Option 1: Local MongoDB

1. Install MongoDB locally
2. Start MongoDB service:
   ```bash
   # Windows
   mongod
   
   # macOS/Linux
   sudo systemctl start mongod
   ```
3. Use: `MONGODB_URI=mongodb://localhost:27017/earthsaathi`

### Option 2: MongoDB Atlas (Cloud)

1. Create a free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a new cluster
3. Create a database user
4. Get your connection string
5. Update `.env` with your Atlas connection string:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/earthsaathi?retryWrites=true&w=majority
   ```

## Important Notes

- The `.env` file is already in `.gitignore` and won't be committed to version control
- Never commit your `.env` file with real credentials
- For production, use environment variables provided by your hosting platform
- Change `JWT_SECRET` to a secure random string in production

## Verification

After creating the `.env` file, start the server:

```bash
npm run dev
```

You should see:
```
✅ Connected to MongoDB
🚀 Server running on port 5000
```

If you see connection errors, check your MongoDB URI in the `.env` file.

