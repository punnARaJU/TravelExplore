const crypto = require('crypto');

const ITERATIONS = 210000;
const KEY_LENGTH = 64;
const DIGEST = 'sha512';

const hashPassword = (password) =>
  new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');

    crypto.pbkdf2(password, salt, ITERATIONS, KEY_LENGTH, DIGEST, (error, key) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(`pbkdf2$${ITERATIONS}$${salt}$${key.toString('hex')}`);
    });
  });

const verifyPassword = (password, storedHash) =>
  new Promise((resolve, reject) => {
    const [scheme, iterations, salt, hash] = String(storedHash || '').split('$');

    if (scheme !== 'pbkdf2' || !iterations || !salt || !hash) {
      resolve(false);
      return;
    }

    crypto.pbkdf2(password, salt, Number(iterations), KEY_LENGTH, DIGEST, (error, key) => {
      if (error) {
        reject(error);
        return;
      }

      const expected = Buffer.from(hash, 'hex');
      const actual = Buffer.from(key.toString('hex'), 'hex');
      resolve(expected.length === actual.length && crypto.timingSafeEqual(expected, actual));
    });
  });

module.exports = { hashPassword, verifyPassword };
