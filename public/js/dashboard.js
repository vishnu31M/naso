// =============================================
//  NASO — Dashboard JS
// =============================================

// ---- Load User Data ----
const userData = JSON.parse(localStorage.getItem('naso_user') || '{}');

if (!userData.email) {
  // Not logged in
  window.location.href = 'login.html';
}

const userName = userData.firstName || userData.name || 'User';
const userEmail = userData.email || '';

document.getElementById('greetName').textContent = userName;
document.getElementById('userName').textContent = `${userData.firstName || ''} ${userData.lastName || ''}`.trim() || userName;
document.getElementById('userEmail').textContent = userEmail;
document.getElementById('userAvatar').textContent = (userName[0] || 'U').toUpperCase();

// ---- Date ----
const dateEl = document.getElementById('dashDate');
const now = new Date();
dateEl.textContent = now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

// ---- Greeting ----
const hour = now.getHours();
const greetEl = document.getElementById('greetName').parentElement;
const greetText = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
const greetSpan = document.getElementById('greetName');
greetEl.childNodes[0].textContent = `${greetText}, `;

// ---- Live Waveform ----
const dashWaveLine = document.getElementById('dashWaveLine');
let dashPhase = 0;

function genWave(phase, w = 600, h = 100, pts = 120) {
  let arr = [];
  for (let i = 0; i <= pts; i++) {
    const x = (i / pts) * w;
    const y = (h / 2)
      + Math.sin((i / pts) * Math.PI * 6 + phase) * 22
      + Math.sin((i / pts) * Math.PI * 11 + phase * 1.4) * 8
      + Math.sin((i / pts) * Math.PI * 2.5 + phase * 0.6) * 12;
    arr.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return arr.join(' ');
}

function animateDashWave() {
  dashPhase += 0.055;
  if (dashWaveLine) dashWaveLine.setAttribute('points', genWave(dashPhase));
  requestAnimationFrame(animateDashWave);
}
animateDashWave();

// ---- Camera / Microphone Monitor ----
const monitorVideo = document.getElementById('monitorVideo');
const startCameraBtn = document.getElementById('startCameraBtn');
const enableSleepBtn = document.getElementById('enableSleepBtn');
const closeWarningBtn = document.getElementById('closeWarningBtn');
const warningOverlay = document.getElementById('globalWarningOverlay');
const deviceButtons = document.querySelectorAll('.device-toggle');
const cameraStatus = document.getElementById('cameraStatus');
const mouthStatus = document.getElementById('mouthStatus');
const sleepStatus = document.getElementById('sleepStatus');
const monitorAlert = document.getElementById('monitorAlert');
const sleepAudioToggle = document.getElementById('sleepAudioToggle');
const autoSleepToggle = document.getElementById('autoSleepToggle');
const videoHint = document.getElementById('videoHint');

let currentDevice = 'laptop';
let cameraStream = null;
let audioStream = null;
let mouthOpenSeconds = 0;
let sleepModeEnabled = false;
let sleepAudioEnabled = false;
let monitorInterval = null;
let buzzOscillator = null;
let audioContext = null;
let audioAnalyser = null;
let audioDataArray = null;
let warningOpen = false;

function updateMonitorStatus({ camera = null, mouth = null, sleep = null, alert = null }) {
  if (camera !== null) cameraStatus.textContent = camera;
  if (mouth !== null) mouthStatus.textContent = mouth;
  if (sleep !== null) sleepStatus.textContent = sleep;
  if (alert !== null) monitorAlert.textContent = alert;
}

const nasalScoreEl = document.getElementById('nasalScore');
const nasalTrendEl = document.getElementById('nasalTrend');
const breathRateEl = document.getElementById('breathRate');
const breathRangeEl = document.getElementById('breathRange');
const monitoredTimeEl = document.getElementById('monitoredTime');
const monitoredTrendEl = document.getElementById('monitoredTrend');
const alertsCountEl = document.getElementById('alertsCount');
const alertsTrendEl = document.getElementById('alertsTrend');
const analyticsLastUpdatedEl = document.getElementById('analyticsLastUpdated');
const analyticsMouthEventsEl = document.getElementById('analyticsMouthEvents');
const analyticsNasalPercentEl = document.getElementById('analyticsNasalPercent');
const analyticsStatusEl = document.getElementById('analyticsStatus');
const analyticsTimelineEl = document.getElementById('analyticsTimeline');
const sleepDurationEl = document.getElementById('sleepDuration');
const sleepOpenEventsEl = document.getElementById('sleepOpenEvents');
const sleepLastOpenEl = document.getElementById('sleepLastOpen');
const sleepQualityEl = document.getElementById('sleepQuality');
const sleepTimelineEl = document.getElementById('sleepTimeline');
const alertListEl = document.getElementById('alertList');
const notifyToggle = document.getElementById('notifyToggle');
const soundToggle = document.getElementById('soundToggle');
const autoNightToggle = document.getElementById('autoNightToggle');
const sensitivityRange = document.getElementById('sensitivityRange');
const sensitivityValue = document.getElementById('sensitivityValue');
const monitorModeRadios = document.querySelectorAll('input[name="monitorMode"]');
const navLinks = document.querySelectorAll('.sidebar-nav a');

const dashboardState = {
  nasalScore: 92,
  nasalDelta: 8,
  breathRate: 14,
  monitoredHours: 4.2,
  alertsToday: 0,
  alertAvg: 8,
  mouthEvents: 0,
  nasalPercent: 92,
  liveStatus: 'Nasal Breathing Detected',
  monitorMode: 'video',
  notifyEnabled: true,
  soundEnabled: true,
  autoNight: false,
  mouthThreshold: 20,
  analyticsTimeline: buildLiveTimeline(),
  sleepEvents: buildSleepEvents(),
  sleepDurationMinutes: 432,
  sleepDuration: '7h 12m',
  sleepQuality: 'Fair',
  lastUpdated: 'Just now',
  weeklyData: [
    { day: 'Mon', nasal: 65, mouth: 35 },
    { day: 'Tue', nasal: 72, mouth: 28 },
    { day: 'Wed', nasal: 60, mouth: 40 },
    { day: 'Thu', nasal: 80, mouth: 20 },
    { day: 'Fri', nasal: 88, mouth: 12 },
    { day: 'Sat', nasal: 91, mouth: 9 },
    { day: 'Today', nasal: 92, mouth: 8 }
  ]
};

dashboardState.mouthEvents = dashboardState.analyticsTimeline.filter(item => item.event.toLowerCase().includes('mouth')).length;
dashboardState.alertsToday = dashboardState.mouthEvents;

function formatTrend(value, prefix = '↑') {
  if (value >= 0) return `${prefix} ${value} ${prefix === '↑' ? 'more' : ''}`.trim();
  return `↓ ${Math.abs(value)} less than avg`;
}

function formatTime(date) {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  return `${hours}h ${mins}m`;
}

function buildLiveTimeline() {
  const now = new Date();
  return [
    { time: formatTime(new Date(now.getTime() - 4 * 60000)), event: 'Mouth breathing event detected' },
    { time: formatTime(new Date(now.getTime() - 11 * 60000)), event: 'Breathing normal' },
    { time: formatTime(new Date(now.getTime() - 18 * 60000)), event: 'Mouth opening detected' }
  ];
}

function buildSleepEvents() {
  const now = new Date();
  return [
    { time: formatTime(new Date(now.getTime() - 8 * 60000)), text: 'Mouth opening, 12 min' },
    { time: formatTime(new Date(now.getTime() - 26 * 60000)), text: 'Mouth opening, 4 min' },
    { time: formatTime(new Date(now.getTime() - 72 * 60000)), text: 'Nasal breathing restored' }
  ];
}

function updateDashboardCards() {
  if (nasalScoreEl) nasalScoreEl.textContent = dashboardState.nasalScore;
  if (nasalTrendEl) nasalTrendEl.textContent = `↑ +${dashboardState.nasalDelta}% vs yesterday`;
  if (breathRateEl) breathRateEl.textContent = dashboardState.breathRate;
  if (breathRangeEl) breathRangeEl.textContent = dashboardState.breathRate >= 12 && dashboardState.breathRate <= 18 ? 'Normal range' : 'Check breathing rate';
  if (monitoredTimeEl) monitoredTimeEl.textContent = dashboardState.monitoredHours.toFixed(1);
  if (monitoredTrendEl) monitoredTrendEl.textContent = dashboardState.monitoredHours >= 4 ? '↑ On track' : '↓ Add more monitoring';
  if (alertsCountEl) alertsCountEl.textContent = dashboardState.alertsToday;
  if (alertsTrendEl) {
    const diff = Math.max(0, dashboardState.alertAvg - dashboardState.alertsToday);
    alertsTrendEl.textContent = dashboardState.alertsToday <= dashboardState.alertAvg ? `↓ ${diff} less than avg` : `↑ ${dashboardState.alertsToday - dashboardState.alertAvg} above avg`;
    alertsTrendEl.className = dashboardState.alertsToday <= dashboardState.alertAvg ? 'score-trend down' : 'score-trend up';
  }
}

function renderAnalytics() {
  if (analyticsLastUpdatedEl) analyticsLastUpdatedEl.textContent = dashboardState.lastUpdated;
  if (analyticsMouthEventsEl) analyticsMouthEventsEl.textContent = dashboardState.mouthEvents;
  if (analyticsNasalPercentEl) analyticsNasalPercentEl.textContent = `${dashboardState.nasalPercent}%`;
  if (analyticsStatusEl) analyticsStatusEl.textContent = dashboardState.monitorMode === 'audio' ? 'Audio only' : dashboardState.monitorMode === 'hybrid' ? 'Hybrid' : 'Video live';
  if (analyticsTimelineEl) {
    analyticsTimelineEl.innerHTML = dashboardState.analyticsTimeline.slice(0, 5).map(item => `<div class="timeline-item">${item.time} — ${item.event}</div>`).join('');
  }
}

function renderSleepReports() {
  if (sleepDurationEl) sleepDurationEl.textContent = dashboardState.sleepDuration;
  if (sleepOpenEventsEl) sleepOpenEventsEl.textContent = dashboardState.sleepEvents.filter(e => e.text.includes('Mouth opening')).length;
  if (sleepLastOpenEl) {
    const lastOpen = dashboardState.sleepEvents.find(e => e.text.includes('Mouth opening')) || dashboardState.sleepEvents[0];
    sleepLastOpenEl.textContent = lastOpen ? lastOpen.time : 'N/A';
  }
  if (sleepQualityEl) sleepQualityEl.textContent = dashboardState.sleepQuality;
  if (sleepTimelineEl) {
    sleepTimelineEl.innerHTML = dashboardState.sleepEvents.map(event => `<div class="sleep-event">${event.time} — ${event.text}</div>`).join('');
  }
}

function renderWeeklyChart() {
  const chartBars = document.querySelectorAll('.bar-wrap');
  chartBars.forEach((wrapper, index) => {
    const data = dashboardState.weeklyData[index];
    if (!data) return;
    const nasalBar = wrapper.querySelector('.bar-dash.nasal');
    const mouthBar = wrapper.querySelector('.bar-dash.mouth');
    if (nasalBar) nasalBar.style.height = `${data.nasal}%`;
    if (mouthBar) mouthBar.style.height = `${data.mouth}%`;
    const label = wrapper.querySelector('.bar-label');
    if (label) label.textContent = data.day;
  });
}

function renderAlertList() {
  if (!alertListEl) return;
  alertListEl.innerHTML = dashboardState.analyticsTimeline.slice(0, 5).map(item => {
    const isWarning = item.event.toLowerCase().includes('mouth');
    return `<div class="alert-item"><span class="alert-icon ${isWarning ? 'warn' : 'good'}">${isWarning ? '⚠️' : '✅'}</span><div class="alert-info"><div class="alert-title">${item.event}</div><div class="alert-time">${item.time}</div></div></div>`;
  }).join('');
}

function addTimelineEvent(event) {
  dashboardState.analyticsTimeline.unshift({ time: formatTime(new Date()), event });
  if (dashboardState.analyticsTimeline.length > 7) dashboardState.analyticsTimeline.pop();
  dashboardState.mouthEvents = dashboardState.analyticsTimeline.filter(item => item.event.toLowerCase().includes('mouth')).length;
  dashboardState.alertsToday = dashboardState.mouthEvents;
  dashboardState.lastUpdated = 'Updated ' + formatTime(new Date());
  renderAnalytics();
  renderAlertList();
}

function addSleepEvent(text) {
  dashboardState.sleepEvents.unshift({ time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }), text });
  if (dashboardState.sleepEvents.length > 5) dashboardState.sleepEvents.pop();
  renderSleepReports();
}

