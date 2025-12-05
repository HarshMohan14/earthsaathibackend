# Troubleshooting Guide

## Common Error: "Unexpected token '<', "<!DOCTYPE "... is not valid JSON"

This error occurs when the frontend receives HTML instead of JSON from the API. This usually means:

### 1. Backend Server Not Running

**Solution:**
```bash
cd backend
npm install  # Make sure all dependencies are installed
npm run dev  # Start the backend server
```

You should see:
```
✅ Connected to MongoDB
🚀 Server running on port 5000
📡 API available at http://localhost:5000/api
```

### 2. Missing Dependencies

**Solution:**
```bash
cd backend
npm install bcryptjs
```

### 3. MongoDB Not Running

**Solution:**
- **Local MongoDB:** Start MongoDB service
  ```bash
  # Windows
  mongod
  
  # macOS/Linux
  sudo systemctl start mongod
  ```

- **MongoDB Atlas:** Check your connection string in `.env` file

### 4. Wrong API URL

**Check:**
1. Verify `VITE_API_URL` in `admin-panel/.env` file
2. Should be: `VITE_API_URL=http://localhost:5000/api`
3. Restart the admin panel dev server after changing `.env`

### 5. CORS Issues

**Check:**
1. Verify `ADMIN_PANEL_URL` in `backend/.env` file
2. Should be: `ADMIN_PANEL_URL=http://localhost:5174`
3. Restart the backend server after changing `.env`

## Quick Checklist

- [ ] Backend server is running on port 5000
- [ ] MongoDB is running and connected
- [ ] All dependencies installed (`npm install` in backend)
- [ ] `.env` file exists in backend directory
- [ ] `.env` file exists in admin-panel directory
- [ ] API URL is correct in admin-panel `.env`
- [ ] CORS URLs are correct in backend `.env`
- [ ] Both servers restarted after `.env` changes

## Test Backend Connection

Open in browser or use curl:
```
http://localhost:5000/api/health
```

Should return:
```json
{
  "status": "OK",
  "message": "EarthSaathi API is running"
}
```

If you get an error, the backend is not running properly.

