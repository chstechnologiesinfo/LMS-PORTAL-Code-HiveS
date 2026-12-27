const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD
    ? 'https://code-hives-portal-api.onrender.com/api'
    : 'http://localhost:5000/api');

export async function fetchHealth() {
  try {
    const res = await fetch(`${API_BASE}/health`);
    return res.ok;
  } catch {
    return false;
  }
}

export async function getPortalStatus() {
  try {
    const res = await fetch(`${API_BASE}/portal-status`);
    return res.json();
  } catch {
    return { success: false, studentPortalLocked: true };
  }
}

export async function login(email, password, role) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, role })
  });
  return res.json();
}

export async function requestStudentOtp(email) {
  const res = await fetch(`${API_BASE}/student/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: (email || '').trim() })
  });
  return res.json();
}

export async function resetStudentPassword(email, otp, newPassword) {
  const res = await fetch(`${API_BASE}/student/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: (email || '').trim(), otp: otp.trim(), newPassword })
  });
  return res.json();
}

export async function getStudentDashboard(studentId) {
  const res = await fetch(`${API_BASE}/student/dashboard/${studentId}`);
  return res.json();
}

export async function getStudentLearning(studentId) {
  const res = await fetch(`${API_BASE}/student/my-learning/${studentId}`);
  return res.json();
}

export async function completeModule(studentId, courseId, moduleId) {
  const res = await fetch(`${API_BASE}/student/courses/${courseId}/complete-module`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, moduleId })
  });
  return res.json();
}

export async function markRecordedVideoComplete(studentId, videoId, courseId) {
  const res = await fetch(`${API_BASE}/student/videos/${videoId}/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, courseId })
  });
  return res.json();
}

export async function getAllCourses() {
  const res = await fetch(`${API_BASE}/courses`);
  return res.json();
}

export async function enrollInCourse(studentId, courseId) {
  const res = await fetch(`${API_BASE}/student/explore-courses/enroll`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, courseId })
  });
  return res.json();
}

export async function getStudentCertificates(studentId) {
  const res = await fetch(`${API_BASE}/student/certificates/${studentId}`);
  return res.json();
}

export async function requestCertificate(studentId, courseId) {
  const res = await fetch(`${API_BASE}/student/request-certificate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, courseId })
  });
  return res.json();
}

export async function generateAIResume(payload) {
  const res = await fetch(`${API_BASE}/student/ai/generate-resume`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function generateAILinkedIn(payload) {
  const res = await fetch(`${API_BASE}/student/ai/generate-linkedin`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function generateAIPortfolio(payload) {
  const res = await fetch(`${API_BASE}/student/ai/generate-portfolio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function submitContactQuery(payload) {
  const res = await fetch(`${API_BASE}/student/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}

export async function getContactQueries(studentId) {
  const res = await fetch(`${API_BASE}/student/contact/${studentId}`);
  return res.json();
}

export async function requestPlacementUnlock(studentId, reason) {
  const res = await fetch(`${API_BASE}/student/request-placement-unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, reason })
  });
  return res.json();
}
