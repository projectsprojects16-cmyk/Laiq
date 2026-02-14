# STPL PWA - Google Drive Database Integration

## Files Included

### 1. Backend Code
- **STPL_Google_Apps_Script_Backend.js** - Complete Google Apps Script code for all modules

### 2. Setup Guide
- **STPL_Google_Drive_Database_Setup_Guide.md** - Detailed step-by-step setup instructions

### 3. Updated Frontend Files (with API Integration)
- **login.html** - Updated with Google Apps Script API calls
- **signup-approvals.html** - Updated with Google Apps Script API calls

### 4. Previously Fixed Files
- **hostel.html** - Submit button always enabled, form fixes
- **hostel_export.html** - PDF with pictures, CSV data only
- **inventory.html** - Video attachment fixed, submit button enabled
- **inventory_export.html** - PDF with video player, CSV data only

### 5. Other PWA Files (unchanged)
- index.html, dashboard.html, Administration.html
- new-complaint.html, Submitted-complaints.html
- logo.png, manifest.json, service-worker.js

---

## Quick Setup Steps

### Step 1: Google Apps Script Setup
1. Go to https://script.google.com
2. Sign in with **projectsprojects16@gmail.com**
3. Create new project: **"STPL_PWA_Backend"**
4. Paste code from `STPL_Google_Apps_Script_Backend.js`
5. Save (Ctrl+S)

### Step 2: Deploy Web App
1. Click **Deploy > New deployment**
2. Select type: **Web app**
3. Settings:
   - Description: `STPL PWA Backend API`
   - Execute as: `Me`
   - Who has access: `Anyone`
4. Click **Deploy**
5. **Copy the Web App URL**

### Step 3: Update Frontend
1. Open `login.html` and `signup-approvals.html`
2. Find this line:
   ```javascript
   const API_URL = 'YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE';
   ```
3. Replace with your actual Web App URL:
   ```javascript
   const API_URL = 'https://script.google.com/macros/s/AKfycbx.../exec';
   ```

### Step 4: Test
1. Open login.html
2. Try to login
3. Check Google Drive - `STPL_PWA_Database` folder should be created automatically

---

## Google Drive Folder Structure (Auto-Created)

```
STPL_PWA_Database/
├── Users/
│   └── Users (Google Sheet)
│       - ID, Full Name, Email, Password, Role, Department, Status, Created At
│
├── Hostel/
│   ├── Hostel_Records (Google Sheet)
│   ├── CNIC_Pictures/ (Folder)
│   └── EmpCard_Pictures/ (Folder)
│
├── Inventory/
│   ├── Inventory_Records (Google Sheet)
│   └── Installation_Videos/ (Folder)
│
└── Complaints/
    ├── Complaints (Google Sheet)
    └── Attachments/ (Folder)
```

---

## API Actions Supported

### User Management
- `signup` - Create new user (status: Pending)
- `login` - Authenticate user
- `getPendingUsers` - Get all pending users
- `approveUser` - Approve a user
- `rejectUser` - Reject a user
- `getAllUsers` - Get all users

### Hostel Module
- `saveHostelRecord` - Save hostel record with pictures
- `getHostelRecords` - Get all hostel records
- `getHostelRecordByEmpId` - Get specific record
- `updateHostelRecord` - Update record (leave date)

### Inventory Module
- `saveInventoryRecord` - Save inventory with video
- `getInventoryRecords` - Get all inventory records
- `getInventoryRecordByRefNo` - Get specific record

### Complaints Module
- `saveComplaint` - Save new complaint
- `getComplaints` - Get all complaints
- `getComplaintsByUser` - Get user's complaints
- `updateComplaintStatus` - Update complaint status

---

## Important Notes

1. **Web App URL** - Yeh sirf aapko milega deployment ke baad. Isse secure rakhain.

2. **Password Security** - Abhi passwords plain text mein hain. Production mein SHA-256 hashing add karein.

3. **Daily Quotas** - Google Apps Script limits:
   - URL Fetch: 20,000/day
   - Drive API: 10,000/day

4. **CORS Enabled** - Web App already CORS enabled hai, koi extra setting nahi chahiye.

---

## Testing Checklist

- [ ] Google Apps Script project create kiya
- [ ] Code paste kiya
- [ ] Web App deploy kiya
- [ ] URL copy kiya
- [ ] login.html mein URL update kiya
- [ ] signup-approvals.html mein URL update kiya
- [ ] Test signup kiya
- [ ] Google Drive mein folder check kiya
- [ ] Test login kiya
- [ ] Test user approval kiya

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "Network error" | Web App URL sahi check karein |
| "Authorization required" | Deploy again with "Anyone" access |
| Data save nahi ho raha | Browser console check karein (F12) |
| Folder create nahi ho raha | Google Drive permissions check karein |

---

## Next Steps (Optional)

1. **Password Hashing** - Security ke liye passwords hash karein
2. **Email Notifications** - Approval/rejection pe email bhejein
3. **More Modules** - HSE, Maintenance waghera add karein
4. **Reports** - Dashboard pe analytics add karein

---

## Support

Agar koi issue aaye toh:
1. Browser console check karein (F12 > Console)
2. Google Apps Script logs check karein (View > Executions)
3. Network tab mein API requests check karein

---

**Created for:** STPL PWA  
**Database:** Google Drive + Google Sheets  
**Backend:** Google Apps Script  
**Version:** 1.0
