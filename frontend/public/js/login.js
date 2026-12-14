const existing = getSessionUser();
if (existing) {
  window.location.href = existing.role === 'ADMIN' ? '/admin.html' : '/customer.html';
}

const form = document.getElementById('loginForm');
const alertEl = document.getElementById('loginAlert');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');

document.getElementById('fillUserBtn').addEventListener('click', () => {
  emailInput.value = 'user@example.com';
  passwordInput.value = 'user123';
});

document.getElementById('fillAdminBtn').addEventListener('click', () => {
  emailInput.value = 'admin@laundryexpress.id';
  passwordInput.value = 'admin123';
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  alertEl.className = 'alert alert-error';
  alertEl.textContent = '';

  const btn = document.getElementById('loginBtn');
  btn.disabled = true;
  btn.textContent = 'Memproses...';

  try {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: emailInput.value.trim(),
        password: passwordInput.value,
      }),
    });

    const user = res.data.user;
    setSessionUser(user);
    window.location.href = user.role === 'ADMIN' ? '/admin.html' : '/customer.html';
  } catch (err) {
    alertEl.textContent = err.message;
    alertEl.className = 'alert alert-error show';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Login';
  }
});
