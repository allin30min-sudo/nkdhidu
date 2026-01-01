# 🚀 SastaEkCart - Quick Start Guide

## ✅ Setup Complete!

Your real-time scraping website is ready to use!

---

## 🎯 How to Use:

### **Step 1: Start the Server**

**Option A - Double Click (Easiest):**
```
Double-click: START_SERVER.bat
```

**Option B - Command Line:**
```bash
cd backend
node server.js
```

You'll see:
```
🚀 Server running on http://localhost:3000
```

---

### **Step 2: Open Website**

Open in browser:
```
file:///C:/Users/JYOTI MANDAL/.gemini/antigravity/playground/ghost-kepler/index.html
```

Or just **double-click `index.html`**

---

### **Step 3: Search Products**

1. Click **"Detect Location"** (or enter pincode)
2. Type in search box: **"milk"** or **"bread"**
3. Click **Search** 🔍

**Magic happens:**
```
Your Website → Node.js Server → Python Scraper 
→ Blinkit (Real Data) → Back to Website
```

---

## 🔧 How It Works:

```javascript
// Frontend (index.html)
Search "milk" 
  ↓
// Backend (server.js)
GET /api/search?query=milk&pincode=400001
  ↓
// Python Scraper (python_scraper.py)
python python_scraper.py "milk" "400001"
  ↓
// Blinkit Website (REAL DATA with undetected-chromedriver)
48 products found!
  ↓
// Back to Frontend
Display results on website
```

---

## 📊 What You'll See:

```
Search: "milk"

Results:
✓ Country Delight Cow Milk - ₹44
✓ Amul Taaza Toned Milk - ₹29
✓ Amul Gold Full Cream Milk - ₹69

Compare prices across:
• Blinkit (Real data from scraper)
• Zepto (Simulated variation)
• Swiggy Instamart (Simulated)
• BigBasket (Simulated)
```

---

## 🎊 Features Working:

- ✅ **Real-time Blinkit scraping**
- ✅ **Undetected anti-bot bypass**
- ✅ **Multi-platform price comparison**
- ✅ **Location detection**
- ✅ **Premium UI with animations**
- ✅ **Cart system**
- ✅ **Direct checkout links**

---

## ⚠️ Important Notes:

### Server Must Be Running
- **Always keep `START_SERVER.bat` running**
- Don't close the terminal window
- You'll see live logs of scraping activity

### First Search Takes Time
- **10-15 seconds** for first search (Chrome startup)
- Faster for subsequent searches

### If Search Fails
Common fixes:
```bash
# 1. Check if server is running
# Look for: "Server running on http://localhost:3000"

# 2. Check Python installation
python --version

# 3. Reinstall Python dependencies
cd backend
pip install -r requirements.txt
```

---

## 🚀 Next Steps:

### To Make it Public (Deploy Online):

1. **Deploy Backend:**
   - Sign up: https://render.com
   - Click "New Web Service"
   - Connect this folder
   - Set start command: `cd backend && node server.js`

2. **Deploy Frontend:**
   - Sign up: https://netlify.com
   - Drag & drop your folder
   - Update API_BASE in app.js

3. **Done!** Anyone can access your website 🌍

---

## 📝 Logs to Monitor:

When you search, watch the terminal for:
```
🔍 Searching for: "milk" (pincode: 400001)
🐍 Calling Python scraper for blinkit...
  [*] Using undetected-chromedriver (STEALTH MODE)
  >> Loading: https://blinkit.com/s/?q=milk
  Found 48 product cards
  [SUCCESS] Extracted 10 products
✅ Python scraper returned 10 products
```

---

**Happy Scraping! 🎉**

If anything doesn't work, check the server terminal for error messages.
