const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD
    ? 'https://code-hives-portal-api.onrender.com/api'
    : 'http://localhost:5000/api');

export async function login(emailOrId, password) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: emailOrId, password, role: 'trainer' })
  });
  return res.json();
}

export async function requestTrainerOtp(emailOrId) {
  const res = await fetch(`${API_BASE}/trainer/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: (emailOrId || '').trim() })
  });
  return res.json();
}

export async function resetTrainerPassword(emailOrId, otp, newPassword) {
  const res = await fetch(`${API_BASE}/trainer/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: (emailOrId || '').trim(), otp: otp.trim(), newPassword })
  });
  return res.json();
}

export async function getTrainerDashboard(trainerId) {
  const res = await fetch(`${API_BASE}/trainer/${trainerId}/dashboard`);
  return res.json();
}

export async function getTrainerVideos(trainerId) {
  const res = await fetch(`${API_BASE}/trainer/${trainerId}/videos`);
  return res.json();
}

export async function addTrainerVideo(trainerId, payload) {
  const isFormData = payload instanceof FormData;
  const res = await fetch(`${API_BASE}/trainer/${trainerId}/videos`, {
    method: 'POST',
    headers: isFormData ? undefined : { 'Content-Type': 'application/json' },
    body: isFormData ? payload : JSON.stringify(payload)
  });
  return res.json();
}

export async function deleteTrainerVideo(videoId) {
  const res = await fetch(`${API_BASE}/trainer/videos/${videoId}`, {
    method: 'DELETE'
  });
  return res.json();
}

export async function getTrainerMessages(trainerId) {
  const res = await fetch(`${API_BASE}/trainer/${trainerId}/messages`);
  return res.json();
}

export async function sendTrainerMessage(trainerId, payload) {
  const res = await fetch(`${API_BASE}/trainer/${trainerId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  return res.json();
}
