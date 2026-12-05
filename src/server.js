require('dotenv').config();
const { createDatabase } = require('./db');
const { createApp } = require('./app');
const { callGemini } = require('./model/geminiClient');

const port = Number(process.env.PORT || 3000);
const db = createDatabase(process.env.DATABASE_PATH || 'lab-booking.sqlite');
const app = createApp(db, callGemini);

app.listen(port, () => {
  console.log(`Lab Booking listening on http://localhost:${port}`);
});
