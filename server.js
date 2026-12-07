import 'dotenv/config';
import express from 'express';
import nodemailer from 'nodemailer';
import cors from 'cors';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT || 3001);
const receiverEmail = process.env.RECEIVER_EMAIL || 'utkarsha.chavan1307@gmail.com';

app.use(cors());
app.use(express.json({ limit: '20kb' }));

app.post('/api/contact', async (request, response) => {
  const { firstName, lastName, email, message, permission } = request.body || {};
  const isNonEmptyString = (value) => typeof value === 'string' && value.trim().length > 0;

  if (![firstName, lastName, email, message].every(isNonEmptyString)) {
    return response.status(400).json({ error: 'Please complete every contact field.' });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return response.status(400).json({ error: 'Please enter a valid email address.' });
  }

  if (!permission) {
    return response.status(400).json({ error: 'Please accept the contact permission checkbox.' });
  }

  if (!process.env.SMTP_USER?.trim() || !process.env.SMTP_PASS?.trim()) {
    return response.status(503).json({
      error: 'Email delivery is not configured. Set SMTP_USER and SMTP_PASS in .env (not .env.example), then restart the server.',
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT || 465),
      secure: (process.env.SMTP_SECURE || 'true') === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: `"${firstName.trim()} ${lastName.trim()}" <${process.env.SMTP_USER}>`,
      to: receiverEmail,
      replyTo: email.trim(),
      subject: `Portfolio enquiry from ${firstName.trim()} ${lastName.trim()}`,
      text: `${message.trim()}\n\nFrom: ${firstName.trim()} ${lastName.trim()}\nEmail: ${email.trim()}`,
    });

    return response.status(200).json({ success: true });
  } catch (error) {
    console.error('Contact email failed:', error);
    return response.status(500).json({ error: 'Unable to send the message right now.' });
  }
});

app.use((error, request, response, next) => {
  if (!request.path.startsWith('/api/')) return next(error);

  const status = error.status === 413 ? 413 : 400;
  const message = status === 413
    ? 'The submitted message is too large.'
    : 'The request body must be valid JSON.';
  return response.status(status).json({ error: message });
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.static(path.join(__dirname, 'dist')));
app.use((_request, response) => {
  response.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(port, () => {
  console.log(`Portfolio server listening on http://localhost:${port}`);
});
