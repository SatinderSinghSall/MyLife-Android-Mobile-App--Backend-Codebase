const escapeHtml = (value = "") =>
  String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );

export const passwordResetEmailTemplate = ({ name, otp }) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your MyLife password</title>
</head>
<body style="margin:0;padding:30px;background:#f4f5f7;font-family:Arial,sans-serif;">
  <div style="max-width:520px;margin:auto;background:#ffffff;padding:32px;border-radius:12px;">
    <h1 style="color:#222;text-align:center;">MyLife</h1>
    <h2 style="color:#222;">Password reset request</h2>
    <p>Hello ${escapeHtml(name)},</p>
    <p>Use this verification code to reset your MyLife password:</p>
    <div style="margin:28px 0;text-align:center;font-size:32px;font-weight:bold;letter-spacing:8px;">
      ${escapeHtml(otp)}
    </div>
    <p>This code expires in 5 minutes. If you did not request a password reset, you can ignore this email.</p>
    <p style="color:#777;font-size:12px;">MyLife Personal Assistant</p>
  </div>
</body>
</html>
`;