function updateSettingsUI() {
  if (sensitivityValue) sensitivityValue.textContent = `${dashboardState.mouthThreshold}s`;
  monitorModeRadios.forEach(radio => radio.checked = radio.value === dashboardState.monitorMode);
}

function updateTimeLabels() {
  dashboardState.lastUpdated = 'Updated ' + new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  renderAnalytics();
}

function scheduleRealtimeUpdates() {
  setInterval(() => {
    if (monitorInterval) {
      dashboardState.monitoredHours = Math.min(8, dashboardState.monitoredHours + 0.05);
      dashboardState.breathRate = 13 + Math.floor(Math.random() * 6);
      dashboardState.nasalPercent = Math.max(88, Math.min(96, dashboardState.nasalPercent + (Math.random() > 0.5 ? 1 : -1)));
      dashboardState.nasalScore = dashboardState.nasalPercent;
      dashboardState.nasalDelta = Math.max(5, Math.min(12, dashboardState.nasalDelta + (Math.random() > 0.5 ? 1 : -1)));
      dashboardState.mouthEvents = dashboardState.analyticsTimeline.filter(item => item.event.toLowerCase().includes('mouth')).length;
      dashboardState.alertsToday = dashboardState.mouthEvents;
      dashboardState.sleepDurationMinutes = Math.min(480, dashboardState.sleepDurationMinutes + 1);
      dashboardState.sleepDuration = formatDuration(dashboardState.sleepDurationMinutes);
      dashboardState.lastUpdated = 'Updated ' + formatTime(new Date());
      if (Math.random() > 0.8) {
        addTimelineEvent('Mouth breathing event detected');
        addSleepEvent(`Mouth opening, ${2 + Math.floor(Math.random() * 5)} min`);
        if (dashboardState.soundEnabled) playBuzz();
      }
      dashboardState.weeklyData[6].nasal = Math.max(80, Math.min(96, dashboardState.nasalPercent));
      dashboardState.weeklyData[6].mouth = 100 - dashboardState.weeklyData[6].nasal;
      updateDashboardCards();
      renderAnalytics();
      renderSleepReports();
      renderWeeklyChart();
    }
  }, 8000);
}

