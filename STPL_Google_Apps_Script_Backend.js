/*
 * STPL PWA - Google Apps Script Backend
 * Connects PWA to Google Drive Database
 * 
 * Setup Instructions:
 * 1. Go to https://script.google.com
 * 2. Create new project
 * 3. Paste this entire code
 * 4. Deploy as Web App
 * 5. Copy the Web App URL and use in frontend
 */

// ============================================
// CONFIGURATION
// ============================================
const CONFIG = {
  // Main folder name in Google Drive
  MAIN_FOLDER_NAME: 'STPL_PWA_Database',
  
  // Sheet names for each module
  SHEETS: {
    USERS: 'Users',
    HOSTEL: 'Hostel_Records',
    INVENTORY: 'Inventory_Records',
    COMPLAINTS: 'Complaints'
  },
  
  // Subfolder names
  FOLDERS: {
    USERS: 'Users',
    HOSTEL: 'Hostel',
    HOSTEL_CNIC: 'Hostel/CNIC_Pictures',
    HOSTEL_EMPCARD: 'Hostel/EmpCard_Pictures',
    INVENTORY: 'Inventory',
    INVENTORY_VIDEOS: 'Inventory/Installation_Videos',
    COMPLAINTS: 'Complaints',
    COMPLAINTS_ATTACHMENTS: 'Complaints/Attachments'
  }
};

// ============================================
// MAIN ENTRY POINT - DO POST
// ============================================
function doPost(e) {
  try {
    // Parse the request data
    const data = JSON.parse(e.postData.contents);
    const action = data.action;
    
    // Route to appropriate handler
    switch(action) {
      // User Management
      case 'signup':
        return handleSignup(data);
      case 'login':
        return handleLogin(data);
      case 'getPendingUsers':
        return handleGetPendingUsers(data);
      case 'approveUser':
        return handleApproveUser(data);
      case 'rejectUser':
        return handleRejectUser(data);
      case 'getAllUsers':
        return handleGetAllUsers(data);
        
      // Hostel Module
      case 'saveHostelRecord':
        return handleSaveHostelRecord(data);
      case 'getHostelRecords':
        return handleGetHostelRecords(data);
      case 'getHostelRecordByEmpId':
        return handleGetHostelRecordByEmpId(data);
      case 'updateHostelRecord':
        return handleUpdateHostelRecord(data);
        
      // Inventory Module
      case 'saveInventoryRecord':
        return handleSaveInventoryRecord(data);
      case 'getInventoryRecords':
        return handleGetInventoryRecords(data);
      case 'getInventoryRecordByRefNo':
        return handleGetInventoryRecordByRefNo(data);
        
      // Complaints Module
      case 'saveComplaint':
        return handleSaveComplaint(data);
      case 'getComplaints':
        return handleGetComplaints(data);
      case 'getComplaintsByUser':
        return handleGetComplaintsByUser(data);
      case 'updateComplaintStatus':
        return handleUpdateComplaintStatus(data);
        
      default:
        return jsonResponse({ success: false, message: 'Unknown action: ' + action });
    }
  } catch(error) {
    return jsonResponse({ 
      success: false, 
      message: 'Error: ' + error.toString(),
      stack: error.stack 
    });
  }
}

// Handle GET requests (for simple queries)
function doGet(e) {
  const action = e.parameter.action;
  
  switch(action) {
    case 'test':
      return jsonResponse({ success: true, message: 'API is working!' });
    default:
      return jsonResponse({ success: false, message: 'Use POST requests' });
  }
}

// ============================================
// HELPER FUNCTIONS
// ============================================

