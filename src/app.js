<<<<<<< HEAD
import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createRepository } from './data/repository.js';
import { createBookingService } from './services/bookingService.js';
import { createAuthService } from './services/authService.js';
import { createModelService } from './services/modelService.js';
import { createSessionCookie, readSessionCookie, createState, verifyState, sha256Challenge } from './auth/session.js';

export function createApp({ config, pool, fetchImpl = fetch }) {
  const app = express();
  const repository = createRepository(pool);
  const bookingService = createBookingService(repository);
  const authService = createAuthService(repository);
  const modelService = createModelService({
    apiKey: config.modelKey,
    modelName: config.modelName,
    fetchImpl,
  });

  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  app.use((req, _res, next) => {
    req.user = readSessionCookie(req.cookies?.session, config.sessionSecret);
    next();
  });

  app.get('/health', async (_req, res) => {
    try {
      await repository.health();
      res.status(200).json({ status: 'ok', db: 'ok' });
    } catch (error) {
      res.status(503).json({ status: 'error', db: 'down' });
    }
  });

  app.post('/api/auth/register', async (req, res, next) => {
    try {
      const user = await authService.register(req.body);
      const cookie = createSessionCookie(user, config.sessionSecret);
      res.cookie('session', cookie, { httpOnly: true, secure: config.publicBaseUrl.startsWith('https://'), sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 });
      res.status(201).json({ id: user.id, email: user.email, name: user.name });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/auth/login', async (req, res, next) => {
    try {
      const user = await authService.login(req.body);
      const cookie = createSessionCookie(user, config.sessionSecret);
      res.cookie('session', cookie, { httpOnly: true, secure: config.publicBaseUrl.startsWith('https://'), sameSite: 'lax', maxAge: 7 * 24 * 60 * 60 * 1000 });
      res.json({ id: user.id, email: user.email, name: user.name });
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    res.clearCookie('session');
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req, res) => {
    res.json({ user: req.user });
  });

  app.get('/api/auth/google', (req, res) => {
    if (!config.googleClientId || !config.googleClientSecret) {
      return res.status(503).json({ error: 'Google sign-in is not configured' });
    }
    const state = createState(config.sessionSecret);
    const verifier = crypto.randomBytes(32).toString('base64url');
    res.cookie('oauth_state', `${state.value}.${state.signature}`, { httpOnly: true, secure: config.publicBaseUrl.startsWith('https://'), sameSite: 'lax', maxAge: 10 * 60 * 1000 });
    res.cookie('oauth_verifier', verifier, { httpOnly: true, secure: config.publicBaseUrl.startsWith('https://'), sameSite: 'lax', maxAge: 10 * 60 * 1000 });
    const params = new URLSearchParams({
      client_id: config.googleClientId,
      redirect_uri: `${config.publicBaseUrl}/api/auth/google/callback`,
      response_type: 'code',
      scope: 'openid email profile',
      state: state.value,
      code_challenge: sha256Challenge(verifier),
      code_challenge_method: 'S256',
    });
    res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
  });

  app.get('/api/auth/google/callback', async (req, res, next) => {
    try {
      const [stateValue, stateSignature] = (req.cookies?.oauth_state || '').split('.');
      if (!verifyState(stateValue, stateSignature, config.sessionSecret) || stateValue !== req.query.state) {
        throw Object.assign(new Error('Invalid OAuth state'), { status: 400 });
      }
      if (!req.query.code) throw Object.assign(new Error('Google did not return an authorization code'), { status: 400 });

      const tokenResponse = await fetchImpl('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code: req.query.code,
          client_id: config.googleClientId,
          client_secret: config.googleClientSecret,
          redirect_uri: `${config.publicBaseUrl}/api/auth/google/callback`,
          grant_type: 'authorization_code',
          code_verifier: req.cookies.oauth_verifier,
        }),
      });
      if (!tokenResponse.ok) throw new Error('Google token exchange failed');
      const token = await tokenResponse.json();

      const profileResponse = await fetchImpl('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { authorization: `Bearer ${token.access_token}` },
      });
      if (!profileResponse.ok) throw new Error('Google profile request failed');
      const profile = await profileResponse.json();

      let user = await repository.findUserByGoogleId(profile.sub);
      if (!user) {
        user = await repository.findUserByEmail(profile.email);
      }
      if (!user) {
        user = await repository.createUser({ email: profile.email, passwordHash: null, name: profile.name || profile.email, googleId: profile.sub });
      }

      res.clearCookie('oauth_state');
      res.clearCookie('oauth_verifier');
      res.cookie('session', createSessionCookie(user, config.sessionSecret), {
        httpOnly: true,
        secure: config.publicBaseUrl.startsWith('https://'),
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });
      res.redirect('/');
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/labs', async (_req, res, next) => {
    try {
      res.json(await bookingService.listLabs());
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/bookings', (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Please sign in first' });
    bookingService.listBookings(req.user.id).then((rows) => res.json(rows)).catch(next);
  });

  app.post('/api/bookings', (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Please sign in first' });
    bookingService.createBooking({ ...req.body, userId: req.user.id })
      .then((booking) => res.status(201).json(booking))
      .catch(next);
  });

  app.delete('/api/bookings/:id', (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Please sign in first' });
    bookingService.deleteBooking({ userId: req.user.id, bookingId: Number(req.params.id) })
      .then(() => res.status(204).end())
      .catch(next);
  });

  app.post('/api/model/suggest', async (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Please sign in first' });
    try {
      res.json(await modelService.suggest({ text: req.body.text }));
    } catch (error) {
      next(error);
    }
  });

  const dist = path.join(process.cwd(), 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
  }

  app.use((req, res, next) => {
    if (req.path.startsWith('/api/') || req.method !== 'GET') {
      return res.status(404).json({ error: 'Not found' });
    }
    const index = path.join(dist, 'index.html');
    if (fs.existsSync(index)) return res.sendFile(index);
    next();
  });

  app.use((error, _req, res, _next) => {
    const status = error.status || (error instanceof SyntaxError ? 400 : 500);
    if (status >= 500) console.error(error);
    if (error instanceof SyntaxError) {
      return res.status(400).json({ error: 'Request JSON is invalid' });
    }
    res.status(status).json({ error: status === 500 ? 'Something went wrong. Please try again.' : error.message });
=======
const express = require('express');
const session = require('express-session');
const { createApiRouter } = require('./routes/api');

function createApp(db, modelClient) {
  const app = express();

  app.use(express.json());
  app.use(session({
    secret: process.env.SESSION_SECRET || 'development-only-session-secret',
    resave: false,
    saveUninitialized: false,
  }));

  app.get('/signin', (req, res) => {
    res.status(200).json({ signInRequired: true });
  });

  app.use('/api', createApiRouter(db, modelClient));

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    res.status(error.status || 500).json({ error: error.message || 'Internal server error' });
>>>>>>> 5bc37d558e7e7335198d5236853142046212e4ab
  });

  return app;
}
<<<<<<< HEAD
=======

module.exports = { createApp };
>>>>>>> 5bc37d558e7e7335198d5236853142046212e4ab
