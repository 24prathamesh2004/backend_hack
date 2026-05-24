const mongoose = require('mongoose');

// Change this URI to whatever the sandbox shows you
const MONGO_URI = 'mongodb://localhost:27017/bankdb';

async function initDB() {
  await mongoose.connect(MONGO_URI);
  console.log('MongoDB connected');
}

module.exports = { initDB };
