export function saveUserAuth(auth) {
  try { localStorage.setItem('auth_user', JSON.stringify(auth)); } catch {}
}

export function loadUserAuth() {
  try {
    const raw = localStorage.getItem('auth_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearUserAuth() {
  try {
    localStorage.removeItem('auth_user');
  } catch {}
}

export function saveLocalProgress(difficulty, highestLevelCompleted, totalScore) {
  try { localStorage.setItem(`progress_${difficulty}`, String(highestLevelCompleted)); } catch {}
  try { localStorage.setItem(`score_${difficulty}`, String(totalScore)); } catch {}
}

export function loadLocalProgress(difficulty) {
  try { return parseInt(localStorage.getItem(`progress_${difficulty}`) || '0', 10); } catch { return 0; }
}


