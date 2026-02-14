# STPL PWA - Google Drive Database Setup Guide

## Overview
Is guide mein aap seekhenge ke kaise apni PWA ko Google Drive ke saath connect karna hai using Google Apps Script. Har module ka data alag Google Sheet mein save hoga aur pictures/videos alag folders mein organize hongi.

---

## Step 1: Google Apps Script Project Create Karna

### 1.1 New Project Create Karein
1. Browser mein jayein: **https://script.google.com**
2. Sign in karein apne **projectsprojects16@gmail.com** account se
3. Click **"New Project"**
4. Project ka naam dein: **"STPL_PWA_Backend"**

### 1.2 Code Paste Karein
1. Left side se `Code.gs` file ko select karein
2. Saara default code delete kar dein
3. **STPL_Google_Apps_Script_Backend.js** file ka saara code copy karke paste karein
4. Press **Ctrl+S** (Save)

---

## Step 2: Required Services Enable Karna

### 2.1 Google Drive API Enable Karein
1. Left side mein **"+"** (Add Service) button par click karein
2. Search karein: **"Google Drive API"**
3. Select karein aur add kar dein

### 2.2 Services Check Karein
Aapke project mein yeh services hone chahiye:
- ✅ Drive API
- ✅ Sheets API
- ✅ Utilities Service (built-in)

---

## Step 3: Web App Deploy Karna

### 3.1 Deployment Steps
1. Top right corner mein **"Deploy"** button par click karein
2. Select **"New deployment"**
3. Click **"Select type"** (gear icon)
4. Choose **"Web app"**

### 3.2 Web App Settings
| Setting | Value |
|---------|-------|
| Description | `STPL PWA Backend API` |
| Execute as | `Me` |
| Who has access | `Anyone` |

### 3.3 Deploy Karein
1. Click **"Deploy"** button
2. Google permissions authorize karein
3. **Web App URL** copy kar lein (yeh bahut zaroori hai!)

**Example Web App URL:**
```
https://script.google.com/macros/s/AKfycbxXXXXXXXXXXXXXXXXXXXXXXXX/exec
```

---

## Step 4: Google Drive Folder Structure

Jab aap pehli baar koi request bhejenge, automatically folders create ho jayenge:

```
STPL_PWA_Database/ (Main Folder - Auto Create)
│
├── Users/
│   └── Users (Google Sheet)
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

## Step 5: Frontend mein API URL Add Karna

### 5.1 API URL Variable
Har HTML file mein yeh variable add karein:

```javascript
// ============================================
// GOOGLE APPS SCRIPT API CONFIGURATION
// ============================================
const API_URL = 'YOUR_WEB_APP_URL_HERE';
// Example: const API_URL = 'https://script.google.com/macros/s/AKfycbx.../exec';
```

### 5.2 Common API Function
Har file mein yeh function add karein:

```javascript
// Generic API call function
async function callAPI(action, data = {}) {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: action,
                ...data
            })
        });
        
        const result = await response.json();
        return result;
    } catch(error) {
        console.error('API Error:', error);
        return { success: false, message: 'Network error' };
    }
}
```

---

## Step 6: Module-wise Integration

### 6.1 User Signup (signup.html)

```javascript
async function handleSignup(event) {
    event.preventDefault();
    
    const fullName = document.getElementById('fullName').value;
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const role = document.getElementById('role').value;
    const department = document.getElementById('department').value;
    
    const result = await callAPI('signup', {
        fullName: fullName,
        email: email,
        password: password,
        role: role,
        department: department
    });
    
    if (result.success) {
        alert('Signup request submitted! Waiting for admin approval.');
        window.location.href = 'login.html';
    } else {
        alert('Error: ' + result.message);
    }
}
```

### 6.2 User Login (login.html)

```javascript
async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    
    const result = await callAPI('login', {
        email: email,
        password: password
    });
    
    if (result.success) {
        // Save user to sessionStorage
        sessionStorage.setItem('currentUser', JSON.stringify(result.user));
        window.location.href = 'dashboard.html';
    } else {
        alert('Error: ' + result.message);
    }
}
```

### 6.3 Signup Approvals (signup-approvals.html)

```javascript
// Load pending users
async function loadPendingUsers() {
    const result = await callAPI('getPendingUsers', {});
    
    if (result.success) {
        displayPendingUsers(result.users);
    }
}