// Create JSON response with CORS headers
function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON)
    .setHeaders({
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
}

// Get or create main folder
function getMainFolder() {
  const folders = DriveApp.getFoldersByName(CONFIG.MAIN_FOLDER_NAME);
  if (folders.hasNext()) {
    return folders.next();
  }
  return DriveApp.createFolder(CONFIG.MAIN_FOLDER_NAME);
}

// Get or create subfolder
function getOrCreateSubFolder(parentFolder, folderPath) {
  const parts = folderPath.split('/');
  let currentFolder = parentFolder;
  
  for (const part of parts) {
    const folders = currentFolder.getFoldersByName(part);
    if (folders.hasNext()) {
      currentFolder = folders.next();
    } else {
      currentFolder = currentFolder.createFolder(part);
    }
  }
  
  return currentFolder;
}

// Get or create spreadsheet
function getOrCreateSpreadsheet(folder, sheetName) {
  const files = folder.getFilesByName(sheetName);
  if (files.hasNext()) {
    const file = files.next();
    return SpreadsheetApp.openById(file.getId());
  }
  
  // Create new spreadsheet
  const ss = SpreadsheetApp.create(sheetName);
  const file = DriveApp.getFileById(ss.getId());
  folder.addFile(file);
  DriveApp.getRootFolder().removeFile(file);
  
  return ss;
}

// Save base64 file to Drive
function saveBase64File(folder, fileName, base64Data, mimeType) {
  try {
    // Remove data URL prefix if present
    const base64Content = base64Data.replace(/^data:[^;]+;base64,/, '');
    const decoded = Utilities.base64Decode(base64Content);
    const blob = Utilities.newBlob(decoded, mimeType, fileName);
    const file = folder.createFile(blob);
    return {
      success: true,
      fileId: file.getId(),
      fileUrl: file.getUrl()
    };
  } catch(error) {
    return {
      success: false,
      error: error.toString()
    };
  }
}

// Format date
function formatDate(date) {
  if (!date) return '';
  const d = new Date(date);
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm:ss');
}

// ============================================
// USER MANAGEMENT FUNCTIONS
// ============================================

function handleSignup(data) {
  const mainFolder = getMainFolder();
  const usersFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.USERS);
  const ss = getOrCreateSpreadsheet(usersFolder, CONFIG.SHEETS.USERS);
  const sheet = ss.getActiveSheet();
  
  // Create headers if first row
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      'ID', 'Full Name', 'Email', 'Password', 'Role', 
      'Department', 'Status', 'Created At', 'Approved At', 'Approved By'
    ]);
  }
  
  // Check if email already exists
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][2] === data.email) {
      return jsonResponse({ 
        success: false, 
        message: 'Email already registered' 
      });
    }
  }
  
  // Generate unique ID
  const userId = 'USER_' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss') + '_' + Math.floor(Math.random() * 1000);
  
  // Add user row
  sheet.appendRow([
    userId,
    data.fullName,
    data.email,
    data.password, // In production, hash this!
    data.role || 'User',
    data.department || '',
    'Pending', // Status: Pending, Approved, Rejected
    formatDate(new Date()),
    '',
    ''
  ]);
  
  return jsonResponse({ 
    success: true, 
    message: 'Signup request submitted. Waiting for admin approval.',
    userId: userId
  });
}

function handleLogin(data) {
  const mainFolder = getMainFolder();
  const usersFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.USERS);
  const ss = getOrCreateSpreadsheet(usersFolder, CONFIG.SHEETS.USERS);
  const sheet = ss.getActiveSheet();
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][2] === data.email && values[i][3] === data.password) {
      const status = values[i][6];
      
      if (status === 'Pending') {
        return jsonResponse({ 
          success: false, 
          message: 'Your account is pending approval' 
        });
      }
      
      if (status === 'Rejected') {
        return jsonResponse({ 
          success: false, 
          message: 'Your account has been rejected' 
        });
      }
      
      return jsonResponse({ 
        success: true, 
        message: 'Login successful',
        user: {
          id: values[i][0],
          fullName: values[i][1],
          email: values[i][2],
          role: values[i][4],
          department: values[i][5],
          status: values[i][6]
        }
      });
    }
  }
  
  return jsonResponse({ 
    success: false, 
    message: 'Invalid email or password' 
  });
}

