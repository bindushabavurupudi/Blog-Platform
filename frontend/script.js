let loggedInUser = null;
window.addEventListener('DOMContentLoaded', () => {
  const storedUser = localStorage.getItem('loggedInUser');
  if (storedUser) {
    try {
      loggedInUser = JSON.parse(storedUser);
      showPostSection();
    } catch (e) {
      localStorage.removeItem('loggedInUser');
    }
  }
});

const regUsername = document.getElementById('regUsername');
const regPassword = document.getElementById('regPassword');
const registerBtn = document.getElementById('registerBtn');
const regMsg = document.getElementById('regMsg');

const loginUsername = document.getElementById('loginUsername');
const loginPassword = document.getElementById('loginPassword');
const loginBtn = document.getElementById('loginBtn');
const loginMsg = document.getElementById('loginMsg');

const postSection = document.getElementById('postSection');
const postTitle = document.getElementById('postTitle');
const postContent = document.getElementById('postContent');
const createPostBtn = document.getElementById('createPostBtn');
const postMsg = document.getElementById('postMsg');

const userDisplay = document.getElementById('userDisplay');
const logoutBtn = document.getElementById('logoutBtn');

registerBtn.addEventListener('click', () => {
  regMsg.style.color = 'red';
  const username = regUsername.value.trim();
  const password = regPassword.value.trim();
  if (!username || !password) {
    regMsg.textContent = 'Please enter username and password.';
    return;
  }
  fetch('http://localhost:5000/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  })
    .then(res => res.json())
    .then(data => {
      regMsg.style.color = data.message && data.message.toLowerCase().includes('registered') ? 'green' : 'red';
      regMsg.textContent = data.message || 'Error';
    })
    .catch(() => {
      regMsg.style.color = 'red';
      regMsg.textContent = 'Error connecting to server.';
    });
});

loginBtn.addEventListener('click', () => {
  loginMsg.style.color = 'red';
  const username = loginUsername.value.trim();
  const password = loginPassword.value.trim();
  if (!username || !password) {
    loginMsg.textContent = 'Please enter username and password.';
    return;
  }
  fetch('http://localhost:5000/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password })
  })
    .then(res => {
      if (res.status === 200) return res.json();
      else throw new Error('Invalid credentials');
    })
    .then(data => {
      loggedInUser = data;
      localStorage.setItem('loggedInUser', JSON.stringify(data));
      loginMsg.style.color = 'green';
      loginMsg.textContent = 'Login successful! Hello, ' + data.username;
      showPostSection();
    })
    .catch(err => {
      loginMsg.style.color = 'red';
      loginMsg.textContent = err.message;
    });
});

function showPostSection() {
  userDisplay.textContent = loggedInUser.username;
  postSection.classList.remove('hidden');
  document.getElementById('registerSection').classList.add('hidden');
  document.getElementById('loginSection').classList.add('hidden');
}

logoutBtn.addEventListener('click', () => {
  loggedInUser = null;
  localStorage.removeItem('loggedInUser');
  postSection.classList.add('hidden');
  document.getElementById('registerSection').classList.remove('hidden');
  document.getElementById('loginSection').classList.remove('hidden');
  clearInputsAndMessages();
});

function clearInputsAndMessages() {
  regUsername.value = regPassword.value = '';
  loginUsername.value = loginPassword.value = '';
  postTitle.value = postContent.value = '';
  regMsg.textContent = '';
  loginMsg.textContent = '';
  postMsg.textContent = '';
}

createPostBtn.addEventListener('click', () => {
  postMsg.style.color = 'red';
  const title = postTitle.value.trim();
  const content = postContent.value.trim();
  if (!title || !content) {
    postMsg.textContent = 'Please enter title and content.';
    return;
  }
  fetch('http://localhost:5000/posts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId: loggedInUser.userId, title, content })
  })
    .then(res => res.json())
    .then(data => {
      if (data.postId) {
        postMsg.style.color = 'green';
        postMsg.textContent = 'Post published successfully! Redirecting...';
        setTimeout(() => {
          window.location.href = 'posts.html';
        }, 1200);
      } else {
        postMsg.style.color = 'red';
        postMsg.textContent = data.message || 'Error publishing post';
      }
    })
    .catch(() => {
      postMsg.style.color = 'red';
      postMsg.textContent = 'Error connecting to server.';
    });
});
