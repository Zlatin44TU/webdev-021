const express = require('express');
const labService = require('../services/labService');
const authService = require('../services/authService');

function requireUser(req, res, next) {
  if (!req.session.user) {
    return res.redirect('/signin');
  }
  next();
}

function createApiRouter(db, modelClient) {
  const router = express.Router();

  router.post('/auth/signup', (req, res, next) => {
    try {
      const user = authService.signUp(db, req.body.email, req.body.password, req.body.role);
      req.session.user = { id: user.id, email: user.email, role: user.role };
      res.status(201).json({ id: user.id, email: user.email, role: user.role });
    } catch (error) { next(error); }
  });

  router.post('/auth/signin', (req, res, next) => {
    try {
      const user = authService.signIn(db, req.body.email, req.body.password);
      req.session.user = { id: user.id, email: user.email, role: user.role };
      res.json({ id: user.id, email: user.email, role: user.role });
    } catch (error) { next(error); }
  });

  router.post('/auth/google', (req, res, next) => {
    try {
      const user = authService.signInWithProvider(db, req.body);
      req.session.user = { id: user.id, email: user.email, role: user.role };
      res.json({ id: user.id, email: user.email, role: user.role });
    } catch (error) { next(error); }
  });

  router.get('/sessions', requireUser, (req, res, next) => {
    try { res.json(labService.listLabSessions(db, req.session.user)); }
    catch (error) { next(error); }
  });

  router.get('/sessions/:id', requireUser, (req, res, next) => {
    try { res.json(labService.getLabSession(db, req.session.user, Number(req.params.id))); }
    catch (error) { next(error); }
  });

  router.post('/sessions/:id/bookings', requireUser, (req, res, next) => {
    try { res.status(201).json(labService.createLabBooking(db, req.session.user, Number(req.params.id))); }
    catch (error) { next(error); }
  });

  router.delete('/sessions/:id/bookings/me', requireUser, (req, res, next) => {
    try { res.json(labService.cancelLabBooking(db, req.session.user, Number(req.params.id))); }
    catch (error) { next(error); }
  });

  router.get('/bookings/me', requireUser, (req, res, next) => {
    try { res.json(labService.getStudentBookings(db, req.session.user)); }
    catch (error) { next(error); }
  });

  router.post('/staff/sessions', requireUser, (req, res, next) => {
    try { res.status(201).json(labService.createLabSession(db, req.session.user, req.body)); }
    catch (error) { next(error); }
  });

  router.post('/staff/sessions/:id/cancel', requireUser, (req, res, next) => {
    try { res.json(labService.cancelLabSession(db, req.session.user, Number(req.params.id))); }
    catch (error) { next(error); }
  });

  router.post('/suggestions', requireUser, async (req, res) => {
    const result = await modelClient(req.body.requirement, labService.listLabSessions(db, req.session.user));
    res.json(result);
  });

  return router;
}

module.exports = { createApiRouter, requireUser };