function handleGetPendingUsers(data) {
  const mainFolder = getMainFolder();
  const usersFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.USERS);
  const ss = getOrCreateSpreadsheet(usersFolder, CONFIG.SHEETS.USERS);
  const sheet = ss.getActiveSheet();
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  const pendingUsers = [];
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][6] === 'Pending') {
      pendingUsers.push({
        id: values[i][0],
        fullName: values[i][1],
        email: values[i][2],
        role: values[i][4],
        department: values[i][5],
        createdAt: values[i][7]
      });
    }
  }
  
  return jsonResponse({ 
    success: true, 
    users: pendingUsers 
  });
}

function handleApproveUser(data) {
  const mainFolder = getMainFolder();
  const usersFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.USERS);
  const ss = getOrCreateSpreadsheet(usersFolder, CONFIG.SHEETS.USERS);
  const sheet = ss.getActiveSheet();
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === data.userId) {
      sheet.getRange(i + 1, 7).setValue('Approved'); // Status column
      sheet.getRange(i + 1, 9).setValue(formatDate(new Date())); // Approved At
      sheet.getRange(i + 1, 10).setValue(data.approvedBy); // Approved By
      
      return jsonResponse({ 
        success: true, 
        message: 'User approved successfully' 
      });
    }
  }
  
  return jsonResponse({ 
    success: false, 
    message: 'User not found' 
  });
}

function handleRejectUser(data) {
  const mainFolder = getMainFolder();
  const usersFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.USERS);
  const ss = getOrCreateSpreadsheet(usersFolder, CONFIG.SHEETS.USERS);
  const sheet = ss.getActiveSheet();
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === data.userId) {
      sheet.getRange(i + 1, 7).setValue('Rejected');
      
      return jsonResponse({ 
        success: true, 
        message: 'User rejected successfully' 
      });
    }
  }
  
  return jsonResponse({ 
    success: false, 
    message: 'User not found' 
  });
}

function handleGetAllUsers(data) {
  const mainFolder = getMainFolder();
  const usersFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.USERS);
  const ss = getOrCreateSpreadsheet(usersFolder, CONFIG.SHEETS.USERS);
  const sheet = ss.getActiveSheet();
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  const users = [];
  
  for (let i = 1; i < values.length; i++) {
    users.push({
      id: values[i][0],
      fullName: values[i][1],
      email: values[i][2],
      role: values[i][4],
      department: values[i][5],
      status: values[i][6],
      createdAt: values[i][7]
    });
  }
  
  return jsonResponse({ 
    success: true, 
    users: users 
  });
}

// ============================================
// HOSTEL MODULE FUNCTIONS
// ============================================

