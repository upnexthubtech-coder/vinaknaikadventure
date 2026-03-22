const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');
const { initGridFS } = require('./utils/gridfs');
const mediaRoutes = require('./routes/mediaRoutes');

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

// Initialize GridFS
initGridFS();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ✅ Root Route (IMPORTANT FIX)
app.get("/", (req, res) => {
  res.send("Vinak Naik Adventure Backend Running 🚀");
});

// Routes
app.use('/api/media', mediaRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      error: 'File too large. Maximum size is 100MB'
    });
  }

  if (err.message === 'Invalid file type. Only images and videos are allowed!') {
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }

  console.error(err.stack);
  res.status(500).json({
    success: false,
    error: 'Something went wrong!'
  });
});

// Port setup (Render compatible)
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});