// Approve user
async function approveUser(userId) {
    const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
    
    const result = await callAPI('approveUser', {
        userId: userId,
        approvedBy: currentUser.email
    });
    
    if (result.success) {
        alert('User approved!');
        loadPendingUsers();
    }
}

// Reject user
async function rejectUser(userId) {
    const result = await callAPI('rejectUser', {
        userId: userId
    });
    
    if (result.success) {
        alert('User rejected!');
        loadPendingUsers();
    }
}
```

### 6.4 Hostel Module (hostel.html)

```javascript
async function submitHostelForm(event) {
    event.preventDefault();
    
    const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
    
    // Get form values
    const hostelName = document.getElementById('hostelName').value;
    const empId = document.getElementById('empId').value;
    const empName = document.getElementById('empName').value;
    const department = document.getElementById('department').value;
    const emergencyName = document.getElementById('emergencyName').value;
    const emergencyRelation = document.getElementById('emergencyRelation').value;
    const mobile = document.getElementById('mobile').value;
    const address = document.getElementById('address').value;
    const joinDate = document.getElementById('joinDate').value;
    const leaveDate = document.getElementById('leaveDate').value;
    
    // Get pictures (base64)
    const cnicPic = document.getElementById('cnicPreview').src;
    const empCardPic = document.getElementById('empCardPreview').src;
    
    const result = await callAPI('saveHostelRecord', {
        hostelName: hostelName,
        empId: empId,
        empName: empName,
        department: department,
        emergencyName: emergencyName,
        emergencyRelation: emergencyRelation,
        mobile: mobile,
        address: address,
        joinDate: joinDate,
        leaveDate: leaveDate,
        cnicPic: cnicPic.includes('data:image') ? cnicPic : '',
        empCardPic: empCardPic.includes('data:image') ? empCardPic : '',
        submittedBy: currentUser.email
    });
    
    if (result.success) {
        alert('Record saved successfully!');
        resetForm();
    } else {
        alert('Error: ' + result.message);
    }
}
```

### 6.5 Inventory Module (inventory.html)

```javascript
async function submitInventory() {
    const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
    
    const refNo = document.getElementById('refNo').value;
    const itemName = document.getElementById('itemName').value;
    const quantity = document.getElementById('quantity').value;
    const location = document.getElementById('location').value;
    const installDate = document.getElementById('installDate').value;
    const expiryDate = document.getElementById('expiryDate').value;
    
    // Get video if recorded
    let videoBase64 = '';
    if (recordedBlob) {
        videoBase64 = await new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = e => resolve(e.target.result);
            reader.readAsDataURL(recordedBlob);
        });
    }
    
    const result = await callAPI('saveInventoryRecord', {
        refNo: refNo,
        itemName: itemName,
        quantity: quantity,
        location: location,
        installDate: installDate,
        expiryDate: expiryDate,
        video: videoBase64,
        submittedBy: currentUser.email
    });
    
    if (result.success) {
        alert('Inventory saved successfully!');
        resetForm();
    } else {
        alert('Error: ' + result.message);
    }
}
```

### 6.6 Complaints Module (new-complaint.html)

```javascript
async function submitComplaint(event) {
    event.preventDefault();
    
    const currentUser = JSON.parse(sessionStorage.getItem('currentUser'));
    
    const title = document.getElementById('title').value;
    const description = document.getElementById('description').value;
    const category = document.getElementById('category').value;
    const priority = document.getElementById('priority').value;
    
    // Get attachment if any
    let attachmentBase64 = '';
    let attachmentType = '';
    
    if (attachedFile) {
        attachmentBase64 = await new Promise(resolve => {
            const reader = new FileReader();
            reader.onload = e => resolve(e.target.result);
            reader.readAsDataURL(attachedFile);
        });
        attachmentType = attachedFile.type;
    }
    
    const result = await callAPI('saveComplaint', {
        title: title,
        description: description,
        category: category,
        priority: priority,
        attachment: attachmentBase64,
        attachmentType: attachmentType,
        submittedBy: currentUser.email
    });
    
    if (result.success) {
        alert('Complaint submitted successfully!');
        window.location.href = 'Submitted-complaints.html';
    } else {
        alert('Error: ' + result.message);
    }
}
```

---

## Step 7: Export Functionality Update

### 7.1 Hostel Export (hostel_export.html)

```javascript
// Get records from Google Sheets
async function exportPDF() {
    const empId = document.getElementById('pdfEmpId').value.trim();
    
    if (!empId) {
        alert('Please enter Employee ID');
        return;
    }
    
    // Get all records
    const result = await callAPI('getHostelRecords', {});
    
    if (!result.success) {
        alert('Error fetching records');
        return;
    }
    
    const record = result.records.find(r => r.empId === empId);
    
    if (!record) {
        alert('No record found');
        return;
    }
    
    // Generate PDF with pictures
    generatePDF(record);
}