function handleSaveHostelRecord(data) {
  try {
    const mainFolder = getMainFolder();
    const hostelFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.HOSTEL);
    const ss = getOrCreateSpreadsheet(hostelFolder, CONFIG.SHEETS.HOSTEL);
    const sheet = ss.getActiveSheet();
    
    // Create headers if first row
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Record ID', 'Hostel Name', 'Emp ID', 'Emp Name', 'Department',
        'Emergency Contact', 'Relation', 'Mobile', 'Address', 'Join Date',
        'Leave Date', 'CNIC Picture URL', 'Emp Card Picture URL', 
        'Submitted By', 'Submitted At'
      ]);
    }
    
    // Generate record ID
    const recordId = 'HOSTEL_' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
    
    // Save pictures if provided
    let cnicUrl = '';
    let empCardUrl = '';
    
    if (data.cnicPic) {
      const cnicFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.HOSTEL_CNIC);
      const cnicFileName = data.empId + '_CNIC_' + recordId + '.png';
      const cnicResult = saveBase64File(cnicFolder, cnicFileName, data.cnicPic, 'image/png');
      if (cnicResult.success) {
        cnicUrl = cnicResult.fileUrl;
      }
    }
    
    if (data.empCardPic) {
      const empCardFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.HOSTEL_EMPCARD);
      const empCardFileName = data.empId + '_EMPCARD_' + recordId + '.png';
      const empCardResult = saveBase64File(empCardFolder, empCardFileName, data.empCardPic, 'image/png');
      if (empCardResult.success) {
        empCardUrl = empCardResult.fileUrl;
      }
    }
    
    // Add record
    sheet.appendRow([
      recordId,
      data.hostelName,
      data.empId,
      data.empName,
      data.department,
      data.emergencyName,
      data.emergencyRelation,
      data.mobile,
      data.address,
      data.joinDate,
      data.leaveDate || '',
      cnicUrl,
      empCardUrl,
      data.submittedBy,
      formatDate(new Date())
    ]);
    
    return jsonResponse({ 
      success: true, 
      message: 'Hostel record saved successfully',
      recordId: recordId
    });
    
  } catch(error) {
    return jsonResponse({ 
      success: false, 
      message: 'Error saving hostel record: ' + error.toString() 
    });
  }
}

function handleGetHostelRecords(data) {
  const mainFolder = getMainFolder();
  const hostelFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.HOSTEL);
  const ss = getOrCreateSpreadsheet(hostelFolder, CONFIG.SHEETS.HOSTEL);
  const sheet = ss.getActiveSheet();
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  const records = [];
  
  for (let i = 1; i < values.length; i++) {
    records.push({
      recordId: values[i][0],
      hostelName: values[i][1],
      empId: values[i][2],
      empName: values[i][3],
      department: values[i][4],
      emergencyName: values[i][5],
      emergencyRelation: values[i][6],
      mobile: values[i][7],
      address: values[i][8],
      joinDate: values[i][9],
      leaveDate: values[i][10],
      cnicPicUrl: values[i][11],
      empCardPicUrl: values[i][12],
      submittedBy: values[i][13],
      submittedAt: values[i][14]
    });
  }
  
  return jsonResponse({ 
    success: true, 
    records: records 
  });
}

function handleGetHostelRecordByEmpId(data) {
  const mainFolder = getMainFolder();
  const hostelFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.HOSTEL);
  const ss = getOrCreateSpreadsheet(hostelFolder, CONFIG.SHEETS.HOSTEL);
  const sheet = ss.getActiveSheet();
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][2] === data.empId && !values[i][10]) { // Match empId and no leave date
      return jsonResponse({ 
        success: true, 
        record: {
          recordId: values[i][0],
          hostelName: values[i][1],
          empId: values[i][2],
          empName: values[i][3],
          department: values[i][4],
          emergencyName: values[i][5],
          emergencyRelation: values[i][6],
          mobile: values[i][7],
          address: values[i][8],
          joinDate: values[i][9],
          leaveDate: values[i][10],
          cnicPicUrl: values[i][11],
          empCardPicUrl: values[i][12],
          submittedBy: values[i][13],
          submittedAt: values[i][14]
        }
      });
    }
  }
  
  return jsonResponse({ 
    success: false, 
    message: 'No active record found' 
  });
}

function handleUpdateHostelRecord(data) {
  const mainFolder = getMainFolder();
  const hostelFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.HOSTEL);
  const ss = getOrCreateSpreadsheet(hostelFolder, CONFIG.SHEETS.HOSTEL);
  const sheet = ss.getActiveSheet();
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === data.recordId) {
      // Update leave date
      sheet.getRange(i + 1, 11).setValue(data.leaveDate);
      
      return jsonResponse({ 
        success: true, 
        message: 'Record updated successfully' 
      });
    }
  }
  
  return jsonResponse({ 
    success: false, 
    message: 'Record not found' 
  });
}

// ============================================
// INVENTORY MODULE FUNCTIONS
// ============================================

