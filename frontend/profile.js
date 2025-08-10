// profile.js
window.addEventListener('DOMContentLoaded', () => {
  const user = JSON.parse(localStorage.getItem('loggedInUser') || 'null');
  const profileUsername = document.getElementById('profileUsername');
  const profileMsg = document.getElementById('profileMsg');
  if (!user) {
    profileUsername.textContent = 'Not logged in';
    document.getElementById('changePasswordBtn').disabled = true;
    return;
  }
  profileUsername.textContent = user.username;

  document.getElementById('changePasswordBtn').addEventListener('click', () => {
    const oldPassword = document.getElementById('oldPassword').value.trim();
    const newPassword = document.getElementById('newPassword').value.trim();
    if (!oldPassword || !newPassword) {
      profileMsg.textContent = 'Please enter both old and new passwords.';
      profileMsg.style.color = 'red';
      return;
    }
    fetch('http://localhost:5000/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: user.userId, oldPassword, newPassword })
    })
      .then(res => res.json())
      .then(data => {
        profileMsg.textContent = data.message;
        profileMsg.style.color = data.message && data.message.toLowerCase().includes('success') ? 'green' : 'red';
      })
      .catch(() => {
        profileMsg.textContent = 'Error connecting to server.';
        profileMsg.style.color = 'red';
      });
  });
});
