const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// --- Email Transporter ---
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'preethihja@gmail.com',      // Owner Email
        pass: 'YOUR_APP_PASSWORD_HERE'     // App password (not login password)
    }
});

// --- Appointment Handler ---
app.post('/api/book-appointment', async (req, res) => {
    const { name, email, phone, date, time, isoDate } = req.body;

    console.log(`📩 New Appointment Booking: ${name}`);

    // --- GENERATE GOOGLE CALENDAR LINK ---
    const startDateTime = new Date(isoDate);

    const timeParts = time.match(/(\d+):(\d+) (AM|PM)/);
    if (timeParts) {
        let hours = parseInt(timeParts[1]);
        const minutes = parseInt(timeParts[2]);
        const amp = timeParts[3];

        if (amp === 'PM' && hours < 12) hours += 12;
        if (amp === 'AM' && hours === 12) hours = 0;

        startDateTime.setHours(hours, minutes, 0);
    }

    const endDateTime = new Date(startDateTime);
    endDateTime.setMinutes(endDateTime.getMinutes() + 30);

    const formatGCal = (d) => d.toISOString().replace(/-|:|\.\d\d\d/g, "");
    const gCalUrl =
        `https://calendar.google.com/calendar/render?action=TEMPLATE` +
        `&text=Consultation+With+Heavenly+Joy+Accountants` +
        `&dates=${formatGCal(startDateTime)}/${formatGCal(endDateTime)}` +
        `&details=Client:+${name}%0AEmail:+${email}%0APhone:+${phone}` +
        `&location=Video+Call&sf=true&output=xml`;

    // --------------------------------------------------
    // 📧 EMAIL 1 — OWNER NOTIFICATION
    // --------------------------------------------------
    const ownerMail = {
        from: `"HJA Booking System" <preethihja@gmail.com>`,
        to: "preethihja@gmail.com",
        subject: `📌 New Appointment Booked by ${name} (${date})`,
        html: `
            <h2>New Appointment Confirmed</h2>
            <p><b>Client Name:</b> ${name}</p>
            <p><b>Email:</b> ${email}</p>
            <p><b>Phone:</b> ${phone}</p>
            <br/>
            <p><b>Date:</b> ${date}</p>
            <p><b>Time:</b> ${time}</p>
            <br/>
            <p><b>Google Calendar Link:</b></p>
            <a href="${gCalUrl}" target="_blank">${gCalUrl}</a>
            <br/><br/>
            <p>— Automated Booking System</p>
        `
    };

    // --------------------------------------------------
    // 📧 EMAIL 2 — CLIENT CONFIRMATION
    // --------------------------------------------------
    const clientMail = {
        from: `"Heavenly Joy Accountants" <preethihja@gmail.com>`,
        to: email,
        subject: `Your Appointment is Confirmed – ${date}`,
        html: `
            <h2>Hello ${name},</h2>
            <p>Your appointment with <b>Heavenly Joy Accountants</b> is confirmed.</p>

            <h3>Appointment Details:</h3>
            <p><b>Date:</b> ${date}</p>
            <p><b>Time:</b> ${time}</p>

            <br/>
            <p>Add to your Google Calendar:</p>
            <a href="${gCalUrl}" target="_blank">${gCalUrl}</a>

            <br/><br/>
            <p>Thank you for booking with us!<br/>
            If you need changes, simply reply to this email.</p>

            <p>— Heavenly Joy Accountants</p>
        `
    };

    // --------------------------------------------------
    // 📤 SEND EMAILS
    // --------------------------------------------------
    try {
        await transporter.sendMail(ownerMail);
        console.log("✔️ Owner notified");

        await transporter.sendMail(clientMail);
        console.log("✔️ Client notified");

        return res.status(200).json({
            success: true,
            message: "Emails sent to both owner & client",
            gCalUrl
        });
    } catch (error) {
        console.error("❌ Email Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to send one or more emails"
        });
    }
});

// --- START SERVER ---
app.listen(PORT, () => {
    console.log(`🚀 Backend running at http://localhost:${3000}`);
});