function handleSaveInventoryRecord(data) {
  try {
    const mainFolder = getMainFolder();
    const inventoryFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.INVENTORY);
    const ss = getOrCreateSpreadsheet(inventoryFolder, CONFIG.SHEETS.INVENTORY);
    const sheet = ss.getActiveSheet();
    
    // Create headers if first row
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Record ID', 'Reference No', 'Item Name', 'Quantity', 'Location',
        'Install Date', 'Expiry Date', 'Video URL', 'Submitted By', 'Submitted At'
      ]);
    }
    
    // Generate record ID
    const recordId = 'INV_' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
    
    // Save video if provided
    let videoUrl = '';
    
    if (data.video) {
      const videoFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.INVENTORY_VIDEOS);
      const videoFileName = data.refNo + '_VIDEO_' + recordId + '.webm';
      const videoResult = saveBase64File(videoFolder, videoFileName, data.video, 'video/webm');
      if (videoResult.success) {
        videoUrl = videoResult.fileUrl;
      }
    }
    
    // Add record
    sheet.appendRow([
      recordId,
      data.refNo,
      data.itemName,
      data.quantity,
      data.location,
      data.installDate,
      data.expiryDate || '',
      videoUrl,
      data.submittedBy,
      formatDate(new Date())
    ]);
    
    return jsonResponse({ 
      success: true, 
      message: 'Inventory record saved successfully',
      recordId: recordId
    });
    
  } catch(error) {
    return jsonResponse({ 
      success: false, 
      message: 'Error saving inventory record: ' + error.toString() 
    });
  }
}

function handleGetInventoryRecords(data) {
  const mainFolder = getMainFolder();
  const inventoryFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.INVENTORY);
  const ss = getOrCreateSpreadsheet(inventoryFolder, CONFIG.SHEETS.INVENTORY);
  const sheet = ss.getActiveSheet();
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  const records = [];
  
  for (let i = 1; i < values.length; i++) {
    records.push({
      recordId: values[i][0],
      refNo: values[i][1],
      itemName: values[i][2],
      quantity: values[i][3],
      location: values[i][4],
      installDate: values[i][5],
      expiryDate: values[i][6],
      videoUrl: values[i][7],
      submittedBy: values[i][8],
      submittedAt: values[i][9]
    });
  }
  
  return jsonResponse({ 
    success: true, 
    records: records 
  });
}

function handleGetInventoryRecordByRefNo(data) {
  const mainFolder = getMainFolder();
  const inventoryFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.INVENTORY);
  const ss = getOrCreateSpreadsheet(inventoryFolder, CONFIG.SHEETS.INVENTORY);
  const sheet = ss.getActiveSheet();
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][1] === data.refNo) {
      return jsonResponse({ 
        success: true, 
        record: {
          recordId: values[i][0],
          refNo: values[i][1],
          itemName: values[i][2],
          quantity: values[i][3],
          location: values[i][4],
          installDate: values[i][5],
          expiryDate: values[i][6],
          videoUrl: values[i][7],
          submittedBy: values[i][8],
          submittedAt: values[i][9]
        }
      });
    }
  }
  
  return jsonResponse({ 
    success: false, 
    message: 'Record not found' 
  });
}

// ============================================
// COMPLAINTS MODULE FUNCTIONS
// ============================================

