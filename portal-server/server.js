import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { sendCollegeOnboardedEmail, sendStudentOnboardedEmail, sendCertificateEmail, sendSuperAdminOtpEmail, sendPasswordResetOtpEmail } from './mailer.js';
import {
  getFirestoreStatus,
  loadOrSeedFirestore,
  queueFirestoreSync,
} from './firebase.js';
import {
  isR2Configured,
  createR2UploadUrl,
  resolveVideosPlaybackUrls,
  deleteR2Object,
} from './r2.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_FILE = path.join(__dirname, 'data.json');

const app = express();
const PORT = process.env.PORTAL_PORT || process.env.PORT || 5000;

app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ extended: true, limit: '15mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

let memoryCache = null;

function readJsonFile() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading data.json:', err);
    return null;
  }
}

// Helper to read and write database (Firestore-backed with local JSON cache)
function readData() {
  if (memoryCache) return memoryCache;
  memoryCache = readJsonFile();
  return memoryCache;
}

function writeData(data) {
  try {
    memoryCache = data;
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
    queueFirestoreSync(data);
    return true;
  } catch (err) {
    console.error('Error writing data:', err);
    return false;
  }
}

function isEmailTaken(list = [], email = '', isSameRecord = () => false) {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) return false;
  return list.some((item) => !isSameRecord(item) && String(item?.email || '').trim().toLowerCase() === normalized);
}

// Discount percentage calculation strictly based on fees: Math.round(((original - final) / original) * 100)
// Ensures 73.5% rounds accurately to 74%
function calculateDiscountPercentage(originalPrice, price) {
  const orig = Number(originalPrice);
  const final = Number(price);
  if (!orig || orig <= 0 || !final || final >= orig) return 0;
  const rawPct = ((orig - final) / orig) * 100;
  return Math.round(Number(rawPct.toFixed(6)));
}

// Record revenue from new course enrollments starting from zero
function recordCourseRevenue(db, course) {
  if (!course) return;
  const amount = Number(course.price) || 0;
  if (!db.financials) {
    db.financials = {
      revenueStartDate: new Date().toISOString(),
      totalGrossRevenue: 0,
      platformOverheadPerMonth: 0,
      cloudInfrastructureCost: 0,
      programRevenue: {},
      monthlyRevenueHistory: []
    };
  }
  db.financials.totalGrossRevenue = (db.financials.totalGrossRevenue || 0) + amount;
  db.financials.programRevenue = db.financials.programRevenue || {};
  db.financials.programRevenue[course.title] = (db.financials.programRevenue[course.title] || 0) + amount;

  const monthLabel = new Date().toLocaleString('en-US', { month: 'short', year: 'numeric' });
  db.financials.monthlyRevenueHistory = db.financials.monthlyRevenueHistory || [];
  let monthEntry = db.financials.monthlyRevenueHistory.find(m => m.month === monthLabel);
  if (!monthEntry) {
    monthEntry = { month: monthLabel, revenue: 0, trainerExpenses: 0, profit: 0 };
    db.financials.monthlyRevenueHistory.push(monthEntry);
  }
  monthEntry.revenue = (monthEntry.revenue || 0) + amount;
  monthEntry.profit = Math.max(0, (monthEntry.revenue || 0) - (monthEntry.trainerExpenses || 0));
}

// Global Ping
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'CHS Technologies Central API',
    firestore: getFirestoreStatus(),
  });
});

// Full state for quick inspection
app.get('/api/data', (req, res) => {
  const db = readData();
  res.json(db);
});

function isStudentPortalLocked(db) {
  if (db?.portalSettings && typeof db.portalSettings.studentPortalLocked === 'boolean') {
    return db.portalSettings.studentPortalLocked;
  }
  return true;
}

app.get('/api/portal-status', (req, res) => {
  const db = readData();
  res.json({ success: true, studentPortalLocked: isStudentPortalLocked(db) });
});

app.put('/api/superadmin/portal-status', (req, res) => {
  const db = readData();
  const locked = Boolean(req.body?.studentPortalLocked);
  db.portalSettings = {
    ...(db.portalSettings || {}),
    studentPortalLocked: locked,
    updatedAt: new Date().toISOString()
  };
  writeData(db);
  res.json({ success: true, studentPortalLocked: locked });
});

// Authentication endpoint for all roles
app.post('/api/auth/login', (req, res) => {
  const { email, password, role } = req.body;
  const db = readData();

  if (role === 'superadmin') {
    if (db.superAdmin.email.toLowerCase() === email.toLowerCase() && db.superAdmin.password === password) {
      return res.json({ success: true, user: db.superAdmin, role: 'superadmin' });
    }
    return res.status(401).json({ success: false, message: 'Invalid Super Admin credentials' });
  }

  if (role === 'student') {
    if (isStudentPortalLocked(db)) {
      return res.status(403).json({ success: false, message: 'Student Portal is currently locked by Super Admin.' });
    }
    const student = db.students.find(s => s.email.toLowerCase() === email.toLowerCase() && s.password === password);
    if (student) {
      // Record today's login date if not present
      const today = new Date().toISOString().split('T')[0];
      if (!student.loginDates.includes(today)) {
        student.loginDates.unshift(today);
        student.totalLogins = (student.totalLogins || 0) + 1;
        student.loginStreak = (student.loginStreak || 0) + 1;
        writeData(db);
      }
      return res.json({ success: true, user: student, role: 'student' });
    }
    return res.status(401).json({ success: false, message: 'Invalid Student credentials' });
  }

  if (role === 'trainer') {
    const loginId = (email || '').trim().toLowerCase();
    const trainer = (db.trainers || []).find(
      t => t.email?.toLowerCase() === loginId || t.id?.toLowerCase() === loginId
    );
    if (trainer) {
      const validPassword = trainer.password || 'trainer123';
      if (password === validPassword) {
        return res.json({ success: true, user: trainer, role: 'trainer' });
      }
    }
    return res.status(401).json({ success: false, message: 'Invalid Trainer credentials' });
  }

  return res.status(400).json({ success: false, message: 'Invalid role specified' });
});

// ==========================================
// SUPER ADMIN ENDPOINTS
// ==========================================

// Super Admin Dashboard Metrics
app.get('/api/superadmin/dashboard', (req, res) => {
  const db = readData();
  const totalAdmins = db.admins.length;
  const totalCourses = db.courses.length;
  const totalTrainers = db.trainers.length;

  // Enrollment breakdown by college
  const collegeBreakdown = db.admins.map(admin => {
    const studentsInCollege = db.students.filter(s => s.collegeId === admin.collegeId);
    let totalCourseEnrollments = 0;
    studentsInCollege.forEach(s => {
      totalCourseEnrollments += (s.enrolledCourses ? s.enrolledCourses.length : 0);
    });
    return {
      collegeId: admin.collegeId,
      collegeName: admin.collegeName,
      collegeCode: admin.collegeCode,
      adminName: admin.name,
      studentsCount: studentsInCollege.length,
      totalCourseEnrollments
    };
  });

  const totalStudents = db.students.length;
  const pendingCertifications = db.certifications.filter(c => c.status === 'Escalated to Super Admin').length;
  const approvedCertifications = db.certifications.filter(c => c.status === 'Approved').length;

  res.json({
    metrics: {
      totalAdmins,
      totalStudents,
      totalCourses,
      totalTrainers,
      pendingCertifications,
      approvedCertifications
    },
    collegeBreakdown,
    trainers: db.trainers,
    financials: db.financials,
    superAdmin: db.superAdmin
  });
});

// Admins CRUD
app.get('/api/admins', (req, res) => {
  const db = readData();
  res.json(db.admins);
});

app.post('/api/admins', (req, res) => {
  const db = readData();
  const {
    collegeName, collegeCode, name, email, password, pincode,
    department, phone, address, affiliation
  } = req.body;

  if (!collegeName || !name || !email) {
    return res.status(400).json({ success: false, message: 'Required fields missing' });
  }
  if (isEmailTaken(db.admins, email)) {
    return res.status(400).json({ success: false, message: 'Email ID is already taken. Please use a different email.' });
  }
  if (/[0-9]/.test(collegeName) || /[0-9]/.test(name) || (department && /[0-9]/.test(department))) {
    return res.status(400).json({ success: false, message: 'College name, admin name, and department must not contain numbers' });
  }
  const normalizePhone10 = (val) => {
    let digits = String(val || '').replace(/\D/g, '');
    if (digits.length > 10 && digits.startsWith('91')) digits = digits.slice(2);
    return digits.slice(0, 10);
  };
  const cleanPhone = phone ? normalizePhone10(phone) : '';

  if (pincode && !/^\d{6}$/.test(String(pincode))) {
    return res.status(400).json({ success: false, message: 'Pincode must be exactly 6 digits' });
  }
  if (cleanPhone && !/^\d{10}$/.test(cleanPhone)) {
    return res.status(400).json({ success: false, message: 'Phone number must be exactly 10 digits' });
  }

  const collegeId = `col-${Date.now()}`;
  const newAdmin = {
    collegeId,
    collegeName,
    collegeCode: collegeCode || `COL-${Math.floor(100 + Math.random() * 900)}`,
    name,
    email,
    pincode: pincode || '',
    phone: cleanPhone,
    address: address || '',
    affiliation: affiliation || '',
    studentsCount: 0,
    joinedDate: new Date().toISOString().split('T')[0]
  };

  db.admins.push(newAdmin);
  writeData(db);
  sendCollegeOnboardedEmail(db.superAdmin?.email, newAdmin).catch((err) => {
    console.error('[Mailer] College onboarding email failed:', err.message);
  });
  res.json({ success: true, admin: newAdmin });
});

app.put('/api/admins/:id', (req, res) => {
  const db = readData();
  const index = db.admins.findIndex(a => a.collegeId === req.params.id || a.id === req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'College not found' });

  if (req.body.email && isEmailTaken(db.admins, req.body.email, (a) => a.collegeId === db.admins[index].collegeId)) {
    return res.status(400).json({ success: false, message: 'Email ID is already taken. Please use a different email.' });
  }

  const prevCollegeId = db.admins[index].collegeId;
  db.admins[index] = { ...db.admins[index], ...req.body };
  delete db.admins[index].id;
  delete db.admins[index].password;
  const updated = db.admins[index];
  (db.students || []).forEach((s) => {
    if (s.collegeId === prevCollegeId || s.collegeId === updated.collegeId) {
      s.collegeId = updated.collegeId;
      s.collegeName = updated.collegeName;
      s.collegeCode = updated.collegeCode;
    }
  });
  writeData(db);
  res.json({ success: true, admin: updated });
});

app.delete('/api/admins/:id', (req, res) => {
  const db = readData();
  const admin = db.admins.find(a => a.collegeId === req.params.id || a.id === req.params.id);
  if (!admin) return res.status(404).json({ success: false, message: 'College not found' });

  db.admins = db.admins.filter(a => a.collegeId !== req.params.id && a.id !== req.params.id);
  writeData(db);
  res.json({ success: true, message: 'Admin deleted successfully' });
});

// Certification Block (Super Admin)
app.get('/api/superadmin/certifications', (req, res) => {
  const db = readData();
  res.json(db.certifications);
});

// Super Admin approves and issues certificate via simulated mail
app.post('/api/superadmin/certifications/:id/issue', (req, res) => {
  const db = readData();
  const cert = db.certifications.find(c => c.id === req.params.id);
  if (!cert) return res.status(404).json({ success: false, message: 'Certification request not found' });

  const certificateNumber = `CHS-${cert.courseCode.split('-')[0]}-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  cert.certificateId = certificateNumber;
  cert.status = 'Approved';
  cert.issuedDate = new Date().toISOString().split('T')[0];
  cert.superAdminRemarks = req.body.remarks || 'Authorized and verified by Super Admin Directorate. Digital credential published & sent to email.';
  cert.verificationUrl = `https://chstech.org/verify/${certificateNumber}`;
  cert.mailedToStudent = true;

  // Update in student's enrolled courses as well
  const student = db.students.find(s => s.id === cert.studentId);
  if (student && student.enrolledCourses) {
    const courseRecord = student.enrolledCourses.find(ec => ec.courseId === cert.courseId);
    if (courseRecord) {
      courseRecord.certificationStatus = 'Approved';
      courseRecord.certificateId = certificateNumber;
    }
  }

  writeData(db);
  res.json({
    success: true,
    message: `Certificate ${certificateNumber} officially issued and mailed to ${cert.studentEmail}!`,
    certificate: cert
  });
});

