// =============================================
//  NASO — Permission Setup JS
// =============================================

const permissionMessage = document.getElementById('permissionMessage');
const cameraBtn = document.getElementById('cameraOption');
const audioBtn = document.getElementById('audioOption');
const skipBtn = document.getElementById('skipOption');

function showPermissionMessage(text, type = 'success') {
  permissionMessage.textContent = text;
  permissionMessage.className = `auth-message ${type}`;
}

async function requestMedia(constraints, successText) {
  try {
    await navigator.mediaDevices.getUserMedia(constraints);
    localStorage.setItem('naso_permission', JSON.stringify({ type: constraints.video ? 'camera' : 'audio', granted: true }));
    showPermissionMessage(successText, 'success');
    setTimeout(() => { window.location.href = 'dashboard.html'; }, 900);
  } catch (error) {
    showPermissionMessage('Permission denied. Please allow access and try again.', 'error');
    console.error('Permission error', error);
  }
}

if (cameraBtn) {
  cameraBtn.addEventListener('click', (e) => {
    e.preventDefault();
    requestMedia({ video: true }, 'Camera permission granted. Redirecting to dashboard...');
  });
}

if (audioBtn) {
  audioBtn.addEventListener('click', (e) => {
    e.preventDefault();
    requestMedia({ audio: true }, 'Microphone permission granted. Redirecting to dashboard...');
  });
}

if (skipBtn) {
  skipBtn.addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.setItem('naso_permission', JSON.stringify({ type: 'none', granted: false }));
    window.location.href = 'dashboard.html';
  });
}