function handleSaveComplaint(data) {
  try {
    const mainFolder = getMainFolder();
    const complaintsFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.COMPLAINTS);
    const ss = getOrCreateSpreadsheet(complaintsFolder, CONFIG.SHEETS.COMPLAINTS);
    const sheet = ss.getActiveSheet();
    
    // Create headers if first row
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        'Complaint ID', 'Title', 'Description', 'Category', 'Priority',
        'Status', 'Submitted By', 'Submitted At', 'Attachment URL', 'Resolution'
      ]);
    }
    
    // Generate complaint ID
    const complaintId = 'COMP_' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyyMMdd_HHmmss');
    
    // Save attachment if provided
    let attachmentUrl = '';
    
    if (data.attachment) {
      const attachmentFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.COMPLAINTS_ATTACHMENTS);
      const mimeType = data.attachmentType || 'image/jpeg';
      const ext = mimeType.includes('video') ? 'mp4' : 'jpg';
      const fileName = complaintId + '_ATTACHMENT.' + ext;
      const attachmentResult = saveBase64File(attachmentFolder, fileName, data.attachment, mimeType);
      if (attachmentResult.success) {
        attachmentUrl = attachmentResult.fileUrl;
      }
    }
    
    // Add complaint
    sheet.appendRow([
      complaintId,
      data.title,
      data.description,
      data.category,
      data.priority || 'Medium',
      'Pending', // Status: Pending, In Progress, Resolved, Closed
      data.submittedBy,
      formatDate(new Date()),
      attachmentUrl,
      ''
    ]);
    
    return jsonResponse({ 
      success: true, 
      message: 'Complaint submitted successfully',
      complaintId: complaintId
    });
    
  } catch(error) {
    return jsonResponse({ 
      success: false, 
      message: 'Error saving complaint: ' + error.toString() 
    });
  }
}

function handleGetComplaints(data) {
  const mainFolder = getMainFolder();
  const complaintsFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.COMPLAINTS);
  const ss = getOrCreateSpreadsheet(complaintsFolder, CONFIG.SHEETS.COMPLAINTS);
  const sheet = ss.getActiveSheet();
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  const complaints = [];
  
  for (let i = 1; i < values.length; i++) {
    complaints.push({
      complaintId: values[i][0],
      title: values[i][1],
      description: values[i][2],
      category: values[i][3],
      priority: values[i][4],
      status: values[i][5],
      submittedBy: values[i][6],
      submittedAt: values[i][7],
      attachmentUrl: values[i][8],
      resolution: values[i][9]
    });
  }
  
  return jsonResponse({ 
    success: true, 
    complaints: complaints 
  });
}

function handleGetComplaintsByUser(data) {
  const mainFolder = getMainFolder();
  const complaintsFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.COMPLAINTS);
  const ss = getOrCreateSpreadsheet(complaintsFolder, CONFIG.SHEETS.COMPLAINTS);
  const sheet = ss.getActiveSheet();
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  const complaints = [];
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][6] === data.userEmail) {
      complaints.push({
        complaintId: values[i][0],
        title: values[i][1],
        description: values[i][2],
        category: values[i][3],
        priority: values[i][4],
        status: values[i][5],
        submittedBy: values[i][6],
        submittedAt: values[i][7],
        attachmentUrl: values[i][8],
        resolution: values[i][9]
      });
    }
  }
  
  return jsonResponse({ 
    success: true, 
    complaints: complaints 
  });
}

function handleUpdateComplaintStatus(data) {
  const mainFolder = getMainFolder();
  const complaintsFolder = getOrCreateSubFolder(mainFolder, CONFIG.FOLDERS.COMPLAINTS);
  const ss = getOrCreateSpreadsheet(complaintsFolder, CONFIG.SHEETS.COMPLAINTS);
  const sheet = ss.getActiveSheet();
  
  const dataRange = sheet.getDataRange();
  const values = dataRange.getValues();
  
  for (let i = 1; i < values.length; i++) {
    if (values[i][0] === data.complaintId) {
      sheet.getRange(i + 1, 6).setValue(data.status); // Status column
      if (data.resolution) {
        sheet.getRange(i + 1, 10).setValue(data.resolution); // Resolution column
      }
      
      return jsonResponse({ 
        success: true, 
        message: 'Complaint status updated' 
      });
    }
  }
  
  return jsonResponse({ 
    success: false, 
    message: 'Complaint not found' 
  });
}
