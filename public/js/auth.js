// =============================================
//  NASO — Auth JS
// =============================================

const API_BASE = '';  // Same origin — Express serves both

// ---- Password Toggle ----
const togglePw = document.getElementById('togglePw');
const pwInput = document.getElementById('password');
if (togglePw && pwInput) {
  togglePw.addEventListener('click', () => {
    const type = pwInput.type === 'password' ? 'text' : 'password';
    pwInput.type = type;
    togglePw.textContent = type === 'password' ? '👁' : '🙈';
  });
}

// ---- Password Strength ----
const strengthFill = document.getElementById('strengthFill');
const strengthLabel = document.getElementById('strengthLabel');
if (pwInput && strengthFill) {
  pwInput.addEventListener('input', () => {
    const val = pwInput.value;
    let score = 0;
    if (val.length >= 8) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;

    const colors = ['#FF6B35', '#FF6B35', '#FFB347', '#00BFA5', '#00E5FF'];
    const labels = ['Too short', 'Weak', 'Fair', 'Strong', 'Excellent'];
    const widths = ['0%', '25%', '50%', '75%', '100%'];

    strengthFill.style.width = widths[score];
    strengthFill.style.background = colors[score];
    strengthLabel.textContent = labels[score];
    strengthLabel.style.color = colors[score];
  });
}

// ---- Show Message ----
function showMessage(msg, type = 'error') {
  const el = document.getElementById('authMessage');
  el.textContent = msg;
  el.className = `auth-message ${type}`;
}

function setLoading(btn, loading) {
  const text = btn.querySelector('.btn-text');
  const loader = btn.querySelector('.btn-loader');
  btn.disabled = loading;
  if (loading) { text.classList.add('hidden'); loader.classList.remove('hidden'); }
  else { text.classList.remove('hidden'); loader.classList.add('hidden'); }
}

// ---- LOGIN ----
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('loginBtn');
    setLoading(btn, true);

    const data = {
      email: loginForm.email.value.trim(),
      password: loginForm.password.value,
    };

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();

      if (res.ok) {
        showMessage('Login successful! Redirecting...', 'success');
        localStorage.setItem('naso_user', JSON.stringify(json.user));
        setTimeout(() => { window.location.href = 'dashboard.html'; }, 900);
      } else {
        showMessage(json.message || 'Invalid email or password.', 'error');
        setLoading(btn, false);
      }
    } catch (err) {
      showMessage('Server error. Please try again.', 'error');
      setLoading(btn, false);
    }
  });
}

// ---- SIGNUP ----
const signupForm = document.getElementById('signupForm');
if (signupForm) {
  signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('signupBtn');

    const password = document.getElementById('password').value;
    const confirm = document.getElementById('confirmPassword').value;

    if (password !== confirm) {
      showMessage('Passwords do not match.', 'error');
      return;
    }
    if (password.length < 8) {
      showMessage('Password must be at least 8 characters.', 'error');
      return;
    }

    setLoading(btn, true);

    const data = {
      firstName: signupForm.firstName.value.trim(),
      lastName: signupForm.lastName.value.trim(),
      email: signupForm.email.value.trim(),
      password,
    };

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();

      if (res.ok) {
        showMessage('Account created! Redirecting...', 'success');
        localStorage.setItem('naso_user', JSON.stringify(json.user));
        setTimeout(() => { window.location.href = 'permission.html'; }, 900);
      } else {
        showMessage(json.message || 'Registration failed.', 'error');
        setLoading(btn, false);
      }
    } catch (err) {
      showMessage('Server error. Please try again.', 'error');
      setLoading(btn, false);
    }
  });
}
