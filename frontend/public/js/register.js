const form = document.getElementById('registerForm');
const alertEl = document.getElementById('registerAlert');

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  alertEl.className = 'alert alert-error';
  alertEl.textContent = '';

  const btn = document.getElementById('registerBtn');
  btn.disabled = true;
  btn.textContent = 'Mendaftarkan...';

  try {
    const res = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        nama: document.getElementById('nama').value.trim(),
        email: document.getElementById('email').value.trim(),
        no_hp: document.getElementById('no_hp').value.trim(),
        alamat: document.getElementById('alamat').value.trim(),
        password: document.getElementById('password').value,
      }),
    });

    setSessionUser(res.data.user);
    window.location.href = '/customer.html';
  } catch (err) {
    alertEl.textContent = err.message;
    alertEl.className = 'alert alert-error show';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Daftar Akun';
  }
});
