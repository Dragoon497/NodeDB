const express = require('express');
const mysql = require('mysql2');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();
app.use(cookieParser());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(__dirname));

// MySQL connection
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'bdphpocena'
});

db.connect((err) => {
  if (err) {
    console.error('Error connecting to MySQL:', err);
    return;
  }
  console.log('Connected to MySQL database bdphpocena');

  // Create table if not exists
  const createTableQuery = `
    CREATE TABLE IF NOT EXISTS usercolors (
      id INT AUTO_INCREMENT PRIMARY KEY,
      user VARCHAR(255) NOT NULL,
      password VARCHAR(255) NOT NULL,
      color VARCHAR(7) NOT NULL
    )
  `;
  db.query(createTableQuery, (err) => {
    if (err) {
      console.error('Error creating table:', err);
    } else {
      console.log('Table usercolors is ready');
    }
  });
});

// Serve HTML page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Get all users
app.get('/users', (req, res) => {
  const limit = req.query.limit ? parseInt(req.query.limit) : null;
  const offset = req.query.offset ? parseInt(req.query.offset) : 0;
  let query = 'SELECT * FROM usercolors';
  let countQuery = 'SELECT COUNT(*) as total FROM usercolors';
  if (limit) {
    query += ' LIMIT ? OFFSET ?';
  }
  db.query(countQuery, (err, countResults) => {
    if (err) {
      res.status(500).json({ error: 'Database error' });
      return;
    }
    const total = countResults[0].total;
    db.query(query, limit ? [limit, offset] : [], (err, results) => {
      if (err) {
        res.status(500).json({ error: 'Database error' });
        return;
      }
      res.json({ users: results, total });
    });
  });
});

// Add new user
app.post('/add-user', (req, res) => {
  const { user, password, color } = req.body;
  if (!user || !password || !color) {
    res.status(400).json({ error: 'Missing fields' });
    return;
  }
  db.query('INSERT INTO usercolors (user, password, color) VALUES (?, ?, ?)', [user, password, color], (err) => {
    if (err) {
      res.status(500).json({ error: 'Database error' });
      return;
    }
    res.json({ success: true });
  });
});

// Login
app.post('/login', (req, res) => {
  const { user, password } = req.body;
  if (!user || !password) {
    res.status(400).json({ error: 'Missing fields' });
    return;
  }
  db.query('SELECT color FROM usercolors WHERE user = ? AND password = ?', [user, password], (err, results) => {
    if (err) {
      res.status(500).json({ error: 'Database error' });
      return;
    }
    if (results.length === 0) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }
    const color = results[0].color;
    res.cookie('bgcolor', color, { maxAge: 24 * 60 * 60 * 1000 }); // 1 day
    res.json({ success: true, color });
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});