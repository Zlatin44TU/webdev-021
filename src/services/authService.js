const authData = require('../data/authData');

function signUp(db, email, password, role = 'student') {
  if (!email || !password) {
    const error = new Error('Email and password are required');
    error.status = 400;
    throw error;
  }
  if (authData.findUserByEmail(db, email)) {
    const error = new Error('An account already exists for this email');
    error.status = 409;
    throw error;
  }
  return authData.createUser(db, email, password, role);
}

function signIn(db, email, password) {
  const user = authData.verifyPassword(db, email, password);
  if (!user) {
    const error = new Error('Invalid email or password');
    error.status = 401;
    throw error;
  }
  return user;
}

function signInWithProvider(db, identity) {
  if (!identity?.providerAccountId || !identity.email) {
    const error = new Error('Provider identity is incomplete');
    error.status = 400;
    throw error;
  }

  if (identity.providerVerified && identity.ownerVerified) {
    const linked = authData.linkVerifiedProvider(db, identity.provider || 'google', identity.providerAccountId, identity.email);
    if (linked) return linked;
  }

  return authData.createProviderAccount(db, identity.provider || 'google', identity.providerAccountId, identity.email);
}

module.exports = { signUp, signIn, signInWithProvider };