// Super Admin rejects or asks for re-submission
app.put('/api/superadmin/certifications/:id/reject', (req, res) => {
  const db = readData();
  const cert = db.certifications.find(c => c.id === req.params.id);
  if (!cert) return res.status(404).json({ success: false, message: 'Certification request not found' });

  cert.status = 'Rejected';
  cert.superAdminRemarks = req.body.remarks || 'Documentation or code quality standards not met.';
  writeData(db);
  res.json({ success: true, certificate: cert });
});

// Payment Block (Admin)
app.get('/api/superadmin/payments', (req, res) => {
  const db = readData();
  
  // Use live revenue tracked from zero onwards
  const totalGrossRevenue = (db.financials && db.financials.totalGrossRevenue) || 0;
  const totalTrainerSalaries = 0;

  const overhead = (db.financials && db.financials.platformOverheadPerMonth) || 0;
  const cloudCost = (db.financials && db.financials.cloudInfrastructureCost) || 0;
  const netProfit = totalGrossRevenue - totalTrainerSalaries - overhead - cloudCost;
  const profitMargin = totalGrossRevenue > 0 ? ((netProfit / totalGrossRevenue) * 100).toFixed(1) : '0.0';

  res.json({
    financials: db.financials,
    courses: db.courses.map(c => {
      const discountPct = calculateDiscountPercentage(c.originalPrice, c.price);
      return {
        id: c.id,
        title: c.title,
        code: c.code,
        category: c.category,
        isInternship: !!c.isInternship,
        duration: c.duration,
        trainerName: c.trainerName,
        rating: c.rating,
        description: c.description,
        image: c.image || null,
        price: c.price,
        originalPrice: c.originalPrice,
        discountPercentage: discountPct,
        discount: discountPct,
        enrolledCount: c.enrolledCount,
        estimatedRevenue: (c.price || 0) * (c.enrolledCount || 0)
      };
    }),
    trainers: db.trainers,
    summary: {
      totalGrossRevenue,
      totalTrainerSalaries,
      overhead,
      cloudCost,
      netProfit,
      profitMargin
    }
  });
});

// Update course details & pricing
app.put('/api/superadmin/courses/:id/pricing', (req, res) => {
  const db = readData();
  const course = db.courses.find(c => c.id === req.params.id);
  if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

  if (req.body.price !== undefined) course.price = Number(req.body.price);
  if (req.body.originalPrice !== undefined) course.originalPrice = Number(req.body.originalPrice);
  course.discountPercentage = calculateDiscountPercentage(course.originalPrice, course.price);
  course.discount = course.discountPercentage;
  if (req.body.title) course.title = req.body.title;
  if (req.body.code) course.code = req.body.code;
  if (req.body.duration) course.duration = req.body.duration;
  if (req.body.image !== undefined) course.image = req.body.image;
  writeData(db);
  res.json({ success: true, course });
});

// Full update course endpoint
app.put('/api/superadmin/courses/:id', (req, res) => {
  const db = readData();
  const course = db.courses.find(c => c.id === req.params.id);
  if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

  const { id, title, code, duration, price, originalPrice, image, category } = req.body;
  if (id) course.id = id;
  if (title) course.title = title;
  if (code) course.code = code;
  if (duration) course.duration = duration;
  if (price !== undefined) course.price = Number(price);
  if (originalPrice !== undefined) course.originalPrice = Number(originalPrice);
  course.discountPercentage = calculateDiscountPercentage(course.originalPrice, course.price);
  course.discount = course.discountPercentage;
  if (image !== undefined) course.image = image;
  if (category) course.category = category;

  writeData(db);
  res.json({ success: true, course });
});

// Delete / Remove Course
app.delete('/api/superadmin/courses/:id', (req, res) => {
  const db = readData();
  const prevLen = db.courses.length;
  db.courses = db.courses.filter(c => c.id !== req.params.id);
  if (db.courses.length === prevLen) {
    return res.status(404).json({ success: false, message: 'Course not found' });
  }
  writeData(db);
  res.json({ success: true, message: 'Course removed successfully' });
});

// Add New Course (Certification or Internship)
app.post('/api/superadmin/courses', (req, res) => {
  const db = readData();
  const { 
    title, code, duration, price, originalPrice, 
    image, category, trainerName, description, isInternship 
  } = req.body;

  if (!title || !code) {
    return res.status(400).json({ success: false, message: 'Course title and code are required' });
  }

  // Check duplicate code
  const existing = db.courses.find(c => c.code.toLowerCase() === code.trim().toLowerCase());
  if (existing) {
    return res.status(400).json({ success: false, message: `A course with code "${code}" already exists.` });
  }

  const isIntern = !!isInternship || (code && code.toUpperCase().includes('INT')) || (title && title.toLowerCase().includes('internship'));
  const finalPrice = price !== undefined ? Number(price) : (isIntern ? 15000 : 4999);
  const origPrice = originalPrice !== undefined ? Number(originalPrice) : (isIntern ? 25000 : 8999);
  const discountPct = calculateDiscountPercentage(origPrice, finalPrice);

  const newCourse = {
    id: `crs-${Date.now()}`,
    title: title.trim(),
    code: code.trim().toUpperCase(),
    category: category || (isIntern ? 'Internship' : 'Technology'),
    isInternship: isIntern,
    duration: duration || (isIntern ? '10 Weeks' : '8 Weeks'),
    price: finalPrice,
    originalPrice: origPrice,
    discountPercentage: discountPct,
    discount: discountPct,
    trainerId: isIntern ? (req.body.trainerId || null) : null,
    trainerName: isIntern ? (trainerName || 'Directorate Lead Faculty') : 'Super Admin',
    postedBy: isIntern ? (trainerName || 'Industry Mentor') : 'Super Admin',
    isSelfPaced: !isIntern,
    courseType: isIntern ? 'Mentor-Led Internship' : 'Self-Paced Video Module',
    description: description || `${title} ${isIntern ? 'internship' : 'certification'} curriculum designed for industry readiness.`,
    rating: 4.9,
    enrolledCount: 0,
    image: image || null,
    modules: [
      {
        id: 1,
        title: 'Core Fundamentals & Architecture',
        duration: '6 Hours',
        topics: ['Introduction & Setup', 'Core Concepts', 'Hands-on Lab'],
        videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ'
      },
      {
        id: 2,
        title: 'Applied Engineering & Industry Projects',
        duration: '10 Hours',
        topics: ['Design Patterns', 'Production Best Practices', 'Capstone Project'],
        videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ'
      }
    ]
  };

  db.courses.push(newCourse);
  writeData(db);
  res.json({ success: true, course: newCourse });
});

// Trainers CRUD & Payroll
app.get('/api/superadmin/trainers', (req, res) => {
  const db = readData();
  res.json(db.trainers || []);
});

app.post('/api/superadmin/trainers', (req, res) => {
  const db = readData();
  const {
    name, email, phone, domain, experience, activeBatches,
    studentsCount, baseSalary, perBatchRate, status, image, avatar,
    password, dob, address, role, classesCompleted, daysLeft, timings,
    courseId, courseTitle
  } = req.body;

  if (!name || !domain) {
    return res.status(400).json({ success: false, message: 'Trainer name and domain are required' });
  }

  const resolvedEmail = (email || `${name.toLowerCase().replace(/[^a-z0-9]/g, '.')}@chstech.org`).trim();
  if (isEmailTaken(db.trainers, resolvedEmail)) {
    return res.status(400).json({ success: false, message: 'Email ID is already taken. Please use a different email.' });
  }

  const generatedId = `trn-${Date.now()}`;
  const newTrainer = {
    id: generatedId,
    name,
    email: email || `${name.toLowerCase().replace(/[^a-z0-9]/g, '.')}@chstech.org`,
    password: (password && password.trim()) || 'trainer123',
    phone: phone || '+91 98765 00000',
    image: image || avatar || '',
    domain,
    role: role || `${domain} Lead Trainer`,
    dob: dob || '15 August 1990',
    address: address || 'Plot 42, Tech City Heights, Hyderabad, Telangana - 500081',
    meetingLink: `https://meet.chstech.org/class/${generatedId}`,
    experience: experience || '5+ Years Industry Experience',
    activeBatches: Number(activeBatches) || 1,
    studentsCount: Number(studentsCount) || 50,
    baseSalary: Number(baseSalary) || 60000,
    perBatchRate: Number(perBatchRate) || 15000,
    totalPaid: 0,
    pendingSalary: Number(baseSalary) || 60000,
    classesCompleted: Number(classesCompleted) || 0,
    daysLeft: Number(daysLeft) || 30,
    timings: timings || '09:30 AM - 11:30 AM IST',
    courseId: courseId || null,
    courseTitle: courseTitle || '',
    status: status || 'Active'
  };

  db.trainers.push(newTrainer);
  writeData(db);
  res.status(201).json({ success: true, trainer: newTrainer, message: `Trainer ${name} onboarded successfully with credentials managed by Super Admin` });
});

app.put('/api/superadmin/trainers/:id', (req, res) => {
  const db = readData();
  const trainer = db.trainers.find(t => t.id === req.params.id);
  if (!trainer) return res.status(404).json({ success: false, message: 'Trainer not found' });

  if (req.body.email !== undefined && isEmailTaken(db.trainers, req.body.email, (t) => t.id === trainer.id)) {
    return res.status(400).json({ success: false, message: 'Email ID is already taken. Please use a different email.' });
  }

  if (req.body.name !== undefined) trainer.name = req.body.name;
  if (req.body.email !== undefined) trainer.email = req.body.email;
  if (req.body.password !== undefined && req.body.password.trim() !== '') {
    trainer.password = req.body.password.trim();
  }
  if (req.body.phone !== undefined) trainer.phone = req.body.phone;
  if (req.body.image !== undefined) trainer.image = req.body.image;
  if (req.body.avatar !== undefined) trainer.image = req.body.avatar;
  if (req.body.domain !== undefined) trainer.domain = req.body.domain;
  if (req.body.role !== undefined) trainer.role = req.body.role;
  if (req.body.dob !== undefined) trainer.dob = req.body.dob;
  if (req.body.address !== undefined) trainer.address = req.body.address;
  if (req.body.experience !== undefined) trainer.experience = req.body.experience;
  if (req.body.activeBatches !== undefined) trainer.activeBatches = Number(req.body.activeBatches);
  if (req.body.studentsCount !== undefined) trainer.studentsCount = Number(req.body.studentsCount);
  if (req.body.baseSalary !== undefined) trainer.baseSalary = Number(req.body.baseSalary);
  if (req.body.perBatchRate !== undefined) trainer.perBatchRate = Number(req.body.perBatchRate);
  if (req.body.classesCompleted !== undefined) trainer.classesCompleted = Number(req.body.classesCompleted);
  if (req.body.daysLeft !== undefined) trainer.daysLeft = Number(req.body.daysLeft);
  if (req.body.timings !== undefined) trainer.timings = String(req.body.timings).trim();
  if (req.body.courseId !== undefined) trainer.courseId = req.body.courseId || null;
  if (req.body.courseTitle !== undefined) trainer.courseTitle = req.body.courseTitle || '';
  if (req.body.status !== undefined) trainer.status = req.body.status;

  writeData(db);
  res.json({ success: true, trainer, message: 'Trainer details and credentials updated successfully' });
});

