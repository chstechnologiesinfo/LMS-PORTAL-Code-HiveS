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

export function addTrainerVideo(trainerId, payload, onProgress) {
  const isFormData = payload instanceof FormData;
  if (!isFormData) {
    return fetch(`${API_BASE}/trainer/${trainerId}/videos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then((res) => res.json());
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}/trainer/${trainerId}/videos`);
    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && typeof onProgress === 'function') {
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    });
    xhr.onload = () => {
      try {
        resolve(JSON.parse(xhr.responseText || '{}'));
      } catch {
        reject(new Error('Invalid server response'));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading video.'));
    xhr.send(payload);
  });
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