function applyMonitorMode() {
  const hint = monitorVideo ? monitorVideo.parentElement.querySelector('.monitor-overlay') : null;
  if (dashboardState.monitorMode === 'audio') {
    if (hint) hint.textContent = 'Audio monitoring mode active. No camera preview is required.';
    updateMonitorStatus({ alert: 'Audio-only monitoring selected.' });
    if (liveStatus) {
      liveStatus.textContent = 'Audio-only monitoring ready';
      liveStatus.style.color = 'var(--teal)';
    }
  } else if (dashboardState.monitorMode === 'hybrid') {
    if (hint) hint.textContent = 'Hybrid mode active. Using both camera and microphone for better monitoring.';
    updateMonitorStatus({ alert: 'Hybrid monitoring selected.' });
    if (liveStatus) {
      liveStatus.textContent = 'Hybrid monitoring ready';
      liveStatus.style.color = 'var(--teal)';
    }
  } else {
    if (hint) hint.textContent = 'Camera preview is ready. Click start to begin.';
    updateMonitorStatus({ alert: 'Video monitoring selected.' });
    if (liveStatus) {
      liveStatus.textContent = 'Video monitoring ready';
      liveStatus.style.color = 'var(--teal)';
    }
  }
}

function handleNavigation() {
  navLinks.forEach(link => {
    link.addEventListener('click', (event) => {
      navLinks.forEach(item => item.classList.remove('active'));
      event.currentTarget.classList.add('active');
    });
  });
}

