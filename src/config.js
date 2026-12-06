export function loadConfig(env = process.env) {
  const required = ['DATABASE_URL', 'SESSION_SECRET'];
  for (const name of required) {
    if (!env[name] || env[name].trim() === '') {
      throw new Error(`missing ${name}: see .env.example`);
    }
  }

  return {
    databaseUrl: env.DATABASE_URL,
    sessionSecret: env.SESSION_SECRET,
    publicBaseUrl: env.PUBLIC_BASE_URL || `http://localhost:${env.PORT || 3000}`,
    port: Number(env.PORT || 3000),
    googleClientId: env.GOOGLE_CLIENT_ID || '',
    googleClientSecret: env.GOOGLE_CLIENT_SECRET || '',
    modelKey: env.GEMINI_API_KEY || '',
    modelName: env.MODEL_NAME || 'gemini-2.5-flash',
  };
}
