const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('FATAL: JWT_SECRET environment variable is not configured in .env.');
  }
  return secret;
};

module.exports = { getJwtSecret };
