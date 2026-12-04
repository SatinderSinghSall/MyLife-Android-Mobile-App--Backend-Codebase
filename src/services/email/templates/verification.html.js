export const verificationEmailTemplate = ({ name, otp, expiryMinutes }) => {
  const safeName = String(name).replace(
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

  return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport"
              content="width=device-width, initial-scale=1.0">
    </head>

    <body style="
        margin:0;
        padding:30px 15px;
        background:#f4f5f9;
        font-family:Arial,sans-serif;
    ">

        <div style="
            max-width:500px;
            margin:auto;
            padding:35px;
            background:#ffffff;
            border-radius:16px;
        ">

            <h1 style="
                color:#635bdb;
                text-align:center;
            ">MyLife</h1>

            <h2>Hello ${safeName},</h2>

            <p>
                Thank you for registering with MyLife.
                Please verify your email address using
                the OTP below.
            </p>

            <div style="
                margin:30px 0;
                padding:20px;
                background:#f1f0ff;
                border-radius:12px;
                text-align:center;
            ">

                <h1 style="
                    letter-spacing:8px;
                    color:#5147c9;
                ">${otp}</h1>

            </div>

            <p>
                This OTP expires in
                <strong>${expiryMinutes} minutes</strong>.
            </p>

            <p>
                If you did not create a MyLife account,
                please ignore this email.
            </p>

            <hr>

            <p style="
                color:#888;
                text-align:center;
                font-size:12px;
            ">
                MyLife – Your Personal Assistant
            </p>

        </div>

    </body>
    </html>
    `;
};