async function exportCSV() {
    const fromDate = document.getElementById('fromDate').value;
    const toDate = document.getElementById('toDate').value;
    
    if (!fromDate || !toDate) {
        alert('Please select date range');
        return;
    }
    
    const result = await callAPI('getHostelRecords', {});
    
    if (!result.success) {
        alert('Error fetching records');
        return;
    }
    
    // Filter by date
    const filtered = result.records.filter(r => {
        const recordDate = new Date(r.joinDate);
        return recordDate >= new Date(fromDate) && recordDate <= new Date(toDate);
    });
    
    // Generate CSV
    generateCSV(filtered);
}
```

---

## Step 8: Testing

### 8.1 Test API Connection
1. Browser mein jayein: `https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec?action=test`
2. Agar response aata hai `{"success":true,"message":"API is working!"}` toh API sahi kaam kar rahi hai

### 8.2 Test Signup
1. signup.html open karein
2. Naya account create karein
3. Google Drive mein check karein:
   - `STPL_PWA_Database` folder create hua?
   - `Users` sheet mein data aaya?

### 8.3 Test Hostel Module
1. hostel.html open karein
2. Form fill karein with pictures
3. Check karein:
   - `Hostel_Records` sheet mein data aaya?
   - `CNIC_Pictures` folder mein picture save hui?

---

## Step 9: Security Tips

### 9.1 Important Security Notes

1. **Password Hashing**: Production mein passwords ko hash karein using SHA-256
2. **API Rate Limiting**: Google Apps Script mein daily quotas hain:
   - URL Fetch calls: 20,000 per day
   - Drive API calls: 10,000 per day
3. **CORS**: Web App already CORS enabled hai

### 9.2 Password Hashing Function (Optional)

```javascript
// Add this to Google Apps Script
function hashPassword(password) {
    const digest = Utilities.computeDigest(
        Utilities.DigestAlgorithm.SHA_256,
        password,
        Utilities.Charset.UTF_8
    );
    return digest.map(byte => (byte < 0 ? byte + 256 : byte).toString(16).padStart(2, '0')).join('');
}
```

---

## Step 10: Troubleshooting

### Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| `Authorization required` | Deploy again with "Anyone" access |
| `CORS error` | Web App URL sahi check karein |
| `Data not saving` | Browser console check karein for errors |
| `Pictures not uploading` | Base64 format check karein |
| `Quota exceeded` | Next day try karein |

### Debug Mode

Google Apps Script mein debugging ke liye:

```javascript
// Add this to any function
console.log('Debug:', JSON.stringify(data));
Logger.log('Debug:', data);
```

View logs: **View > Executions** in Google Apps Script

---

## Complete File Structure (Final)

```
/mnt/okcomputer/output/
├── hostel.html                    # Updated with API calls
├── hostel_export.html             # Updated with API calls
├── inventory.html                 # Updated with API calls
├── inventory_export.html          # Updated with API calls
├── login.html                     # Updated with API calls
├── signup.html                    # Updated with API calls
├── signup-approvals.html          # Updated with API calls
├── new-complaint.html             # Updated with API calls
├── Submitted-complaints.html      # Updated with API calls
├── dashboard.html                 # Same (no changes needed)
├── Administration.html            # Same (no changes needed)
├── index.html                     # Same (no changes needed)
├── logo.png                       # Same
├── manifest.json                  # Same
├── service-worker.js              # Same
├── STPL_Google_Apps_Script_Backend.js      # Backend code
└── STPL_Google_Drive_Database_Setup_Guide.md  # This guide
```

---

## Next Steps

1. ✅ Google Apps Script setup karein
2. ✅ Web App URL copy karein
3. ✅ Frontend files mein API_URL update karein
4. ✅ Testing karein
5. ✅ GitHub pe upload karein
6. ✅ Live test karein

---

## Support

Agar koi issue aaye toh:
1. Browser console check karein (F12 > Console)
2. Google Apps Script logs check karein
3. Network tab mein API requests check karein

---

**Created for:** STPL PWA  
**Database:** Google Drive + Google Sheets  
**Backend:** Google Apps Script  
**Guide Version:** 1.0
