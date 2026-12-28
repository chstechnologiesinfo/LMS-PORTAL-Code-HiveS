const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD
    ? 'https://code-hives-portal-api.onrender.com/api'
    : 'http://localhost:5000/api');

export async function loginSuperAdmin(email, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), password, role: 'superadmin' })
  });
  return res.json();
}

export async function requestSuperAdminOtp(email) {
  const res = await fetch(`${API_BASE}/superadmin/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: (email || '').trim() })
  });
  return res.json();
}

export async function resetSuperAdminPassword(otp, newPassword) {
  const res = await fetch(`${API_BASE}/superadmin/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ otp: otp.trim(), newPassword })
  });
  return res.json();
}

export async function fetchHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

export async function getSuperAdminDashboard() {
  const res = await fetch(`${API_BASE}/superadmin/dashboard`);
  return res.json();
}

export async function getAllAdmins() {
  const res = await fetch(`${API_BASE}/admins`);
  return res.json();
}

export async function createAdmin(payload) {
  const res = await fetch(`${API_BASE}/admins`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function updateAdmin(id, payload) {
  const res = await fetch(`${API_BASE}/admins/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function deleteAdmin(id) {
  const res = await fetch(`${API_BASE}/admins/${id}`, {
    method: 'DELETE'
  });
  return res.json();
}

export async function getSuperAdminCertifications() {
  const res = await fetch(`${API_BASE}/superadmin/certifications`);
  return res.json();
}

export async function issueCertificate(certId, remarks) {
  const res = await fetch(`${API_BASE}/superadmin/certifications/${certId}/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ remarks })
  });
  return res.json();
}

export async function collectStudentPayment(studentId, method) {
  const res = await fetch(`${API_BASE}/superadmin/students/${studentId}/collect-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ method })
  });
  return res.json();
}

export async function sendCertificateViaEmail(payload) {
  const res = await fetch(`${API_BASE}/superadmin/certifications/send-email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function getPaymentStructures() {
  const res = await fetch(`${API_BASE}/superadmin/payments`);
  return res.json();
}

export async function updateCoursePricing(courseId, pricing) {
  const res = await fetch(`${API_BASE}/superadmin/courses/${courseId}/pricing`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pricing)
  });
  return res.json();
}

export async function updateCourse(courseId, payload) {
  const res = await fetch(`${API_BASE}/superadmin/courses/${courseId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function deleteCourse(courseId) {
  const res = await fetch(`${API_BASE}/superadmin/courses/${courseId}`, {
    method: 'DELETE'
  });
  return res.json();
}

export async function createCourse(payload) {
  const res = await fetch(`${API_BASE}/superadmin/courses`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function payTrainerSalary(trainerId, amount) {
  const res = await fetch(`${API_BASE}/superadmin/trainers/${trainerId}/pay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount })
  });
  return res.json();
}

export async function getAllTrainers() {
  const res = await fetch(`${API_BASE}/superadmin/trainers`);
  return res.json();
}

export async function createTrainer(payload) {
  const res = await fetch(`${API_BASE}/superadmin/trainers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function updateTrainer(id, payload) {
  const res = await fetch(`${API_BASE}/superadmin/trainers/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function deleteTrainer(id) {
  const res = await fetch(`${API_BASE}/superadmin/trainers/${id}`, {
    method: 'DELETE'
  });
  return res.json();
}

export async function updateSuperAdminProfile(payload) {
  const res = await fetch(`${API_BASE}/superadmin/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function changeSuperAdminPassword(payload) {
  const res = await fetch(`${API_BASE}/superadmin/password`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function getAllStudents() {
  const res = await fetch(`${API_BASE}/superadmin/students`);
  return res.json();
}

export async function createStudent(payload) {
  const res = await fetch(`${API_BASE}/superadmin/students`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function updateStudent(id, payload) {
  const res = await fetch(`${API_BASE}/superadmin/students/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function deleteStudent(id) {
  const res = await fetch(`${API_BASE}/superadmin/students/${id}`, {
    method: 'DELETE'
  });
  return res.json();
}

export async function enrollStudentInCourse(studentId, courseId) {
  const res = await fetch(`${API_BASE}/superadmin/students/${studentId}/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ courseId })
  });
  return res.json();
}

export async function unenrollStudentFromCourse(studentId, courseId) {
  const res = await fetch(`${API_BASE}/superadmin/students/${studentId}/courses/${courseId}`, {
    method: 'DELETE'
  });
  return res.json();
}

export async function togglePlacementUnlock(studentId, unlocked, unlockedBy = 'Admin') {
  const res = await fetch(`${API_BASE}/admin/students/${studentId}/toggle-placement-unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ unlocked, unlockedBy })
  });
  return res.json();
}

export async function getTrainerMessages() {
  const res = await fetch(`${API_BASE}/superadmin/trainer-messages`);
  return res.json();
}

export async function getSuperAdminTrainerVideos() {
  const res = await fetch(`${API_BASE}/superadmin/trainer-videos`);
  return res.json();
}

export async function deleteTrainerVideo(videoId) {
  const res = await fetch(`${API_BASE}/trainer/videos/${videoId}`, {
    method: 'DELETE'
  });
  return res.json();
}

export async function replyTrainerMessage(messageId, reply, status = 'Resolved') {
  const res = await fetch(`${API_BASE}/superadmin/trainer-messages/${messageId}/reply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reply, status })
  });
  return res.json();
}

export async function getWebsiteConfig() {
  const res = await fetch(`${API_BASE}/website-config`);
  return res.json();
}

export async function updateWebsiteConfig(payload) {
  const res = await fetch(`${API_BASE}/superadmin/website-config`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function getPortalStatus() {
  const res = await fetch(`${API_BASE}/portal-status`);
  return res.json();
}

export async function updatePortalStatus(studentPortalLocked) {
  const res = await fetch(`${API_BASE}/superadmin/portal-status`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentPortalLocked })
  });
  return res.json();
}
