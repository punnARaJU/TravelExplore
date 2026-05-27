const { config } = require('../config/env');

async function sendPasswordResetEmail({ to, resetUrl }) {
  if (!config.resendApiKey) {
    if (!config.isProduction) {
      console.log(`Password reset link for ${to}: ${resetUrl}`);
      return { delivered: false, devLogged: true };
    }

    throw new Error('Password reset email provider is not configured.');
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.resendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: config.resetEmailFrom,
      to,
      subject: 'Reset your TravelExplore password',
      html: `
        <p>Hello,</p>
        <p>Use this link to reset your TravelExplore password:</p>
        <p><a href="${resetUrl}">Reset password</a></p>
        <p>This link expires in ${config.passwordResetTokenMinutes} minutes.</p>
        <p>If you did not request this, you can ignore this email.</p>
      `,
      text: `Reset your TravelExplore password: ${resetUrl}\n\nThis link expires in ${config.passwordResetTokenMinutes} minutes.`,
    }),
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = body?.message || body?.error || 'Password reset email could not be sent.';
    throw new Error(message);
  }

  return { delivered: true, id: body?.id };
}

module.exports = { sendPasswordResetEmail };
