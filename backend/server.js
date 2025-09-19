const express = require('express');
const cors = require('cors');
const multer = require('multer');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4000;
const SECRET = process.env.JWT_SECRET || 'streamxtra_secret';

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Simple in-memory DB (replace with real DB for production)
let movies = [];

// Multer setup for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, 'uploads');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir);
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// Admin login (hardcoded for demo)
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (username === 'admin' && password === 'admin123') {
    const token = jwt.sign({ username }, SECRET, { expiresIn: '2h' });
    return res.json({ token });
  }
  res.status(401).json({ error: 'Invalid credentials' });
});

// Auth middleware
function auth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'No token' });
  const token = authHeader.split(' ')[1];
  try {
    jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// Get all movies
app.get('/api/movies', (req, res) => {
  res.json(movies);
});

// Add a movie (admin only)
app.post('/api/movies', auth, upload.single('video'), (req, res) => {
  const { title, desc } = req.body;
  let poster = req.body.poster;
  let videoUrl = req.body.videoUrl;
  if (req.file) {
    videoUrl = `/uploads/${req.file.filename}`;
  }
  const movie = { id: Date.now(), title, desc, poster, videoUrl };
  movies.push(movie);
  res.json(movie);
});

// Delete a movie (admin only)
app.delete('/api/movies/:id', auth, (req, res) => {
  const id = parseInt(req.params.id);
  movies = movies.filter(m => m.id !== id);
  res.json({ success: true });
});

app.listen(PORT, () => {
  console.log(`StreamXtra backend running on port ${PORT}`);
});
