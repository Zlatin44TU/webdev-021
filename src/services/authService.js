import bcrypt from 'bcryptjs';

export function createAuthService(repository) {
  return {
    async register({ email, password, name }) {
      if (!email || !password || !name) {
        throw Object.assign(new Error('Email, password and name are required'), { status: 400 });
      }
      const existing = await repository.findUserByEmail(email.toLowerCase());
      if (existing) throw Object.assign(new Error('An account already exists for this email'), { status: 409 });
      if (password.length < 8) {
        throw Object.assign(new Error('Password must contain at least 8 characters'), { status: 400 });
      }
      const passwordHash = await bcrypt.hash(password, 12);
      return repository.createUser({
        email: email.toLowerCase(),
        passwordHash,
        name,
        googleId: null,
      });
    },
    async login({ email, password }) {
      const user = await repository.findUserByEmail(email?.toLowerCase());
      if (!user?.password_hash) {
        throw Object.assign(new Error('Invalid email or password'), { status: 401 });
      }
      const valid = await bcrypt.compare(password || '', user.password_hash);
      if (!valid) throw Object.assign(new Error('Invalid email or password'), { status: 401 });
      return user;
    },
  };
}