app.delete('/api/superadmin/trainers/:id', (req, res) => {
  const db = readData();
  const index = db.trainers.findIndex(t => t.id === req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Trainer not found' });

  const deleted = db.trainers.splice(index, 1)[0];
  writeData(db);
  res.json({ success: true, message: `Trainer ${deleted.name} removed successfully`, deleted });
});

app.post('/api/superadmin/trainers/:id/pay', (req, res) => {
  const db = readData();
  const trainer = db.trainers.find(t => t.id === req.params.id);
  if (!trainer) return res.status(404).json({ success: false, message: 'Trainer not found' });

  if (req.body.email !== undefined && isEmailTaken(db.trainers, req.body.email, (t) => t.id === trainer.id)) {
    return res.status(400).json({ success: false, message: 'Email ID is already taken. Please use a different email.' });
  }

  const payAmount = Number(req.body.amount) || trainer.pendingSalary || 25000;
  trainer.totalPaid = (trainer.totalPaid || 0) + payAmount;
  trainer.pendingSalary = Math.max(0, (trainer.pendingSalary || 0) - payAmount);
  writeData(db);
  res.json({ success: true, trainer, message: `Disbursed ₹${payAmount.toLocaleString()} to ${trainer.name}` });
});

// Super Admin Profile & Password
app.get('/api/superadmin/profile', (req, res) => {
  const db = readData();
  res.json(db.superAdmin || {});
});

app.put('/api/superadmin/profile', (req, res) => {
  const db = readData();
  const { name, email, phone, designation, organization, avatar } = req.body;
  if (name) db.superAdmin.name = name;
  if (email) db.superAdmin.email = email;
  if (phone) db.superAdmin.phone = phone;
  if (designation) db.superAdmin.designation = designation;
  if (organization) db.superAdmin.organization = organization;
  if (avatar !== undefined) db.superAdmin.avatar = avatar;
  writeData(db);
  res.json({ success: true, user: db.superAdmin });
});

app.put('/api/superadmin/password', (req, res) => {
  const db = readData();
  const { currentPassword, newPassword } = req.body;
  if (db.superAdmin.password !== currentPassword) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect' });
  }
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ success: false, message: 'New password must be at least 6 characters' });
  }
  db.superAdmin.password = newPassword;
  writeData(db);
  res.json({ success: true, message: 'Password updated successfully' });
});

