const crypto = require('crypto');

const createPasswordResetToken = () => {
  const token = crypto.randomBytes(32).toString('hex');
  return {
    token,
    tokenHash: hashPasswordResetToken(token),
  };
};

const hashPasswordResetToken = (token) =>
  crypto.createHash('sha256').update(String(token)).digest('hex');

module.exports = {
  createPasswordResetToken,
  hashPasswordResetToken,
};
