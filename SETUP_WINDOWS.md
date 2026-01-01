# Setup Instructions for Windows

Since PowerShell script execution is disabled, follow these steps:

## Option 1: Enable Scripts (Recommended)

Run PowerShell as Administrator and execute:
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

Then install:
```bash
cd backend
npm install
npm start
```

## Option 2: Use CMD Instead

Open Command Prompt (cmd.exe) and run:
```cmd
cd backend
npm install
npm start
```

## Option 3: Install Manually

If npm won't work, install dependencies one by one in CMD:
```cmd
cd backend
npm install express
npm install puppeteer
npm install cors
npm install node-cache
npm install nodemon --save-dev
```

Then start:
```cmd
node server.js
```

---

## Complete Startup Guide

### Terminal 1 (Backend):
```cmd
cd c:\Users\JYOTI MANDAL\.gemini\antigravity\playground\ghost-kepler\backend
node server.js
```

### Terminal 2 (Frontend):
```cmd
cd c:\Users\JYOTI MANDAL\.gemini\antigravity\playground\ghost-kepler
python -m http.server 8080
```

### Browser:
Open: `http://localhost:8080`

---

## Testing the API

Once backend is running, test in browser:
```
http://localhost:3000/health
```

Should show:
```json
{"status":"ok","message":"SastaEkCart API is running"}
```

Test search:
```
http://localhost:3000/api/search?query=milk
```

This will scrape real data from Blinkit, Zepto, Instamart, and BigBasket!