app.post('/api/superadmin/forgot-password', async (req, res) => {
  const db = readData();
  const requestedEmail = (req.body?.email || '').trim().toLowerCase();
  const adminEmail = (db.superAdmin?.email || '').trim();

  if (!adminEmail) {
    return res.status(404).json({ success: false, message: 'Super Admin email is not configured.' });
  }

  if (requestedEmail && requestedEmail !== adminEmail.toLowerCase()) {
    return res.status(404).json({ success: false, message: 'No Super Admin account matches that email address.' });
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  db.superAdminOtp = {
    code: otp,
    email: adminEmail,
    expiresAt: Date.now() + 5 * 60 * 1000,
    createdAt: new Date().toISOString(),
  };
  writeData(db);

  const emailResult = await sendSuperAdminOtpEmail({
    to: adminEmail,
    name: db.superAdmin?.name,
    otp,
  });

  if (!emailResult.sent) {
    return res.status(500).json({
      success: false,
      message: `Could not send OTP email (${emailResult.reason || 'Email transport error'}).`,
    });
  }

  return res.json({
    success: true,
    message: `OTP sent to ${adminEmail}. Please check your inbox.`,
  });
});

app.post('/api/superadmin/reset-password', (req, res) => {
  const db = readData();
  const otp = String(req.body?.otp || '').trim();
  const newPassword = String(req.body?.newPassword || '').trim();
  const otpRecord = db.superAdminOtp;

  if (!otpRecord || !otpRecord.code) {
    return res.status(400).json({ success: false, message: 'No active OTP found. Please request a new OTP.' });
  }

  if (Date.now() > Number(otpRecord.expiresAt)) {
    db.superAdminOtp = null;
    writeData(db);
    return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new OTP.' });
  }

  if (otp !== String(otpRecord.code)) {
    return res.status(400).json({ success: false, message: 'Invalid OTP. Please check your email and try again.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
  }

  db.superAdmin.password = newPassword;
  db.superAdminOtp = null;
  writeData(db);

  return res.json({
    success: true,
    message: 'Password reset successfully. You can now sign in with your new password.',
  });
});

// Shared helper for Student & Trainer OTP password reset
async function handleUserForgotPassword(req, res, { findUser, roleLabel }) {
  const db = readData();
  const identifier = String(req.body?.email || '').trim().toLowerCase();
  if (!identifier) {
    return res.status(400).json({ success: false, message: 'Please enter your registered email address.' });
  }

  const user = findUser(db, identifier);
  if (!user) {
    return res.status(404).json({ success: false, message: `No ${roleLabel} account found for that email or ID.` });
  }
  if (!user.email) {
    return res.status(400).json({ success: false, message: `No email address is registered for this ${roleLabel}.` });
  }

  const otp = String(Math.floor(100000 + Math.random() * 900000));
  user.resetOtp = {
    code: otp,
    expiresAt: Date.now() + 5 * 60 * 1000,
    createdAt: new Date().toISOString(),
  };
  writeData(db);

  const emailResult = await sendPasswordResetOtpEmail({
    to: user.email,
    name: user.name,
    roleLabel,
    otp,
  });

  if (!emailResult.sent) {
    return res.status(500).json({
      success: false,
      message: `Could not send OTP email (${emailResult.reason || 'Email transport error'}).`,
    });
  }

  return res.json({
    success: true,
    message: `OTP sent to ${user.email}. Please check your inbox.`,
  });
}

function handleUserResetPassword(req, res, { findUser, roleLabel }) {
  const db = readData();
  const identifier = String(req.body?.email || '').trim().toLowerCase();
  const otp = String(req.body?.otp || '').trim();
  const newPassword = String(req.body?.newPassword || '').trim();

  const user = findUser(db, identifier);
  if (!user) {
    return res.status(404).json({ success: false, message: `No ${roleLabel} account found.` });
  }

  const otpRecord = user.resetOtp;
  if (!otpRecord || !otpRecord.code) {
    return res.status(400).json({ success: false, message: 'No active OTP found. Please request a new OTP.' });
  }
  if (Date.now() > Number(otpRecord.expiresAt)) {
    delete user.resetOtp;
    writeData(db);
    return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new OTP.' });
  }
  if (otp !== String(otpRecord.code)) {
    return res.status(400).json({ success: false, message: 'Invalid OTP. Please check your email and try again.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
  }

  user.password = newPassword;
  delete user.resetOtp;
  writeData(db);

  return res.json({
    success: true,
    message: 'Password reset successfully. You can now sign in with your new password.',
  });
}

app.post('/api/student/forgot-password', (req, res) =>
  handleUserForgotPassword(req, res, {
    findUser: (db, id) => (db.students || []).find(s => s.email?.toLowerCase() === id),
    roleLabel: 'Student',
  })
);

app.post('/api/student/reset-password', (req, res) =>
  handleUserResetPassword(req, res, {
    findUser: (db, id) => (db.students || []).find(s => s.email?.toLowerCase() === id),
    roleLabel: 'Student',
  })
);

app.post('/api/trainer/forgot-password', (req, res) =>
  handleUserForgotPassword(req, res, {
    findUser: (db, id) => (db.trainers || []).find(t => t.email?.toLowerCase() === id || t.id?.toLowerCase() === id),
    roleLabel: 'Trainer',
  })
);

app.post('/api/trainer/reset-password', (req, res) =>
  handleUserResetPassword(req, res, {
    findUser: (db, id) => (db.trainers || []).find(t => t.email?.toLowerCase() === id || t.id?.toLowerCase() === id),
    roleLabel: 'Trainer',
  })
);

// ==========================================
// COLLEGE ADMIN ENDPOINTS
// ==========================================

// College Admin Dashboard
app.get('/api/admin/dashboard/:collegeId', (req, res) => {
  const db = readData();
  const collegeId = req.params.collegeId;
  const admin = db.admins.find(a => a.collegeId === collegeId);
  const students = db.students.filter(s => s.collegeId === collegeId);
  const internshipCourses = db.courses.filter(c => c.isInternship);
  const collegeCertifications = db.certifications.filter(c => c.collegeId === collegeId);
  const issuedCerts = collegeCertifications.filter(c => c.status === 'Approved').length;
  const pendingCerts = collegeCertifications.filter(c => c.status === 'Pending with Admin').length;
  const escalatedCerts = collegeCertifications.filter(c => c.status === 'Escalated to Super Admin').length;

  res.json({
    collegeInfo: admin || { collegeName: 'Partner Institute', collegeCode: 'COL-000' },
    totalStudents: students.length,
    totalInternshipCourses: internshipCourses.length,
    certificationsIssued: issuedCerts,
    pendingVerifications: pendingCerts,
    escalatedVerifications: escalatedCerts,
    recentStudents: students.slice(0, 5)
  });
});

// Student Info (CRUD for College Admin)
app.get('/api/admin/students/:collegeId', (req, res) => {
  const db = readData();
  const students = db.students.filter(s => s.collegeId === req.params.collegeId);
  res.json(students);
});

app.post('/api/admin/students', (req, res) => {
  const db = readData();
  const {
    name, rollNo, email, password, department,
    semester, year, phone, collegeId, initialCourseId
  } = req.body;

  if (!name || !rollNo || !email || !password || !collegeId) {
    return res.status(400).json({ success: false, message: 'Required fields missing' });
  }

  const admin = db.admins.find(a => a.collegeId === collegeId);
  const collegeName = admin ? admin.collegeName : 'Partner Institute';
  const collegeCode = admin ? admin.collegeCode : 'COL-001';

  const enrolledCourses = [];
  if (initialCourseId) {
    const course = db.courses.find(c => c.id === initialCourseId);
    if (course) {
      enrolledCourses.push({
        courseId: course.id,
        title: course.title,
        code: course.code,
        progress: 0,
        completed: false,
        enrolledOn: new Date().toISOString().split('T')[0],
        completedOn: null,
        modulesCompleted: [],
        totalModules: course.modules.length,
        certificationStatus: 'Not Eligible',
        certificateId: null
      });
      course.enrolledCount = (course.enrolledCount || 0) + 1;
      recordCourseRevenue(db, course);
    }
  }

  const newStudent = {
    id: `std-${Date.now()}`,
    rollNo,
    name,
    email,
    password,
    collegeId,
    collegeName,
    collegeCode,
    department: department || 'Computer Science & Engineering',
    semester: semester || '1st Semester',
    year: year || '1st Year',
    phone: phone || '+91 90000 00000',
    registrationDate: new Date().toISOString().split('T')[0],
    cgpa: '8.00',
    loginStreak: 1,
    totalLogins: 1,
    loginDates: [new Date().toISOString().split('T')[0]],
    enrolledCourses
  };

  db.students.push(newStudent);
  if (admin) admin.studentsCount = (admin.studentsCount || 0) + 1;
  writeData(db);
  res.json({ success: true, student: newStudent });
});

app.put('/api/admin/students/:id', (req, res) => {
  const db = readData();
  const index = db.students.findIndex(s => s.id === req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Student not found' });

  if (req.body.email !== undefined && isEmailTaken(db.students, req.body.email, (s) => s.id === db.students[index].id)) {
    return res.status(400).json({ success: false, message: 'Email ID is already taken. Please use a different email.' });
  }

  db.students[index] = { ...db.students[index], ...req.body };
  writeData(db);
  res.json({ success: true, student: db.students[index] });
});

app.delete('/api/admin/students/:id', (req, res) => {
  const db = readData();
  const student = db.students.find(s => s.id === req.params.id);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  db.students = db.students.filter(s => s.id !== req.params.id);
  // Also clean up certs
  db.certifications = db.certifications.filter(c => c.studentId !== req.params.id);
  writeData(db);
  res.json({ success: true, message: 'Student removed successfully' });
});

// Admin & Super Admin: Toggle Placement Assistance unlock for student
app.post('/api/admin/students/:id/toggle-placement-unlock', (req, res) => {
  const db = readData();
  const student = db.students.find(s => s.id === req.params.id);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  const shouldUnlock = Boolean(req.body.unlocked);
  const unlockedBy = req.body.unlockedBy || 'College Admin';

  student.placementUnlocked = shouldUnlock;
  student.placementUnlockedBy = shouldUnlock ? unlockedBy : null;
  student.placementUnlockedAt = shouldUnlock ? new Date().toISOString() : null;
  if (shouldUnlock) {
    student.placementUnlockRequested = false;
  }

  // Update notification if one exists
  if (db.notifications) {
    db.notifications.forEach(n => {
      if (n.studentId === student.id && n.type === 'Placement Unlock Request' && n.status === 'Pending with Admin') {
        n.status = shouldUnlock ? 'Approved' : 'Rejected';
      }
    });
  }

  writeData(db);
  res.json({
    success: true,
    student,
    message: `Placement assistance ${shouldUnlock ? 'unlocked' : 'locked'} successfully by ${unlockedBy}!`
  });
});

// Super Admin: Get all students
app.get('/api/superadmin/students', (req, res) => {
  const db = readData();
  res.json(db.students || []);
});

app.post('/api/superadmin/students', (req, res) => {
  const db = readData();
  const hasInternshipCourse = (db.courses || []).some(
    (c) =>
      c.isInternship ||
      c.code?.toUpperCase().includes('INT') ||
      c.title?.toLowerCase().includes('internship')
  );
  if (!hasInternshipCourse) {
    return res.status(400).json({
      success: false,
      message: 'Please create at least one Internship Course before onboarding students.',
    });
  }
  if (!db.admins || db.admins.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Please onboard at least one College before onboarding students.',
    });
  }

  const {
    name, rollNo, email, password, department,
    semester, year, phone, collegeId, initialCourseId, cgpa, feePaid, paymentStatus
  } = req.body;

  const normalizedPaymentStatus =
    paymentStatus === 'Paid to CHS' || paymentStatus === 'Collected by College' || paymentStatus === 'Not Paid'
      ? paymentStatus
      : feePaid
      ? 'Paid to CHS'
      : 'Not Paid';

  if (!name || !rollNo || !email || !password) {
    return res.status(400).json({ success: false, message: 'Name, Roll No, Email, and Password are required' });
  }
  if (isEmailTaken(db.students, email)) {
    return res.status(400).json({ success: false, message: 'Email ID is already taken. Please use a different email.' });
  }

  const selectedCollegeId = collegeId || (db.admins[0] ? db.admins[0].collegeId : 'col-1');
  const admin = db.admins.find(a => a.collegeId === selectedCollegeId);
  const collegeName = admin ? admin.collegeName : (db.admins[0]?.collegeName || 'CHS Partner University');
  const collegeCode = admin ? admin.collegeCode : (db.admins[0]?.collegeCode || 'CHS-001');

  const enrolledCourses = [];
  if (initialCourseId) {
    const course = db.courses.find(c => c.id === initialCourseId);
    if (course) {
      enrolledCourses.push({
        courseId: course.id,
        title: course.title,
        code: course.code,
        progress: 0,
        completed: false,
        enrolledOn: new Date().toISOString().split('T')[0],
        completedOn: null,
        modulesCompleted: [],
        totalModules: (course.modules || []).length,
        certificationStatus: 'Not Eligible',
        certificateId: null
      });
      course.enrolledCount = (course.enrolledCount || 0) + 1;
      recordCourseRevenue(db, course);
    }
  }

  const newStudent = {
    id: `std-${Date.now()}`,
    rollNo,
    name,
    email,
    password,
    collegeId: selectedCollegeId,
    collegeName,
    collegeCode,
    department: department || 'Computer Science & Engineering',
    semester: semester || '1st Semester',
    year: year || '1st Year',
    phone: phone || '+91 90000 00000',
    registrationDate: new Date().toISOString().split('T')[0],
    cgpa: cgpa || '8.50',
    paymentStatus: normalizedPaymentStatus,
    feePaid: normalizedPaymentStatus === 'Paid to CHS',
    placementUnlocked: false,
    placementUnlockRequested: false,
    loginStreak: 1,
    totalLogins: 1,
    loginDates: [new Date().toISOString().split('T')[0]],
    enrolledCourses
  };

  db.students.push(newStudent);
  if (admin) admin.studentsCount = (admin.studentsCount || 0) + 1;
  writeData(db);
  sendStudentOnboardedEmail(db.superAdmin?.email, newStudent).catch((err) => {
    console.error('[Mailer] Student onboarding email failed:', err.message);
  });
  res.status(201).json({ success: true, student: newStudent, message: `Student ${name} onboarded successfully` });
});

app.put('/api/superadmin/students/:id', (req, res) => {
  const db = readData();
  const index = db.students.findIndex(s => s.id === req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Student not found' });

  if (req.body.email !== undefined && isEmailTaken(db.students, req.body.email, (s) => s.id === db.students[index].id)) {
    return res.status(400).json({ success: false, message: 'Email ID is already taken. Please use a different email.' });
  }

  if (req.body.collegeId && req.body.collegeId !== db.students[index].collegeId) {
    const admin = db.admins.find(a => a.collegeId === req.body.collegeId);
    if (admin) {
      req.body.collegeName = admin.collegeName;
      req.body.collegeCode = admin.collegeCode;
    }
  }

  if (req.body.paymentStatus) {
    req.body.feePaid = req.body.paymentStatus === 'Paid to CHS';
  } else if (typeof req.body.feePaid === 'boolean') {
    req.body.paymentStatus = req.body.feePaid ? 'Paid to CHS' : 'Not Paid';
  }

  const prevId = db.students[index].id;
  db.students[index] = { ...db.students[index], ...req.body };
  const updatedStudent = db.students[index];
  (db.certifications || []).forEach((c) => {
    if (c.studentId === prevId || c.studentId === updatedStudent.id) {
      c.studentId = updatedStudent.id;
      c.studentName = updatedStudent.name;
      c.studentRollNo = updatedStudent.rollNo;
      c.studentEmail = updatedStudent.email;
    }
  });
  writeData(db);
  res.json({ success: true, student: updatedStudent, message: 'Student information updated successfully' });
});

app.post('/api/superadmin/students/:id/collect-payment', (req, res) => {
  const db = readData();
  const student = db.students.find((s) => s.id === req.params.id);
  if (!student) {
    return res.status(404).json({ success: false, message: 'Student not found' });
  }
  const method = req.body?.method === 'QR Code' ? 'QR Code' : 'Cash';
  student.paymentStatus = 'Paid to CHS';
  student.feePaid = true;
  student.paymentMethod = method;
  student.paidAt = new Date().toISOString();
  writeData(db);
  res.json({
    success: true,
    student,
    message: `Payment collected via ${method} and marked Paid to CHS.`,
  });
});

app.post('/api/superadmin/certifications/send-email', async (req, res) => {
  const db = readData();
  const {
    studentId,
    studentEmail,
    studentName,
    courseTitle,
    certificateCode,
    fromDate,
    toDate,
    certificateDataUrl,
  } = req.body || {};

  const student =
    db.students.find((s) => s.id === studentId) ||
    db.students.find(
      (s) =>
        s.rollNo &&
        certificateCode &&
        s.rollNo.trim().toLowerCase() === String(certificateCode).trim().toLowerCase()
    );

  if (!student) {
    return res.status(404).json({
      success: false,
      message: 'Student record not found in Super Admin database.',
    });
  }

  const isPaidToChs = student.paymentStatus === 'Paid to CHS' || student.feePaid === true;
  if (!isPaidToChs) {
    return res.status(400).json({
      success: false,
      notPaid: true,
      paymentStatus: student.paymentStatus || 'Not Paid',
      message: 'Not Paid: Certificate cannot be issued until the student completes payment to CHS.',
    });
  }

  const targetEmail = student.email || studentEmail;
  const emailResult = await sendCertificateEmail({
    studentEmail: targetEmail,
    studentName: studentName || student.name,
    courseTitle,
    certificateCode: certificateCode || student.rollNo || student.id,
    fromDate,
    toDate,
    certificateDataUrl,
  });

  const existingIndex = (db.certifications || []).findIndex(
    (c) => c.studentId === student.id && c.courseTitle === courseTitle
  );
  const certRecord = {
    id: existingIndex >= 0 ? db.certifications[existingIndex].id : `cert-${Date.now()}`,
    studentId: student.id,
    studentName: studentName || student.name,
    studentRollNo: student.rollNo,
    studentEmail: targetEmail,
    collegeName: student.collegeName,
    courseTitle,
    certificateCode: certificateCode || student.rollNo || student.id,
    fromDate,
    toDate,
    status: 'Approved',
    issuedAt: new Date().toISOString(),
    issuedBy: 'chstechnologiesinfo@gmail.com',
  };

  if (existingIndex >= 0) {
    db.certifications[existingIndex] = { ...db.certifications[existingIndex], ...certRecord };
  } else {
    db.certifications = db.certifications || [];
    db.certifications.push(certRecord);
  }
  writeData(db);

  res.json({
    success: true,
    certificate: certRecord,
    emailResult,
    message: emailResult.sent
      ? `Certificate sent from chstechnologiesinfo@gmail.com to ${targetEmail}`
      : `Certificate saved, but email could not be dispatched (${emailResult.reason})`,
  });
});

app.delete('/api/superadmin/students/:id', (req, res) => {
  const db = readData();
  const index = db.students.findIndex(s => s.id === req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Student not found' });

  if (req.body.email !== undefined && isEmailTaken(db.students, req.body.email, (s) => s.id === db.students[index].id)) {
    return res.status(400).json({ success: false, message: 'Email ID is already taken. Please use a different email.' });
  }

  const deleted = db.students.splice(index, 1)[0];
  db.certifications = db.certifications.filter(c => c.studentId !== req.params.id);
  writeData(db);
  res.json({ success: true, message: `Student ${deleted.name} removed successfully`, deleted });
});

// Admin: Enroll a student in a course
app.post('/api/superadmin/students/:id/enroll', (req, res) => {
  const db = readData();
  const student = db.students.find(s => s.id === req.params.id);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  const { courseId } = req.body;
  const course = db.courses.find(c => c.id === courseId);
  if (!course) return res.status(404).json({ success: false, message: 'Course not found' });

  student.enrolledCourses = student.enrolledCourses || [];
  if (student.enrolledCourses.some(ec => ec.courseId === courseId)) {
    return res.status(400).json({ success: false, message: 'Student is already enrolled in this course' });
  }

  student.enrolledCourses.push({
    courseId: course.id,
    title: course.title,
    code: course.code,
    progress: 0,
    completed: false,
    enrolledOn: new Date().toISOString().split('T')[0],
    completedOn: null,
    modulesCompleted: [],
    totalModules: (course.modules || []).length,
    certificationStatus: 'Not Eligible',
    certificateId: null
  });
  course.enrolledCount = (course.enrolledCount || 0) + 1;
  recordCourseRevenue(db, course);
  writeData(db);
  res.json({ success: true, student, message: `Enrolled ${student.name} in ${course.title}` });
});

// Admin: Remove a student from a course
app.delete('/api/superadmin/students/:id/courses/:courseId', (req, res) => {
  const db = readData();
  const student = db.students.find(s => s.id === req.params.id);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  const beforeLen = (student.enrolledCourses || []).length;
  student.enrolledCourses = (student.enrolledCourses || []).filter(ec => ec.courseId !== req.params.courseId);
  if (student.enrolledCourses.length === beforeLen) {
    return res.status(404).json({ success: false, message: 'Course enrollment not found for this student' });
  }

  const course = db.courses.find(c => c.id === req.params.courseId);
  if (course && course.enrolledCount > 0) {
    course.enrolledCount -= 1;
  }
  writeData(db);
  res.json({ success: true, student, message: 'Course removed from student record' });
});

// Admin Courses Menu: Internship courses + students enrolled with search
app.get('/api/admin/courses/:collegeId', (req, res) => {
  const db = readData();
  const collegeId = req.params.collegeId;
  const collegeStudents = db.students.filter(s => s.collegeId === collegeId);
  const internshipCourses = db.courses.filter(c => c.isInternship);

  const result = internshipCourses.map(course => {
    const enrolledStudents = [];
    collegeStudents.forEach(st => {
      const enrollment = (st.enrolledCourses || []).find(ec => ec.courseId === course.id);
      if (enrollment) {
        enrolledStudents.push({
          id: st.id,
          name: st.name,
          rollNo: st.rollNo,
          email: st.email,
          department: st.department,
          year: st.year,
          progress: enrollment.progress,
          completed: enrollment.completed,
          certificationStatus: enrollment.certificationStatus
        });
      }
    });

    return {
      ...course,
      collegeEnrolledCount: enrolledStudents.length,
      enrolledStudents
    };
  });

  res.json(result);
});

// Admin Notifications: Student certification requests
app.get('/api/admin/notifications/:collegeId', (req, res) => {
  const db = readData();
  const collegeId = req.params.collegeId;
  const certs = db.certifications.filter(c => c.collegeId === collegeId);
  res.json(certs);
});

// Admin verifies and forwards/escalates certification request to Super Admin
app.post('/api/admin/certifications/:id/escalate', (req, res) => {
  const db = readData();
  const cert = db.certifications.find(c => c.id === req.params.id);
  if (!cert) return res.status(404).json({ success: false, message: 'Certification request not found' });

  cert.status = 'Escalated to Super Admin';
  cert.escalatedDate = new Date().toISOString().split('T')[0];
  cert.adminRemarks = req.body.remarks || 'Verified all assignment criteria and project code. Forwarded to Super Admin for certificate issuance.';

  // Update in student's record
  const student = db.students.find(s => s.id === cert.studentId);
  if (student && student.enrolledCourses) {
    const courseRecord = student.enrolledCourses.find(ec => ec.courseId === cert.courseId);
    if (courseRecord) {
      courseRecord.certificationStatus = 'Escalated to Super Admin';
    }
  }

  writeData(db);
  res.json({ success: true, message: 'Request verified and forwarded to Super Admin successfully', certificate: cert });
});

// Admin Contact Us: Get Super Admin details
app.get('/api/admin/superadmin-contact', (req, res) => {
  const db = readData();
  const sa = db.superAdmin || {};
  res.json({
    id: sa.id || 'super-1',
    name: sa.name || 'Dr. Vikramaditya Rathore',
    email: sa.email || 'superadmin@chstech.org',
    phone: sa.phone || '+91 98765 43210',
    alternatePhone: '+91 80 4912 3400',
    designation: sa.designation || 'Chief Academic Director & Platform Overseer',
    organization: sa.organization || 'CHS Technologies National Skill & Internship Directorate',
    headquarters: 'CHS Technologies Innovation & Directorate Complex, Outer Ring Road, Bengaluru, Karnataka 560100',
    officeHours: 'Monday – Saturday: 9:00 AM – 6:30 PM IST',
    emergencyHelpline: '+91 80 4912 3400',
    escalationSLA: '2 to 4 business hours'
  });
});

// Admin Contact Us: Send message/ticket to Super Admin
app.post('/api/admin/contact-superadmin', (req, res) => {
  const db = readData();
  const { 
    adminId, 
    collegeId, 
    collegeName, 
    adminName, 
    adminEmail, 
    adminPhone, 
    category, 
    priority, 
    subject, 
    message 
  } = req.body;

  if (!message || !message.trim()) {
    return res.status(400).json({ success: false, message: 'Message content is required.' });
  }

  if (!Array.isArray(db.adminInquiries)) {
    db.adminInquiries = [];
  }

  const newInquiry = {
    id: `adm-inq-${Date.now()}`,
    ticketCode: `CHS-SA-${Math.floor(100000 + Math.random() * 900000)}`,
    adminId: adminId || 'adm-1',
    collegeId: collegeId || 'col-1',
    collegeName: collegeName || 'College Administration',
    adminName: adminName || 'College Admin',
    adminEmail: adminEmail || 'admin@kits.edu',
    adminPhone: adminPhone || '+91 98231 11223',
    category: category || 'General Help',
    priority: priority || 'Normal',
    subject: subject || 'Administrative Support Inquiry',
    message: message.trim(),
    status: 'Forwarded to Super Admin',
    response: 'Your escalation has been directly registered with the Super Admin Directorate. Dr. Vikramaditya Rathore and the executive team will review your request.',
    createdAt: new Date().toISOString()
  };

  db.adminInquiries.unshift(newInquiry);
  writeData(db);
  res.json({ 
    success: true, 
    inquiry: newInquiry, 
    message: 'Message successfully forwarded to the Super Admin Directorate!' 
  });
});

// Admin Contact Us: Fetch communication history with Super Admin for this college
app.get('/api/admin/contact-superadmin/:collegeId', (req, res) => {
  const db = readData();
  const collegeId = req.params.collegeId;
  const inquiries = (db.adminInquiries || []).filter(q => q.collegeId === collegeId);
  res.json(inquiries);
});

// ==========================================
// STUDENT ENDPOINTS
// ==========================================

// Student Dashboard: Read-only complete details, course progress, login streak/calendar
app.get('/api/student/dashboard/:studentId', (req, res) => {
  const db = readData();
  const student = db.students.find(s => s.id === req.params.studentId);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  // Enrich enrolled courses with course details
  const enrichedCourses = (student.enrolledCourses || []).map(ec => {
    const fullCourse = db.courses.find(c => c.id === ec.courseId);
    return {
      ...ec,
      category: fullCourse ? fullCourse.category : 'Tech',
      trainerName: fullCourse ? fullCourse.trainerName : 'Instructor',
      duration: fullCourse ? fullCourse.duration : '8 Weeks',
      modules: fullCourse ? fullCourse.modules : [],
      liveSession: fullCourse ? fullCourse.liveSession : null
    };
  });

  res.json({
    studentProfile: {
      id: student.id,
      rollNo: student.rollNo,
      name: student.name,
      email: student.email,
      phone: student.phone,
      collegeName: student.collegeName,
      collegeCode: student.collegeCode,
      department: student.department,
      semester: student.semester,
      year: student.year,
      registrationDate: student.registrationDate,
      cgpa: student.cgpa,
      placementUnlocked: Boolean(student.placementUnlocked),
      placementUnlockRequested: Boolean(student.placementUnlockRequested),
      placementUnlockedBy: student.placementUnlockedBy || null,
      placementUnlockedAt: student.placementUnlockedAt || null
    },
    coursesProgress: enrichedCourses,
    calendarInfo: {
      loginStreak: student.loginStreak || 1,
      totalLogins: student.totalLogins || student.loginDates.length,
      loginDates: student.loginDates || []
    }
  });
});

// Student requests Placement Assistance Unlock
app.post('/api/student/request-placement-unlock', (req, res) => {
  const db = readData();
  const { studentId, reason } = req.body;
  const student = db.students.find(s => s.id === studentId);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  student.placementUnlockRequested = true;
  student.placementRequestDate = new Date().toISOString();

  // Log notification for admin
  if (!db.notifications) db.notifications = [];
  const existingNotif = db.notifications.find(n => n.studentId === studentId && n.type === 'Placement Unlock Request' && n.status === 'Pending with Admin');
  if (!existingNotif) {
    db.notifications.unshift({
      id: `notif-place-${Date.now()}`,
      collegeId: student.collegeId,
      studentId: student.id,
      studentName: student.name,
      studentRollNo: student.rollNo,
      type: 'Placement Unlock Request',
      title: 'Placement Assistance Unlock Request',
      message: `${student.name} (${student.rollNo}) has requested access to unlock Placement Assistance and AI tools.${reason ? ' Note: ' + reason : ''}`,
      status: 'Pending with Admin',
      date: new Date().toISOString().split('T')[0]
    });
  }

  writeData(db);
  res.json({ success: true, message: 'Placement assistance unlock request submitted to your College Admin and Super Admin!' });
});

// Student My Learning: Courses, modules, live session link
app.get('/api/student/my-learning/:studentId', async (req, res) => {
  const db = readData();
  const student = db.students.find(s => s.id === req.params.studentId);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  const myCourses = await Promise.all((student.enrolledCourses || []).map(async (ec) => {
    const fullCourse = db.courses.find(c => c.id === ec.courseId);
    const courseId = fullCourse ? fullCourse.id : ec.courseId;
    const courseTitle = (fullCourse?.title || ec.title || '').toLowerCase();
    const matchedVideos = (db.trainerVideos || []).filter(v => {
      if (v.courseId && v.courseId === courseId) return true;
      if (v.courseTitle && courseTitle && v.courseTitle.toLowerCase() === courseTitle) return true;
      if (!v.courseId && v.trainerId) {
        const tr = (db.trainers || []).find(t => t.id === v.trainerId);
        if (tr?.courseId === courseId) return true;
        if (tr?.domain && courseTitle && tr.domain.toLowerCase() === courseTitle) return true;
      }
      return false;
    });
    const recordedVideos = await resolveVideosPlaybackUrls(matchedVideos);
    return {
      ...fullCourse,
      ...ec,
      id: courseId,
      recordedVideos,
      completedVideos: Array.from(new Set([...(ec.completedVideos || []), ...(student.completedVideos || [])]))
    };
  }));

  res.json(myCourses);
});

// Mark Recorded Video Completed
app.post('/api/student/videos/:videoId/complete', (req, res) => {
  const db = readData();
  const { studentId, courseId } = req.body;
  const student = (db.students || []).find(s => s.id === studentId);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  const videoId = req.params.videoId;
  if (!Array.isArray(student.completedVideos)) student.completedVideos = [];
  if (!student.completedVideos.includes(videoId)) {
    student.completedVideos.push(videoId);
  }

  if (courseId) {
    const enrollment = (student.enrolledCourses || []).find(ec => ec.courseId === courseId);
    if (enrollment) {
      if (!Array.isArray(enrollment.completedVideos)) enrollment.completedVideos = [];
      if (!enrollment.completedVideos.includes(videoId)) {
        enrollment.completedVideos.push(videoId);
      }
    }
  }

  writeData(db);
  res.json({ success: true, completedVideos: student.completedVideos });
});

// Mark Module Completed
app.post('/api/student/courses/:courseId/complete-module', (req, res) => {
  const db = readData();
  const { studentId, moduleId } = req.body;
  const student = db.students.find(s => s.id === studentId);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  const enrollment = (student.enrolledCourses || []).find(ec => ec.courseId === req.params.courseId);
  if (!enrollment) return res.status(404).json({ success: false, message: 'Course enrollment not found' });

  if (!enrollment.modulesCompleted.includes(Number(moduleId))) {
    enrollment.modulesCompleted.push(Number(moduleId));
  }

  const course = db.courses.find(c => c.id === req.params.courseId);
  const totalMod = (course && course.modules) ? course.modules.length : enrollment.totalModules;
  enrollment.progress = Math.round((enrollment.modulesCompleted.length / totalMod) * 100);

  if (enrollment.progress >= 100) {
    enrollment.completed = true;
    enrollment.completedOn = new Date().toISOString().split('T')[0];
    if (enrollment.certificationStatus === 'Not Eligible') {
      enrollment.certificationStatus = 'Eligible for Certificate';
    }
  }

  writeData(db);
  res.json({ success: true, enrollment });
});

// Explore Courses (Super Admin added courses)
app.get('/api/courses', (req, res) => {
  const db = readData();
  const formatted = (db.courses || []).map(c => {
    const discountPct = calculateDiscountPercentage(c.originalPrice, c.price);
    return {
      ...c,
      discountPercentage: discountPct,
      discount: discountPct
    };
  });
  res.json(formatted);
});

// Enroll in course
app.post('/api/student/explore-courses/enroll', (req, res) => {
  const db = readData();
  const { studentId, courseId } = req.body;
  const student = db.students.find(s => s.id === studentId);
  const course = db.courses.find(c => c.id === courseId);

  if (!student || !course) return res.status(404).json({ success: false, message: 'Student or course not found' });

  const alreadyEnrolled = (student.enrolledCourses || []).some(ec => ec.courseId === courseId);
  if (alreadyEnrolled) {
    return res.status(400).json({ success: false, message: 'Already enrolled in this course' });
  }

  const newEnrollment = {
    courseId: course.id,
    title: course.title,
    code: course.code,
    progress: 0,
    completed: false,
    enrolledOn: new Date().toISOString().split('T')[0],
    completedOn: null,
    modulesCompleted: [],
    totalModules: course.modules ? course.modules.length : 5,
    certificationStatus: 'Not Eligible',
    certificateId: null
  };

  student.enrolledCourses.push(newEnrollment);
  course.enrolledCount = (course.enrolledCount || 0) + 1;
  recordCourseRevenue(db, course);
  writeData(db);

  res.json({ success: true, message: 'Successfully enrolled!', enrollment: newEnrollment });
});

// Student Certificates
app.get('/api/student/certificates/:studentId', (req, res) => {
  const db = readData();
  const student = db.students.find(s => s.id === req.params.studentId);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  const studentCerts = db.certifications.filter(c => c.studentId === req.params.studentId);
  res.json({
    enrolledCourses: student.enrolledCourses || [],
    certificates: studentCerts
  });
});

// Student requests certification for completed course
app.post('/api/student/request-certificate', (req, res) => {
  const db = readData();
  const { studentId, courseId } = req.body;
  const student = db.students.find(s => s.id === studentId);
  const course = db.courses.find(c => c.id === courseId);

  if (!student || !course) return res.status(404).json({ success: false, message: 'Student or course not found' });

  const enrollment = (student.enrolledCourses || []).find(ec => ec.courseId === courseId);
  if (!enrollment || enrollment.progress < 100) {
    return res.status(400).json({ success: false, message: 'Course must be 100% completed to request certification' });
  }

  // Check if already requested
  const existingReq = db.certifications.find(c => c.studentId === studentId && c.courseId === courseId);
  if (existingReq) {
    return res.status(400).json({ success: false, message: `Request already exists with status: ${existingReq.status}` });
  }

  const newCertRequest = {
    id: `cert-${Date.now()}`,
    certificateId: null,
    studentId: student.id,
    studentName: student.name,
    studentRollNo: student.rollNo,
    studentEmail: student.email,
    collegeId: student.collegeId,
    collegeName: student.collegeName,
    collegeCode: student.collegeCode,
    courseId: course.id,
    courseTitle: course.title,
    courseCode: course.code,
    grade: 'A+ (Distinction)',
    requestedDate: new Date().toISOString().split('T')[0],
    escalatedDate: null,
    issuedDate: null,
    status: 'Pending with Admin',
    adminRemarks: '',
    superAdminRemarks: '',
    mailedToStudent: false,
    verificationUrl: null,
    instructor: course.trainerName || 'Lead Trainer'
  };

  enrollment.certificationStatus = 'Pending with Admin';
  db.certifications.push(newCertRequest);
  writeData(db);

  res.json({ success: true, message: 'Certification request submitted to College Admin!', request: newCertRequest });
});

// Placement Assistance AI endpoints
app.post('/api/student/ai/generate-resume', (req, res) => {
  const { roleTarget, skills, experience, education } = req.body;
  
  // Intelligent AI resume generation based on inputs
  const enhancedSummary = `Results-driven software engineer specializing in ${skills ? skills.slice(0, 3).join(', ') : 'modern web architectures'}. Proven ability to build production-scale systems, containerized microservices, and responsive user experiences with focus on clean code and performance.`;
  
  const enhancedExperience = [
    `Engineered enterprise-ready solutions aligning with modern ${roleTarget || 'Full-Stack'} standards, cutting response times by 40%.`,
    `Implemented end-to-end security measures, automated testing workflows, and responsive cross-platform architectures.`,
    `Collaborated directly with lead architects and engineering mentors to deliver high-impact client-facing modules.`
  ];

  res.json({
    success: true,
    data: {
      generatedSummary: enhancedSummary,
      suggestedPoints: enhancedExperience,
      keywordMatchScore: 94,
      recommendedKeywords: ['Microservices', 'CI/CD Pipelines', 'REST APIs', 'Cloud Architecture', 'Agile/Scrum']
    }
  });
});

app.post('/api/student/ai/generate-linkedin', (req, res) => {
  const { name, department, targetRole, topSkills } = req.body;
  
  const headline = `${targetRole || 'Software Engineering Associate'} | ${topSkills ? topSkills.slice(0, 3).join(' • ') : 'React • Node.js • Cloud'} | ${department || 'B.Tech CSE'} Grad | Building Next-Gen Systems`;
  
  const about = `👋 Hi, I'm ${name || 'an engineer'}! I am deeply passionate about engineering software that solves real-world problems.

🚀 What I Bring:
• Strong grasp of data structures, clean architecture, and modern full-stack engineering.
• Hands-on experience building projects with ${topSkills ? topSkills.join(', ') : 'React, Node.js, Cloud APIs'}.
• Completed industry-certified internships with demonstrated milestone completions.

💡 I am currently open to exciting opportunities in Software Engineering, Cloud, and Product Development. Let's connect!`;

  res.json({
    success: true,
    data: {
      headline,
      about,
      profileScore: 92,
      tips: [
        'Add 5+ verified skill endorsements from course mentors',
        'Feature your CHS Technologies certification in the Licenses & Certifications section',
        'Include your GitHub repository link in your custom action button'
      ]
    }
  });
});

app.post('/api/student/ai/generate-portfolio', (req, res) => {
  const { studentName, theme, bio, projects } = req.body;
  
  res.json({
    success: true,
    data: {
      portfolioUrl: `https://portfolio.chstech.me/${(studentName || 'student').toLowerCase().replace(/\s+/g, '-')}`,
      theme: theme || 'modern-developer',
      livePreviewReady: true,
      deploymentStatus: 'Live & Synchronized'
    }
  });
});

// Contact Us
app.post('/api/student/contact', (req, res) => {
  const db = readData();
  const { studentId, studentName, studentEmail, collegeName, category, subject, message } = req.body;

  const newQuery = {
    id: `qry-${Date.now()}`,
    studentId,
    studentName,
    studentEmail,
    collegeName,
    category: category || 'General Help',
    subject,
    message,
    status: 'Received',
    response: 'Your query has been logged. The academic support coordinator will respond within 24 hours.',
    createdAt: new Date().toISOString()
  };

  db.contactQueries.unshift(newQuery);
  writeData(db);
  res.json({ success: true, query: newQuery });
});

app.get('/api/student/contact/:studentId', (req, res) => {
  const db = readData();
  const queries = (db.contactQueries || []).filter(q => q.studentId === req.params.studentId);
  res.json(queries);
});

// ==========================================
// TRAINER PORTAL ENDPOINTS
// ==========================================

// Public / Portal Trainer List
app.get('/api/trainers', (req, res) => {
  const db = readData();
  res.json(db.trainers || []);
});

// Trainer Dashboard Data
app.get('/api/trainer/:id/dashboard', async (req, res) => {
  const db = readData();
  const trainer = (db.trainers || []).find(t => t.id === req.params.id);
  if (!trainer) return res.status(404).json({ success: false, message: 'Trainer not found' });

  // Match only mentor-led internship courses assigned to this trainer (by trainerId or trainerName match)
  // Certification courses are self-paced video modules posted by Super Admin and NOT enrolled for trainers
  const trainerFirst = (trainer.name || '').split(' ')[0].toLowerCase();
  const assignedCourses = (db.courses || []).filter(c => 
    (trainer.courseId && c.id === trainer.courseId) ||
    (!!c.isInternship && (
      c.trainerId === trainer.id || 
      (c.trainerName && c.trainerName.toLowerCase().includes(trainerFirst))
    ))
  );

  const assignedCourseIds = assignedCourses.map(c => c.id);

  // Enrolled students across these assigned courses
  const studentRoster = [];
  (db.students || []).forEach(st => {
    (st.enrolledCourses || []).forEach(ec => {
      if (assignedCourseIds.includes(ec.courseId)) {
        const course = assignedCourses.find(c => c.id === ec.courseId);
        studentRoster.push({
          studentId: st.id,
          name: st.name,
          email: st.email,
          rollNo: st.rollNo,
          collegeName: st.collegeName,
          department: st.department || 'Computer Science & Engineering',
          courseId: ec.courseId,
          courseCode: ec.code || course?.code,
          courseTitle: ec.title || course?.title,
          isInternship: !!course?.isInternship,
          progress: ec.progress || 0,
          completed: !!ec.completed,
          completedOn: ec.completedOn || null,
          modulesCompleted: ec.modulesCompleted || [],
          totalModules: ec.totalModules || (course?.modules ? course.modules.length : 5),
          certificationStatus: ec.certificationStatus || 'Not Eligible',
          remarks: ec.mentorRemarks || null,
          attendanceRate: ec.attendanceRate || '92%'
        });
      }
    });
  });

  // Trainer live sessions
  const liveSessions = (db.liveSessions || []).filter(s => s.trainerId === trainer.id);

  // Trainer messages to Super Admin
  const messages = (db.trainerMessages || []).filter(m => m.trainerId === trainer.id);

  // Trainer live recorded videos
  const videos = await resolveVideosPlaybackUrls((db.trainerVideos || []).filter(v => v.trainerId === trainer.id));

  res.json({
    success: true,
    trainer,
    assignedCourses,
    studentsCount: studentRoster.length,
    students: studentRoster,
    liveSessions,
    messages,
    videos
  });
});

// Trainer Student Roster
app.get('/api/trainer/:id/students', (req, res) => {
  const db = readData();
  const trainer = (db.trainers || []).find(t => t.id === req.params.id);
  if (!trainer) return res.status(404).json({ success: false, message: 'Trainer not found' });

  const trainerFirst = (trainer.name || '').split(' ')[0].toLowerCase();
  const assignedCourses = (db.courses || []).filter(c => 
    (trainer.courseId && c.id === trainer.courseId) ||
    (!!c.isInternship && (
      c.trainerId === trainer.id || 
      (c.trainerName && c.trainerName.toLowerCase().includes(trainerFirst))
    ))
  );
  const assignedCourseIds = assignedCourses.map(c => c.id);

  const studentRoster = [];
  (db.students || []).forEach(st => {
    (st.enrolledCourses || []).forEach(ec => {
      if (assignedCourseIds.includes(ec.courseId)) {
        const course = assignedCourses.find(c => c.id === ec.courseId);
        studentRoster.push({
          studentId: st.id,
          name: st.name,
          email: st.email,
          rollNo: st.rollNo,
          collegeName: st.collegeName,
          department: st.department || 'Computer Science & Engineering',
          courseId: ec.courseId,
          courseCode: ec.code || course?.code,
          courseTitle: ec.title || course?.title,
          isInternship: !!course?.isInternship,
          progress: ec.progress || 0,
          completed: !!ec.completed,
          completedOn: ec.completedOn || null,
          modulesCompleted: ec.modulesCompleted || [],
          totalModules: ec.totalModules || (course?.modules ? course.modules.length : 5),
          certificationStatus: ec.certificationStatus || 'Not Eligible',
          remarks: ec.mentorRemarks || null,
          attendanceRate: ec.attendanceRate || '94%'
        });
      }
    });
  });

  res.json({
    success: true,
    courses: assignedCourses,
    students: studentRoster
  });
});

// Add / Update mentor remarks or milestone approval for a student
app.post('/api/trainer/students/:studentId/remarks', (req, res) => {
  const db = readData();
  const { studentId } = req.params;
  const { courseId, remarks, attendanceRate, milestoneApproved } = req.body;

  const student = (db.students || []).find(s => s.id === studentId);
  if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

  const ec = (student.enrolledCourses || []).find(e => e.courseId === courseId);
  if (!ec) return res.status(404).json({ success: false, message: 'Course enrollment not found' });

  if (remarks !== undefined) ec.mentorRemarks = remarks;
  if (attendanceRate !== undefined) ec.attendanceRate = attendanceRate;
  if (milestoneApproved) {
    ec.milestoneApproved = true;
    ec.milestoneApprovedAt = new Date().toISOString();
  }

  writeData(db);
  res.json({ success: true, enrollment: ec });
});

// Get Trainer Live Sessions
app.get('/api/trainer/:id/sessions', (req, res) => {
  const db = readData();
  const sessions = (db.liveSessions || []).filter(s => s.trainerId === req.params.id);
  res.json(sessions);
});

// Schedule New Live Session
app.post('/api/trainer/:id/sessions', (req, res) => {
  const db = readData();
  const trainer = (db.trainers || []).find(t => t.id === req.params.id);
  if (!trainer) return res.status(404).json({ success: false, message: 'Trainer not found' });

  const { title, courseId, date, time, platform, meetingUrl, agenda } = req.body;
  if (!title || !meetingUrl) {
    return res.status(400).json({ success: false, message: 'Session title and meeting link are required' });
  }

  const course = (db.courses || []).find(c => c.id === courseId);

  const newSession = {
    id: `ses-${Date.now()}`,
    trainerId: trainer.id,
    trainerName: trainer.name,
    courseId: courseId || null,
    courseCode: course ? course.code : 'CHS-LIVE',
    courseTitle: course ? course.title : 'General Academic Masterclass',
    title: title.trim(),
    date: date || new Date().toISOString().split('T')[0],
    time: time || '18:00 - 19:30 IST',
    platform: platform || 'CHS Virtual Classroom',
    meetingUrl: meetingUrl.trim(),
    status: 'Scheduled',
    agenda: agenda || 'Interactive live session and code review.',
    attendeeCount: course?.enrolledCount || 80
  };

  if (!db.liveSessions) db.liveSessions = [];
  db.liveSessions.unshift(newSession);
  writeData(db);
  res.status(201).json({ success: true, session: newSession });
});

// Update Live Session
app.put('/api/trainer/sessions/:sessionId', (req, res) => {
  const db = readData();
  const session = (db.liveSessions || []).find(s => s.id === req.params.sessionId);
  if (!session) return res.status(404).json({ success: false, message: 'Session not found' });

  const { title, date, time, meetingUrl, platform, agenda, status } = req.body;
  if (title) session.title = title;
  if (date) session.date = date;
  if (time) session.time = time;
  if (meetingUrl) session.meetingUrl = meetingUrl;
  if (platform) session.platform = platform;
  if (agenda) session.agenda = agenda;
  if (status) session.status = status;

  writeData(db);
  res.json({ success: true, session });
});

// Delete Live Session
app.delete('/api/trainer/sessions/:sessionId', (req, res) => {
  const db = readData();
  const prevLen = (db.liveSessions || []).length;
  db.liveSessions = (db.liveSessions || []).filter(s => s.id !== req.params.sessionId);
  if (db.liveSessions.length === prevLen) {
    return res.status(404).json({ success: false, message: 'Session not found' });
  }
  writeData(db);
  res.json({ success: true, message: 'Session removed' });
});

// Update Trainer Persistent Meeting Link
app.put('/api/trainer/:id/meeting-link', (req, res) => {
  const db = readData();
  const trainer = (db.trainers || []).find(t => t.id === req.params.id);
  if (!trainer) return res.status(404).json({ success: false, message: 'Trainer not found' });

  const { meetingLink } = req.body;
  if (!meetingLink) {
    return res.status(400).json({ success: false, message: 'Meeting link cannot be empty' });
  }

  trainer.meetingLink = meetingLink.trim();
  writeData(db);
  res.json({ success: true, meetingLink: trainer.meetingLink });
});

// Update Trainer Own Profile Details
app.put('/api/trainer/:id/profile', (req, res) => {
  const db = readData();
  const trainer = (db.trainers || []).find(t => t.id === req.params.id);
  if (!trainer) return res.status(404).json({ success: false, message: 'Trainer not found' });

  const { name, phone, domain, role, experience, dob, address, meetingLink, image, classesCompleted, daysLeft, timings } = req.body;
  if (name !== undefined && String(name).trim()) trainer.name = String(name).trim();
  if (phone !== undefined) trainer.phone = String(phone).trim();
  if (domain !== undefined && String(domain).trim()) trainer.domain = String(domain).trim();
  if (role !== undefined && String(role).trim()) trainer.role = String(role).trim();
  if (experience !== undefined) trainer.experience = String(experience).trim();
  if (dob !== undefined) trainer.dob = String(dob).trim();
  if (address !== undefined) trainer.address = String(address).trim();
  if (meetingLink !== undefined) trainer.meetingLink = String(meetingLink).trim();
  if (image !== undefined) trainer.image = image;
  if (classesCompleted !== undefined) trainer.classesCompleted = Number(classesCompleted);
  if (daysLeft !== undefined) trainer.daysLeft = Number(daysLeft);
  if (timings !== undefined) trainer.timings = String(timings).trim();

  writeData(db);
  res.json({ success: true, trainer, message: 'Profile updated successfully' });
});

// Get Trainer Messages sent to Super Admin
app.get('/api/trainer/:id/messages', (req, res) => {
  const db = readData();
  const messages = (db.trainerMessages || []).filter(m => m.trainerId === req.params.id);
  res.json(messages);
});

// Send Message from Trainer to Super Admin
app.post('/api/trainer/:id/messages', (req, res) => {
  const db = readData();
  const trainer = (db.trainers || []).find(t => t.id === req.params.id);
  if (!trainer) return res.status(404).json({ success: false, message: 'Trainer not found' });

  const { subject, category, priority, message } = req.body;
  if (!subject || !message) {
    return res.status(400).json({ success: false, message: 'Subject and message are required' });
  }

  const newMessage = {
    id: `tmsg-${Date.now()}`,
    trainerId: trainer.id,
    trainerName: trainer.name,
    trainerEmail: trainer.email,
    subject: subject.trim(),
    category: category || 'General Support',
    priority: priority || 'Normal',
    message: message.trim(),
    status: 'Pending',
    createdAt: new Date().toISOString(),
    reply: null,
    repliedAt: null
  };

  if (!db.trainerMessages) db.trainerMessages = [];
  db.trainerMessages.unshift(newMessage);
  writeData(db);
  res.status(201).json({ success: true, message: newMessage });
});

// Trainer Live Recorded Videos CRUD (stored in DB, supports up to 200 MB multipart upload)
const VIDEOS_UPLOAD_DIR = path.join(__dirname, 'uploads', 'videos');
const videoStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(VIDEOS_UPLOAD_DIR, { recursive: true });
    cb(null, VIDEOS_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').replace(/[^a-zA-Z0-9.]/g, '').slice(0, 10) || '.mp4';
    cb(null, `vid-${Date.now()}-${Math.floor(Math.random() * 1000)}${ext}`);
  }
});
const uploadTrainerVideo = multer({
  storage: videoStorage,
  limits: { fileSize: 200 * 1024 * 1024 }
});

app.get('/api/trainer/:id/videos', async (req, res) => {
  const db = readData();
  const videos = await resolveVideosPlaybackUrls((db.trainerVideos || []).filter(v => v.trainerId === req.params.id));
  res.json(videos);
});

app.post('/api/trainer/:id/videos/upload-url', async (req, res) => {
  const db = readData();
  const trainer = (db.trainers || []).find(t => t.id === req.params.id);
  if (!trainer) return res.status(404).json({ success: false, message: 'Trainer not found' });

  if (!isR2Configured()) {
    return res.json({ success: true, configured: false });
  }

  try {
    const { fileName, contentType } = req.body || {};
    const signed = await createR2UploadUrl({
      trainerId: trainer.id,
      fileName,
      contentType
    });
    return res.json({ success: true, configured: true, ...signed });
  } catch (err) {
    console.error('[R2] Error creating upload URL:', err);
    return res.status(500).json({ success: false, message: 'Failed to create Cloudflare R2 upload URL.' });
  }
});

app.post('/api/trainer/:id/videos', (req, res) => {
  uploadTrainerVideo.single('videoFile')(req, res, (uploadErr) => {
    if (uploadErr) {
      const msg = uploadErr.code === 'LIMIT_FILE_SIZE'
        ? 'Video file exceeds the 200 MB limit.'
        : uploadErr.message || 'Video upload failed.';
      return res.status(400).json({ success: false, message: msg });
    }

    const db = readData();
    const trainer = (db.trainers || []).find(t => t.id === req.params.id);
    if (!trainer) return res.status(404).json({ success: false, message: 'Trainer not found' });

    const { title, courseId, courseTitle, moduleId, moduleTitle, videoUrl, videoData, r2Key, fileName, date, duration, description } = req.body || {};
    if (!title || (!videoUrl && !videoData && !req.file && !r2Key)) {
      return res.status(400).json({ success: false, message: 'Video title and either a Video URL or Video File are required' });
    }

    const videoId = `vid-${Date.now()}`;
    let resolvedVideoUrl = String(videoUrl || '').trim();
    let storedFileName = null;
    let resolvedFileName = fileName || null;

    if (req.file) {
      storedFileName = req.file.filename;
      resolvedFileName = req.file.originalname || storedFileName;
      const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
      const host = req.get('host');
      resolvedVideoUrl = `${proto}://${host}/uploads/videos/${storedFileName}`;
    } else if (typeof videoData === 'string' && videoData.startsWith('data:video/')) {
      if (videoData.length <= 900000) {
        resolvedVideoUrl = videoData;
      } else {
        const match = videoData.match(/^data:video\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
        if (!match) {
          return res.status(400).json({ success: false, message: 'Invalid video file format' });
        }
        const ext = match[1].replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'mp4';
        fs.mkdirSync(VIDEOS_UPLOAD_DIR, { recursive: true });
        storedFileName = `${videoId}.${ext}`;
        fs.writeFileSync(path.join(VIDEOS_UPLOAD_DIR, storedFileName), Buffer.from(match[2], 'base64'));
        const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
        const host = req.get('host');
        resolvedVideoUrl = `${proto}://${host}/uploads/videos/${storedFileName}`;
      }
    }

    const course = (db.courses || []).find(c => c.id === courseId);
    const newVideo = {
      id: videoId,
      trainerId: trainer.id,
      trainerName: trainer.name,
      courseId: courseId || null,
      courseTitle: courseTitle || (course ? course.title : trainer.domain || 'Live Session Recording'),
      moduleId: moduleId || null,
      moduleTitle: moduleTitle || '',
      title: String(title).trim(),
      videoUrl: resolvedVideoUrl,
      r2Key: r2Key || null,
      storageProvider: r2Key ? 'cloudflare-r2' : (req.file || videoData ? 'server' : 'external-url'),
      fileName: resolvedFileName,
      storedFileName,
      isUploadedFile: Boolean(req.file || videoData || r2Key),
      date: date || new Date().toISOString().split('T')[0],
      duration: duration || '60 mins',
      description: (description || '').trim(),
      createdAt: new Date().toISOString()
    };

    if (!db.trainerVideos) db.trainerVideos = [];
    db.trainerVideos.unshift(newVideo);
    writeData(db);
    res.status(201).json({ success: true, video: newVideo });
  });
});

app.delete('/api/trainer/videos/:videoId', async (req, res) => {
  const db = readData();
  const target = (db.trainerVideos || []).find(v => v.id === req.params.videoId);
  if (!target) {
    return res.status(404).json({ success: false, message: 'Recorded video not found' });
  }
  if (target.r2Key) {
    await deleteR2Object(target.r2Key);
  }
  if (target.storedFileName) {
    const filePath = path.join(__dirname, 'uploads', 'videos', target.storedFileName);
    if (fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); } catch {}
    }
  }
  db.trainerVideos = (db.trainerVideos || []).filter(v => v.id !== req.params.videoId);
  writeData(db);
  res.json({ success: true, message: 'Recorded video removed' });
});

app.get('/api/superadmin/trainer-videos', async (req, res) => {
  const db = readData();
  const videos = await resolveVideosPlaybackUrls(db.trainerVideos || []);
  res.json(videos);
});

// ==========================================
// SUPER ADMIN - TRAINER MESSAGES MANAGEMENT
// ==========================================

// Super Admin gets all messages from trainers
app.get('/api/superadmin/trainer-messages', (req, res) => {
  const db = readData();
  res.json(db.trainerMessages || []);
});

// Super Admin replies to a trainer message
app.post('/api/superadmin/trainer-messages/:id/reply', (req, res) => {
  const db = readData();
  const msg = (db.trainerMessages || []).find(m => m.id === req.params.id);
  if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });

  const { reply, status } = req.body;
  if (!reply) return res.status(400).json({ success: false, message: 'Reply content is required' });

  msg.reply = reply.trim();
  msg.repliedAt = new Date().toISOString();
  msg.status = status || 'Resolved';

  writeData(db);
  res.json({ success: true, message: msg });
});

// ==========================================
// WEBSITE CONTROL / CMS CONFIGURATION
// ==========================================

const DEFAULT_WEBSITE_CONFIG = {
  brandName: 'Code:HiveS',
  splashHeading: 'Welcome to Your Future – Learn Today, Lead Tomorrow!',
  navCtaLinkText: 'Explore Courses',
  navCtaButtonText: 'Apply 2026 Cohort →',
  heroBadge: '2026 CERTIFICATION & INTERNSHIP COHORT',
  heroTitle: 'Turn Ideas Into Impact with Certified Skills & Real Internships.',
  heroPrimaryBtn: 'Start Your Application →',
  heroSecondaryBtn: 'Browse Certified Courses',
  heroStats: [
    { value: '100%', label: 'Internship Track Placement' },
    { value: '12,400+', label: 'Certified Student Alumni' },
    { value: '94%', label: 'Hiring Partner Satisfaction' }
  ],
  journeyEyebrow: 'Campus to Career Gateway',
  journeyHeading: 'Walk in as a Student. Step Out as an Industry-Ready Pro.',
  journeySteps: [
    {
      step: '01 · Start Internship',
      title: 'Step Through the Door Into a Live Internship',
      description: 'Join agile engineering or design squads, ship production features for partner teams, and graduate with verifiable work experience.',
      highlights: 'Guaranteed 6–8 week mentored internship, Official internship completion letter, Direct referrals to 60+ hiring partners'
    },
    {
      step: '02 · Get Certified',
      title: 'Earn Your Verified Code:HiveS Credential',
      description: 'Pass real-world code reviews and capstone evaluations to unlock your tamper-evident certification backed by measurable project proof.',
      highlights: 'Unique employer-verifiable credential ID, Mentor-signed skill & project evaluation, LinkedIn-ready digital badge & transcript'
    },
    {
      step: '03 · Learn & Build',
      title: 'Master Industry-First Curriculum',
      description: 'Learn React, AI, Cloud, or Product Design through live mentor-led sprints—not passive recorded lectures. Build production habits from day one.',
      highlights: 'Live weekly coding & design sprints, Real Git workflows and peer code reviews, Portfolio-grade capstone projects'
    }
  ],
  coursesEyebrow: 'Verified Certification Tracks',
  coursesHeading: 'Certification Courses Built Around Real Internships',
  coursesSubtitle: 'Every track combines structured technical mastery with a guaranteed mentored internship—so your resume shows both verified credentials and real production output.',
  coursesList: [
    { title: 'Full-Stack React & TypeScript Engineering', skills: 'React 19, TypeScript, Node.js, PostgreSQL', duration: '12 Weeks · 8-Week Live Internship', buttonText: 'Enroll & Claim Internship' },
    { title: 'Applied AI, Python & Data Analytics', skills: 'Python, PyTorch, SQL, LLM Workflows', duration: '10 Weeks · 8-Week Live Internship', buttonText: 'Enroll & Claim Internship' },
    { title: 'UI/UX Product Design & Brand Strategy', skills: 'Figma, Design Systems, UX Research, Prototyping', duration: '8 Weeks · 6-Week Studio Internship', buttonText: 'Enroll & Claim Internship' },
    { title: 'Cloud Architecture & DevOps Automation', skills: 'Docker, Kubernetes, Terraform, CI/CD', duration: '10 Weeks · 8-Week Live Internship', buttonText: 'Enroll & Claim Internship' }
  ],
  coursesAsideTitle: 'The Verified Advantage',
  coursesAsideDesc: "Employers don't just want course completions—they want proof you can collaborate in a real workspace.",
  coursesAsideBullets: 'Weekly agile standups & Git PRs, Official Internship Completion Letter, Verified Code:HiveS Digital Badge',
  coursesAsideBtn: 'Reserve Your Seat',
  internshipsEyebrow: 'Student Internship Ecosystem',
  internshipsHeading: "Don't Just Learn—Lead, Ship, and Get Hired",
  internshipsBtn: 'Apply for 2026 Internship Cohort',
  internshipCards: [
    { tag: 'Career Differentiation', title: 'Stand Out From the Crowd', description: 'Thousands of graduates hold generic degrees.', bullets: 'Production GitHub contributions, Verified technical assessment' },
    { tag: 'Capstone Leadership', title: 'Lead Agile Student Squads', description: 'Go beyond solo coding. Rotate as sprint lead and conduct peer code reviews.', bullets: 'Cross-functional team sprints, Executive Demo Day pitch' },
    { tag: '2026 Intake Open', title: 'Your 2026 Career Runway', description: 'Join our upcoming 2026 cohorts with flexible evening schedules.', bullets: 'Spring, Summer & Fall cohorts, Pre-placement offer pathways' }
  ],
  mentorshipEyebrow: 'Live Industry Mentorship',
  mentorshipHeading: 'Guided by Practitioners Who Actually Build & Hire',
  mentorshipPillars: [
    { title: 'Weekly Live Panel Reviews', description: 'Present your sprint progress directly to senior engineers and hiring leads in small-group critique sessions.' },
    { title: '1-on-1 Architecture & Portfolio Audits', description: 'Get line-by-line feedback on your React components, APIs, or Figma systems so your work meets production standards.' },
    { title: 'Mock Interviews & Hiring Referrals', description: 'Graduate with resume workshops, technical interview prep, and direct introductions to our partner network.' }
  ],
  certEyebrow: 'Employer-Verified Credentials',
  certHeading: 'A Certificate Backed by Real Internship Proof',
  certDesc: 'Every Code:HiveS credential includes a unique verification URL, capstone repository links, and an official internship experience letter signed by your project mentor.',
  certBtnPrimary: 'Earn Your Certification',
  certBtnSecondary: 'Compare Tracks',
  certSampleId: 'CHS-2026-8841',
  certSampleTitle: 'Certificate of Mastery & Internship',
  certSampleTrack: 'Full-Stack React & TypeScript',
  certSampleDesc: 'Awarded upon completing 12 weeks of technical training and an 8-week mentored production internship with verified capstone deployment.',
  certSampleStatus: 'Verified',
  certSampleCohort: '2026',
  testimonialsEyebrow: 'Student Outcomes',
  testimonialsHeading: 'From First Commit to Full-Time Offer',
  testimonialsSubtitle: 'Hear from students who turned their Code:HiveS certification and internship into careers at fast-growing tech teams.',
  testimonialsList: [
    { name: 'Aarav Mehta', role: 'Frontend Engineer Intern -> Full-Time · FinStack Labs', track: 'Full-Stack React & TypeScript', quote: 'The 8-week internship after certification made all the difference. I walked into interviews with real production PRs and a verified Code:HiveS credential.' },
    { name: 'Sneha Nair', role: 'Product Designer · PixelCraft Studio', track: 'UI/UX Product Design & Brand Strategy', quote: 'Code:HiveS turned my class projects into a real client-ready portfolio. My mentor reviewed every component and helped me land my first offer.' },
    { name: 'Marcus Vance', role: 'Associate Cloud Engineer · Nimbus Systems', track: 'Cloud Architecture & DevOps', quote: 'Instead of watching endless videos, we deployed live services in teams. Standing out in technical rounds was effortless.' }
  ],
  faqEyebrow: 'Got Questions?',
  faqHeading: 'Frequently Asked Questions',
  faqList: [
    { q: 'Are internships guaranteed for every certified student?', a: 'Yes. Every student who completes their certification coursework and passes the capstone evaluation is placed into a 6-to-8 week mentored internship track with our partner startups or studio teams.' },
    { q: 'Are the Code:HiveS certifications verifiable by employers?', a: 'Every graduate receives a tamper-evident digital certificate with a unique verification ID, project portfolio link, and mentor endorsement letter.' },
    { q: 'Can college students join alongside their university classes?', a: 'Yes! Live mentorship sessions and sprint reviews are scheduled on evenings and weekends, with flexible asynchronous labs so you can balance university exams.' },
    { q: 'Do internships offer stipends or remote flexibility?', a: 'All internship tracks are 100% remote-friendly (with optional hybrid hubs) and top-performing interns qualify for monthly stipends and pre-placement full-time offers.' }
  ],
  chatbotGreeting: "Hi! I'm CHS BOT. Need help?",
  footerDescription: 'Empowering students to turn classroom knowledge into verified certifications, real-world internships, and high-growth tech careers.',
  footerCtaText: 'Applications for the 2026 internship-backed cohorts are now open.',
  footerCtaBtn: 'Apply Now',
  footerCopyright: '© 2026 Code:HiveS Academy. All rights reserved.',
  footerTagline: 'Certified Courses · Student Internships · Career Launchpad',
  updatedAt: new Date().toISOString()
};

app.get('/api/website-config', (req, res) => {
  const db = readData();
  const config = { ...DEFAULT_WEBSITE_CONFIG, ...(db.websiteConfig || {}) };
  res.json({ success: true, websiteConfig: config });
});

app.put('/api/superadmin/website-config', (req, res) => {
  const db = readData();
  const current = { ...DEFAULT_WEBSITE_CONFIG, ...(db.websiteConfig || {}) };
  db.websiteConfig = {
    ...current,
    ...(req.body || {}),
    updatedAt: new Date().toISOString()
  };
  writeData(db);
  res.json({ success: true, websiteConfig: db.websiteConfig, message: 'Website configuration updated successfully' });
});

// Start server after loading Firestore state
async function startServer() {
  const localFallback = readJsonFile();
  memoryCache = await loadOrSeedFirestore(localFallback);
  if (memoryCache) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(memoryCache, null, 2), 'utf-8');
  }
  app.listen(PORT, () => {
    const fsStatus = getFirestoreStatus();
    console.log(`CHS Technologies Central Server running on http://localhost:${PORT}`);
    console.log(`Firestore: ${fsStatus.reason}`);
  });
}

startServer();