updateDashboardCards();
renderAnalytics();
renderSleepReports();
renderWeeklyChart();
renderAlertList();
updateSettingsUI();
handleNavigation();
scheduleRealtimeUpdates();

function showWarningPopup(message) {
  if (warningOverlay) {
    warningOverlay.classList.remove('hidden');
    warningOverlay.querySelector('p').textContent = message;
    warningOpen = true;
  }
}

function hideWarningPopup() {
  if (warningOverlay) {
    warningOverlay.classList.add('hidden');
    warningOpen = false;
  }
}

function sendBrowserNotification(title, message) {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    new Notification(title, { body: message });
  }
}

function requestNotificationPermission() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'default') {
    Notification.requestPermission().then(permission => {
      if (permission === 'granted') {
        sendBrowserNotification('NASO monitoring active', 'Notifications are enabled for mouth alert warnings.');
      }
    });
  }
}

function triggerMouthWarning() {
  updateMonitorStatus({ mouth: 'Warning: Mouth open detected', alert: 'Please close your mouth. Accurate monitoring requires a closed mouth.', sleep: sleepModeEnabled ? 'Sleeping' : sleepStatus.textContent });
  showWarningPopup('Your mouth is open. Kindly close it to keep breathing monitoring accurate.');
  sendBrowserNotification('Mouth Open Warning', 'Your mouth is open. Please close it now.');
  if (sleepModeEnabled || autoSleepToggle.checked) {
    playBuzz();
  }
}

