const http = require('http');
const sqlite3 = require('sqlite3').verbose();

const PORT = 5000;
const db = new sqlite3.Database('./blog.db');

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT
  )`);
  db.run(`CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    title TEXT,
    content TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
  db.get("PRAGMA table_info(posts)", (err, row) => {
    if (err) return;
    db.all("PRAGMA table_info(posts)", (err, columns) => {
      if (err) return;
      const hasLikes = columns.some(col => col.name === 'likes');
      if (!hasLikes) {
        db.run("ALTER TABLE posts ADD COLUMN likes INTEGER DEFAULT 0");
      }
    });
  });
});

function getRequestBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body));
      } catch {
        resolve(null);
      }
    });
  });
}

function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/register') {
    const data = await getRequestBody(req);
    if (!data || !data.username || !data.password) {
      return sendJSON(res, 400, { message: 'username and password required' });
    }
    const { username, password } = data;

    db.run(
      'INSERT INTO users (username, password) VALUES (?, ?)',
      [username, password],
      function (err) {
        if (err) {
          return sendJSON(res, 400, { message: 'Username already exists' });
        }
        console.log('User registered:', username);
        sendJSON(res, 201, { message: 'User registered' });
      }
    );

  } else if (req.method === 'POST' && req.url === '/login') {
    const data = await getRequestBody(req);
    if (!data || !data.username || !data.password) {
      return sendJSON(res, 400, { message: 'username and password required' });
    }
    const { username, password } = data;

    db.get(
      'SELECT * FROM users WHERE username = ? AND password = ?',
      [username, password],
      (err, user) => {
        if (err) return sendJSON(res, 500, { message: 'DB error' });
        if (!user) return sendJSON(res, 401, { message: 'Invalid credentials' });

        sendJSON(res, 200, { userId: user.id, username: user.username });
      }
    );

  } else if (req.method === 'POST' && req.url === '/posts') {
    const data = await getRequestBody(req);
    if (!data || !data.userId || !data.title || !data.content) {
      return sendJSON(res, 400, { message: 'userId, title, content required' });
    }
    const { userId, title, content } = data;

    db.run(
      'INSERT INTO posts (user_id, title, content) VALUES (?, ?, ?)',
      [userId, title, content],
      function (err) {
        if (err) {
          console.log('Error creating post:', err);
          return sendJSON(res, 500, { message: 'DB error' });
        }
        console.log('Post created:', { userId, title, content, postId: this.lastID });
        sendJSON(res, 201, { message: 'Post created', postId: this.lastID });
      }
    );

  } else if (req.method === 'GET' && req.url === '/posts') {
    db.all(
      `SELECT posts.id, posts.title, posts.content, posts.created_at, users.username, posts.likes
       FROM posts JOIN users ON posts.user_id = users.id
       ORDER BY posts.created_at DESC`,
      [],
      (err, rows) => {
        if (err) {
          console.log('Error fetching posts:', err);
          return sendJSON(res, 500, { message: 'DB error' });
        }
        console.log('Fetched posts:', rows);
        sendJSON(res, 200, rows);
      }
    );
  } else if (req.method === 'POST' && req.url.startsWith('/posts/') && req.url.endsWith('/like')) {
    const postId = req.url.split('/')[2];
    db.run('UPDATE posts SET likes = likes + 1 WHERE id = ?', [postId], function (err) {
      if (err) return sendJSON(res, 500, { message: 'DB error' });
      sendJSON(res, 200, { message: 'Liked' });
    });
  } else if (req.method === 'POST' && req.url.startsWith('/posts/') && req.url.endsWith('/unlike')) {
    const postId = req.url.split('/')[2];
    db.run('UPDATE posts SET likes = MAX(likes - 1, 0) WHERE id = ?', [postId], function (err) {
      if (err) return sendJSON(res, 500, { message: 'DB error' });
      sendJSON(res, 200, { message: 'Unliked' });
    });

  } else if (req.method === 'PUT' && req.url.startsWith('/posts/')) {
    const postId = req.url.split('/')[2];
    const data = await getRequestBody(req);
    if (!data || !data.userId) {
      return sendJSON(res, 400, { message: 'userId required' });
    }

    db.get('SELECT * FROM posts WHERE id = ?', [postId], (err, post) => {
      if (err) return sendJSON(res, 500, { message: 'DB error' });
      if (!post) return sendJSON(res, 404, { message: 'Post not found' });
      if (post.user_id != data.userId) return sendJSON(res, 403, { message: 'Not authorized' });

      const newTitle = data.title || post.title;
      const newContent = data.content || post.content;

      db.run(
        'UPDATE posts SET title = ?, content = ? WHERE id = ?',
        [newTitle, newContent, postId],
        (err) => {
          if (err) return sendJSON(res, 500, { message: 'DB error' });
          sendJSON(res, 200, { message: 'Post updated' });
        }
      );
    });

  } else if (req.method === 'DELETE' && req.url.startsWith('/posts/')) {
    const postId = req.url.split('/')[2];
    const data = await getRequestBody(req);
    if (!data || !data.userId) {
      return sendJSON(res, 400, { message: 'userId required' });
    }

    db.get('SELECT * FROM posts WHERE id = ?', [postId], (err, post) => {
      if (err) return sendJSON(res, 500, { message: 'DB error' });
      if (!post) return sendJSON(res, 404, { message: 'Post not found' });
      if (post.user_id != data.userId) return sendJSON(res, 403, { message: 'Not authorized' });

      db.run('DELETE FROM posts WHERE id = ?', [postId], (err) => {
        if (err) return sendJSON(res, 500, { message: 'DB error' });
        sendJSON(res, 200, { message: 'Post deleted' });
      });
    });

  } else {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ message: 'Not found' }));
  }
});

server.listen(PORT, () => {
  console.log(`Server listening at http://localhost:${PORT}`);
});
