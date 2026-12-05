const nodemailer = require("nodemailer");

/**
 * Checks whether real SMTP credentials are set in backend/.env.
 */
const hasRealEmailConfig = () => {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;
  return (
    Boolean(user) &&
    Boolean(pass) &&
    user !== "your_email@gmail.com" &&
    pass !== "your_app_password"
  );
};

/**
 * Creates a Nodemailer transporter.
 * - Uses configured SMTP credentials when provided in .env.
 * - Falls back to a free Ethereal test inbox during development so emails
 *   can still be tested and previewed without real Gmail credentials.
 */
const createTransporter = async () => {
  if (hasRealEmailConfig()) {
    const port = Number(process.env.EMAIL_PORT) || 587;
    return {
      transporter: nodemailer.createTransport({
        host: process.env.EMAIL_HOST || "smtp.gmail.com",
        port,
        secure: port === 465,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      }),
      isTestAccount: false,
    };
  }

  const testAccount = await nodemailer.createTestAccount();
  return {
    transporter: nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    }),
    isTestAccount: true,
  };
};

/**
 * Sends a booking confirmation email containing event details and ticketCode.
 */
const sendBookingConfirmationEmail = async (booking) => {
  try {
    if (!booking?.user?.email || !booking?.event) {
      return { sent: false, previewUrl: null };
    }

    const { transporter, isTestAccount } = await createTransporter();
    const formattedDate = new Date(booking.event.date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    const mailOptions = {
      from: process.env.EMAIL_FROM || '"EventEase" <noreply@eventease.com>',
      to: booking.user.email,
      subject: `Booking Confirmed: ${booking.event.title} (${booking.ticketCode})`,
      text: [
        `Hi ${booking.user.name},`,
        "",
        `Your booking for "${booking.event.title}" is confirmed!`,
        `Ticket Code: ${booking.ticketCode}`,
        `Date: ${formattedDate}`,
        `Venue: ${booking.event.venue}`,
        `Quantity: ${booking.quantity}`,
        `Total Amount: Rs. ${booking.totalAmount}`,
        "",
        "Please keep your unique Ticket Code ready at the venue.",
        "- EventEase Team",
      ].join("\n"),
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 10px;">
          <h2 style="color: #4f46e5; margin-top: 0;">EventEase Booking Confirmed!</h2>
          <p>Hi <strong>${booking.user.name}</strong>,</p>
          <p>Your tickets for <strong>${booking.event.title}</strong> are confirmed.</p>
          <div style="background: #f8fafc; padding: 14px; border-radius: 8px; margin: 16px 0;">
            <p style="margin: 6px 0;"><strong>Ticket Code:</strong> <span style="color: #4f46e5; font-size: 16px;">${booking.ticketCode}</span></p>
            <p style="margin: 6px 0;"><strong>Date:</strong> ${formattedDate}</p>
            <p style="margin: 6px 0;"><strong>Venue:</strong> ${booking.event.venue}</p>
            <p style="margin: 6px 0;"><strong>Tickets:</strong> ${booking.quantity}</p>
            <p style="margin: 6px 0;"><strong>Total Paid:</strong> Rs. ${booking.totalAmount}</p>
          </div>
          <p style="color: #64748b; font-size: 13px;">Show your unique Ticket Code at entry. Thank you for booking with EventEase!</p>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    const previewUrl = isTestAccount ? nodemailer.getTestMessageUrl(info) : null;

    if (previewUrl) {
      console.log(`Ethereal Email Preview URL: ${previewUrl}`);
    } else {
      console.log(`Confirmation email sent to ${booking.user.email}`);
    }

    return { sent: true, previewUrl };
  } catch (error) {
    // Log email failure without breaking an already-saved booking
    console.error("Nodemailer error:", error.message);
    return { sent: false, previewUrl: null };
  }
};

module.exports = {
  sendBookingConfirmationEmail,
};