function resetMouthTimer() {
  mouthOpenSeconds = 0;
}

function playBuzz() {
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  if (buzzOscillator) return;
  buzzOscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  buzzOscillator.type = 'square';
  buzzOscillator.frequency.value = 280;
  gain.gain.value = 0.16;
  buzzOscillator.connect(gain);
  gain.connect(audioContext.destination);
  buzzOscillator.start();
  setTimeout(() => {
    if (buzzOscillator) {
      buzzOscillator.stop();
      buzzOscillator.disconnect();
      buzzOscillator = null;
    }
  }, 900);
}

function selectDevice(device) {
  currentDevice = device;
  deviceButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.device === device));
  updateMonitorStatus({ camera: 'Stopped', alert: `Selected ${device === 'phone' ? 'Phone' : 'Laptop'} camera.` });
  if (monitorVideo) monitorVideo.srcObject = null;
  if (cameraStream) {
    cameraStream.getTracks().forEach(track => track.stop());
    cameraStream = null;
  }
}

deviceButtons.forEach(button => {
  button.addEventListener('click', () => selectDevice(button.dataset.device));
});

async function startCameraMonitor() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    updateMonitorStatus({ alert: 'Media devices are not available in this browser.' });
    return;
  }

  const isAudioOnly = dashboardState.monitorMode === 'audio';
  const isHybrid = dashboardState.monitorMode === 'hybrid';
  const facingMode = currentDevice === 'phone' ? 'environment' : 'user';
  const constraints = {
    video: isAudioOnly ? false : { facingMode },
    audio: isAudioOnly || isHybrid,
  };

  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    if (!isAudioOnly) {
      cameraStream = stream;
      monitorVideo.srcObject = stream;
      monitorVideo.style.display = 'block';
    } else {
      if (monitorVideo) monitorVideo.style.display = 'none';
    }

    if (isHybrid) {
      cameraStream = stream;
      monitorVideo.srcObject = stream;
      monitorVideo.style.display = 'block';
    }

    updateMonitorStatus({ camera: isAudioOnly ? 'Audio active' : 'Active', mouth: 'Monitoring mouth status', alert: 'Monitoring started.' });
    if (liveStatus) {
      liveStatus.textContent = isAudioOnly ? 'Audio monitoring live' : isHybrid ? 'Hybrid monitoring live' : 'Camera monitoring live';
      liveStatus.style.color = 'var(--teal)';
    }
    if (!isAudioOnly) videoHint.textContent = 'Camera is live. Keep your face visible and avoid low light.';
    if (dashboardState.notifyEnabled) requestNotificationPermission();
    if (monitorInterval) clearInterval(monitorInterval);
    mouthOpenSeconds = 0;
    monitorInterval = setInterval(() => {
      mouthOpenSeconds += 1;
      if (mouthOpenSeconds < dashboardState.mouthThreshold) {
        updateMonitorStatus({ mouth: `Monitoring breath ${mouthOpenSeconds}s`, alert: 'Live breathing signal active.' });
        if (liveStatus) {
          liveStatus.textContent = 'Nasal Breathing Detected';
          liveStatus.style.color = 'var(--teal)';
        }
      } else {
        if (!warningOpen) {
          triggerMouthWarning();
          addTimelineEvent('Mouth breathing event detected');
          dashboardState.alertsToday += 1;
          updateDashboardCards();
        }
        updateMonitorStatus({ mouth: 'Mouth open detected', alert: 'Mouth open for too long.' });
        if (liveStatus) {
          liveStatus.textContent = 'Mouth Open Detected';
          liveStatus.style.color = 'var(--orange)';
        }
      }
    }, 1000);
  } catch (error) {
    updateMonitorStatus({ alert: 'Unable to access media. Please allow permission and try again.' });
    console.error('Camera/audio error', error);
  }
}

async function startSleepAudio() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    updateMonitorStatus({ alert: 'Microphone not available in this browser.' });
    return;
  }
  try {
    audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    updateMonitorStatus({ sleep: 'Audio enabled', alert: 'Sleep audio monitoring enabled.' });
    sleepAudioEnabled = true;
    sleepModeEnabled = true;
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const source = audioContext.createMediaStreamSource(audioStream);
    audioAnalyser = audioContext.createAnalyser();
    audioAnalyser.fftSize = 256;
    source.connect(audioAnalyser);
    audioDataArray = new Uint8Array(audioAnalyser.frequencyBinCount);
    const checkAudio = () => {
      if (!sleepAudioEnabled) return;
      audioAnalyser.getByteFrequencyData(audioDataArray);
      const volume = audioDataArray.reduce((sum, v) => sum + v, 0) / audioDataArray.length;
      if (volume > 25) {
        updateMonitorStatus({ alert: 'Audio detected. Sleep mode is active and listening.' });
      }
      requestAnimationFrame(checkAudio);
    };
    checkAudio();
  } catch (error) {
    updateMonitorStatus({ alert: 'Unable to access microphone. Please allow permission and try again.' });
    console.error('Audio error', error);
  }
}

startCameraBtn.addEventListener('click', (e) => {
  e.preventDefault();
  startCameraMonitor();
});

enableSleepBtn.addEventListener('click', (e) => {
  e.preventDefault();
  if (!sleepAudioEnabled) {
    startSleepAudio();
    enableSleepBtn.textContent = 'Sleep Audio Enabled';
    enableSleepBtn.classList.add('btn-primary');
    enableSleepBtn.classList.remove('btn-outline');
    sleepAudioToggle.checked = true;
  } else {
    sleepAudioEnabled = false;
    sleepStatus.textContent = 'Off';
    updateMonitorStatus({ alert: 'Sleep audio monitoring disabled.' });
    enableSleepBtn.textContent = 'Enable Sleep Audio';
    enableSleepBtn.classList.add('btn-outline');
    enableSleepBtn.classList.remove('btn-primary');
    if (audioStream) audioStream.getTracks().forEach(track => track.stop());
  }
});

sleepAudioToggle.addEventListener('change', () => {
  dashboardState.autoNight = sleepAudioToggle.checked;
  if (sleepAudioToggle.checked) {
    startSleepAudio();
    enableSleepBtn.textContent = 'Sleep Audio Enabled';
    enableSleepBtn.classList.add('btn-primary');
    enableSleepBtn.classList.remove('btn-outline');
  } else {
    sleepAudioEnabled = false;
    sleepStatus.textContent = 'Off';
    updateMonitorStatus({ alert: 'Sleep audio disabled.' });
    enableSleepBtn.textContent = 'Enable Sleep Audio';
    enableSleepBtn.classList.add('btn-outline');
    enableSleepBtn.classList.remove('btn-primary');
    if (audioStream) audioStream.getTracks().forEach(track => track.stop());
  }
});

notifyToggle && notifyToggle.addEventListener('change', () => {
  dashboardState.notifyEnabled = notifyToggle.checked;
  if (dashboardState.notifyEnabled) requestNotificationPermission();
});

soundToggle && soundToggle.addEventListener('change', () => {
  dashboardState.soundEnabled = soundToggle.checked;
});

autoNightToggle && autoNightToggle.addEventListener('change', () => {
  dashboardState.autoNight = autoNightToggle.checked;
});

sensitivityRange && sensitivityRange.addEventListener('input', () => {
  dashboardState.mouthThreshold = Number(sensitivityRange.value);
  if (sensitivityValue) sensitivityValue.textContent = `${sensitivityRange.value}s`;
});

monitorModeRadios.forEach(radio => {
  radio.addEventListener('change', () => {
    if (radio.checked) {
      dashboardState.monitorMode = radio.value;
      applyMonitorMode();
      if (radio.value === 'audio') {
        monitorVideo.style.display = 'none';
      } else {
        monitorVideo.style.display = 'block';
      }
    }
  });
});

if (closeWarningBtn) {
  closeWarningBtn.addEventListener('click', () => {
    hideWarningPopup();
  });
}

// ---- Simulate Breathing Status Change ----
const liveStatus = document.getElementById('liveStatus');

// ---- Bar Chart Entrance ----
setTimeout(() => {
  document.querySelectorAll('.bar-dash').forEach((bar, i) => {
    bar.style.opacity = '0';
    bar.style.transform = 'scaleY(0)';
    bar.style.transformOrigin = 'bottom';
    bar.style.transition = `all 0.5s cubic-bezier(0.34,1.56,0.64,1) ${i * 40}ms`;
    setTimeout(() => {
      bar.style.opacity = '1';
      bar.style.transform = 'scaleY(1)';
    }, 100 + i * 40);
  });
}, 200);

// ---- Logout ----
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('naso_user');
    window.location.href = 'index.html';
  });
}
