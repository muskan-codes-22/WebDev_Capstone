const bcrypt = require("bcrypt");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const User = require("../models/User");
const Event = require("../models/Event");
const Booking = require("../models/Booking");
const Review = require("../models/Review");

dotenv.config();

const futureDateAt = (daysOffset, hour, minute = 0) => {
  const target = new Date();
  target.setDate(target.getDate() + daysOffset);
  target.setHours(hour, minute, 0, 0);
  return target;
};

const defaultFaqs = (refundPolicy) => [
  {
    q: "What is the cancellation and refund policy?",
    a: refundPolicy || "Tickets can be cancelled from My Bookings any time before the event starts for a full ticket refund.",
  },
  {
    q: "What should I carry to the venue?",
    a: "Bring your digital QR pass (available in My Bookings) along with a valid government or student photo ID.",
  },
  {
    q: "Are re-entry or gate transfers permitted?",
    a: "Entry gates open 45 minutes before the scheduled start. Single-entry scanning applies per ticket code.",
  },
];

const sampleEventsData = (organizerId) => [
  {
    title: "Sunburn Campus Live Music Night",
    description:
      "Experience an electrifying evening of live indie bands, DJ sets, laser light shows, and food stalls under the stars. Doors open at 6:15 PM with exclusive student merchandise counters.",
    category: "Music",
    date: futureDateAt(5, 19, 0),
    venue: "Central Open Amphitheatre, Gurugram",
    price: 499,
    totalTickets: 250,
    availableTickets: 184,
    imageUrl: "/events/music-night.jpg",
    duration: "4 hours",
    language: "Hindi & English",
    ageLimit: "16+",
    highlights: [
      "Live 3-hour multi-artist concert set",
      "Synchronized stage lighting & laser production",
      "Curated street food & beverage stalls inside the arena",
      "Instant QR e-ticket entry at Gate A & B",
    ],
    schedule: [
      { time: "6:15 PM", label: "Gates open & wristband check-in" },
      { time: "7:00 PM", label: "Opening indie band performance" },
      { time: "8:30 PM", label: "Headliner live DJ & light show" },
      { time: "10:45 PM", label: "Finale encore & wrap-up" },
    ],
    artists: [
      { name: "Kabir Sen", role: "Headliner DJ" },
      { name: "The Echo Collective", role: "Indie Rock Band" },
      { name: "Tara Nair", role: "Live Vocalist" },
    ],
    faqs: defaultFaqs(),
    mapUrl: "https://maps.google.com/maps?q=Gurugram+Sector+29&output=embed",
    organizer: organizerId,
  },
  {
    title: "MERN Stack & AI Developer Summit",
    description:
      "Full-day technical conference featuring live architecture deep dives, Node.js performance workshops, AI API integrations, and networking with industry engineers.",
    category: "Technology",
    date: futureDateAt(8, 10, 0),
    venue: "TechHub Auditorium, Sector 44, Gurugram",
    price: 299,
    totalTickets: 180,
    availableTickets: 16,
    imageUrl: "/events/tech-summit.jpg",
    duration: "6 hours",
    language: "English",
    ageLimit: "All ages",
    highlights: [
      "Hands-on MERN & Socket.IO scalability sessions",
      "Live Q&A with senior full-stack architects",
      "Lunch, coffee breaks & digital participation certificate",
      "Networking lounge for internship & project showcases",
    ],
    schedule: [
      { time: "9:15 AM", label: "Registration & morning coffee" },
      { time: "10:00 AM", label: "Keynote: Modern Full-Stack Systems" },
      { time: "1:00 PM", label: "Networking lunch & demo booths" },
      { time: "2:15 PM", label: "AI APIs & real-time architectures" },
      { time: "4:00 PM", label: "Closing panel & certificates" },
    ],
    artists: [
      { name: "Rohan Kulkarni", role: "Staff Engineer" },
      { name: "Ananya Iyer", role: "AI Product Lead" },
      { name: "Devansh Verma", role: "Cloud Architect" },
    ],
    faqs: defaultFaqs(),
    mapUrl: "https://maps.google.com/maps?q=Sector+44+Gurugram&output=embed",
    organizer: organizerId,
  },
  {
    title: "Inter-University Premier Cricket Cup",
    description:
      "Watch the high-energy T20 championship finals under floodlights! Includes complimentary fan wristbands, live commentary, and halftime entertainment.",
    category: "Sports",
    date: futureDateAt(10, 19, 30),
    venue: "Victory Sports Arena, New Delhi",
    price: 199,
    totalTickets: 400,
    availableTickets: 295,
    imageUrl: "/events/cricket-cup.jpg",
    duration: "3.5 hours",
    language: "English & Hindi",
    ageLimit: "All ages",
    highlights: [
      "Floodlit T20 university championship finals",
      "Complimentary fan zone wristbands & face paint booth",
      "Live stadium commentary & giant replay screen",
    ],
    schedule: [
      { time: "6:45 PM", label: "Stadium gates open" },
      { time: "7:30 PM", label: "First innings kick-off" },
      { time: "9:00 PM", label: "Halftime music & fan contest" },
      { time: "11:00 PM", label: "Trophy presentation" },
    ],
    artists: [],
    faqs: defaultFaqs(),
    mapUrl: "https://maps.google.com/maps?q=New+Delhi+Stadium&output=embed",
    organizer: organizerId,
  },
  {
    title: "UI/UX & Figma Design Sprint Workshop",
    description:
      "A hands-on 4-hour design workshop covering modern product typography, wireframing, interactive prototyping, and portfolio case study storytelling.",
    category: "Workshop",
    date: futureDateAt(12, 14, 0),
    venue: "Innovation Lab 302, Block B, Gurugram",
    price: 0,
    totalTickets: 60,
    availableTickets: 14,
    imageUrl: "/events/design-workshop.jpg",
    duration: "4 hours",
    language: "English",
    ageLimit: "All ages",
    highlights: [
      "Build a clickable mobile prototype in Figma from scratch",
      "1-on-1 portfolio & resume review with mentors",
      "Free starter UI kit & design system templates",
    ],
    schedule: [
      { time: "1:45 PM", label: "Check-in & Figma setup" },
      { time: "2:00 PM", label: "Wireframing & component systems" },
      { time: "4:00 PM", label: "Interactive prototyping sprint" },
      { time: "5:45 PM", label: "Team showcase & feedback" },
    ],
    artists: [
      { name: "Meera Kapoor", role: "Lead Product Designer" },
      { name: "Siddharth Rao", role: "Design Systems Mentor" },
    ],
    faqs: defaultFaqs(),
    mapUrl: "https://maps.google.com/maps?q=Sohna+Road+Gurugram&output=embed",
    organizer: organizerId,
  },
  {
    title: "Midnight Acoustic & Stand-Up Showcase",
    description:
      "An intimate evening blending soulful acoustic performances and fresh stand-up comedy sets by rising campus and city artists.",
    category: "Arts",
    date: futureDateAt(15, 20, 0),
    venue: "The Velvet Studio, Hauz Khas, New Delhi",
    price: 399,
    totalTickets: 90,
    availableTickets: 0,
    imageUrl: "/events/acoustic-comedy.jpg",
    duration: "2.5 hours",
    language: "Hindi & English",
    ageLimit: "18+",
    highlights: [
      "Candlelit intimate acoustic lounge seating",
      "4 back-to-back stand-up comedy sets",
      "Live waitlist alerts if any seats open up",
    ],
    schedule: [
      { time: "7:30 PM", label: "Doors open & seating" },
      { time: "8:00 PM", label: "Acoustic guitar opening set" },
      { time: "9:00 PM", label: "Stand-up comedy showcase" },
      { time: "10:30 PM", label: "Closing jam session" },
    ],
    artists: [
      { name: "Arjun Khanna", role: "Stand-up Comic" },
      { name: "Nisha Verma", role: "Acoustic Singer" },
    ],
    faqs: defaultFaqs(),
    mapUrl: "https://maps.google.com/maps?q=Hauz+Khas+New+Delhi&output=embed",
    organizer: organizerId,
  },
  {
    title: "Founders & Startup Pitch Conclave",
    description:
      "Connect with angel investors, startup founders, and product mentors. Watch 12 shortlisted student startups pitch live for seed grants.",
    category: "Business",
    date: futureDateAt(18, 11, 0),
    venue: "Grand Convention Hall, Cyber City, Gurugram",
    price: 599,
    totalTickets: 150,
    availableTickets: 110,
    imageUrl: "/events/startup-conclave.jpg",
    duration: "5 hours",
    language: "English",
    ageLimit: "18+",
    highlights: [
      "12 live startup pitches before active angel investors",
      "Fireside chat on early-stage fundraising",
      "Structured founder-investor speed networking",
    ],
    schedule: [
      { time: "10:30 AM", label: "Badge pickup & coffee" },
      { time: "11:00 AM", label: "Opening keynote & investor panel" },
      { time: "1:30 PM", label: "Lunch & startup showcase" },
      { time: "2:30 PM", label: "Live pitch finale & grant awards" },
    ],
    artists: [
      { name: "Vikram Malhotra", role: "Managing Partner, SeedFund" },
      { name: "Pooja Bansal", role: "Startup Founder" },
    ],
    faqs: defaultFaqs(),
    mapUrl: "https://maps.google.com/maps?q=DLF+Cyber+City+Gurugram&output=embed",
    organizer: organizerId,
  },
  {
    title: "Cloud Native & Docker Bootcamp",
    description:
      "Learn how to containerize full-stack apps, configure environment secrets, and deploy scalable services with hands-on guided labs.",
    category: "Technology",
    date: futureDateAt(21, 10, 30),
    venue: "Engineering Seminar Hall 1, Gurugram",
    price: 149,
    totalTickets: 100,
    availableTickets: 78,
    imageUrl: "/events/cloud-bootcamp.jpg",
    duration: "4.5 hours",
    language: "English",
    ageLimit: "All ages",
    highlights: [
      "Containerize Node.js & React apps with Docker",
      "Live cloud deployment & CI/CD walkthrough",
      "Guided debugging clinic with DevOps mentors",
    ],
    schedule: [
      { time: "10:00 AM", label: "Laptop check & Docker setup" },
      { time: "10:30 AM", label: "Containers & multi-stage builds" },
      { time: "1:00 PM", label: "Break & refreshments" },
      { time: "1:30 PM", label: "Live production deployment lab" },
    ],
    artists: [{ name: "Karan Bhatia", role: "DevOps Lead" }],
    faqs: defaultFaqs(),
    mapUrl: "https://maps.google.com/maps?q=Gurugram+University&output=embed",
    organizer: organizerId,
  },
  {
    title: "Urban Marathon & Fitness Carnival",
    description:
      "5K and 10K community run followed by live music, recovery zones, healthy brunch counters, and finisher medals for all participants.",
    category: "Sports",
    date: futureDateAt(25, 6, 0),
    venue: "Leisure Valley Park, Sector 29, Gurugram",
    price: 349,
    totalTickets: 300,
    availableTickets: 240,
    imageUrl: "/events/urban-marathon.jpg",
    duration: "4 hours",
    language: "English & Hindi",
    ageLimit: "12+",
    highlights: [
      "Timed 5K & 10K scenic park route",
      "Official finisher medal & dry-fit tee included",
      "Warm-up Zumba session & hydration stations",
    ],
    schedule: [
      { time: "5:30 AM", label: "Bib collection & group warm-up" },
      { time: "6:00 AM", label: "10K & 5K flag-off" },
      { time: "8:00 AM", label: "Medal ceremony & healthy brunch" },
    ],
    artists: [],
    faqs: defaultFaqs(),
    mapUrl: "https://maps.google.com/maps?q=Leisure+Valley+Park+Gurugram&output=embed",
    organizer: organizerId,
  },
  {
    title: "Bollywood & Sufi Indie Symphony",
    description:
      "An enchanting twilight concert featuring live Sufi vocals, sitar fusion, and acoustic indie bands under glowing amphitheatre string lights.",
    category: "Music",
    date: futureDateAt(7, 18, 30),
    venue: "Heritage Sandstone Amphitheatre, New Delhi",
    price: 599,
    totalTickets: 120,
    availableTickets: 48,
    imageUrl: "/events/sufi-indie.jpg",
    duration: "3 hours",
    language: "Hindi & Urdu",
    ageLimit: "All ages",
    highlights: [
      "Soulful Sufi & indie acoustic fusion orchestra",
      "Open-air heritage sandstone amphitheatre setting",
      "Artisanal chai & regional snacks available on-site",
    ],
    schedule: [
      { time: "6:00 PM", label: "Gates open & sunset seating" },
      { time: "6:30 PM", label: "Sitar & tabla instrumental prelude" },
      { time: "7:15 PM", label: "Main Bollywood & Sufi symphony set" },
      { time: "9:30 PM", label: "Evening conclusion" },
    ],
    artists: [
      { name: "Zoya Qureshi", role: "Lead Sufi Vocalist" },
      { name: "Raghav Joshi", role: "Sitar Virtuoso" },
    ],
    faqs: defaultFaqs(),
    mapUrl: "https://maps.google.com/maps?q=Qutub+Institutional+Area+New+Delhi&output=embed",
    organizer: organizerId,
  },
  {
    title: "Electric Pulse DJ & EDM Night",
    description:
      "High-energy electronic dance festival featuring headline DJs, synchronized laser shows, confetti drops, and late-night festival food stalls.",
    category: "Music",
    date: futureDateAt(14, 20, 30),
    venue: "Skyline Arena, Noida",
    price: 799,
    totalTickets: 300,
    availableTickets: 15,
    imageUrl: "/events/edm-night.jpg",
    duration: "4 hours",
    language: "English",
    ageLimit: "18+",
    highlights: [
      "30,000-watt festival sound rig & CO2 confetti cannons",
      "3 headline electronic artists back-to-back",
      "Dedicated VIP viewing deck & quick QR entry",
    ],
    schedule: [
      { time: "7:45 PM", label: "Arena entry & security check" },
      { time: "8:30 PM", label: "Warm-up progressive house set" },
      { time: "10:00 PM", label: "Main stage headliner DJ drop" },
      { time: "12:30 AM", label: "Closing laser finale" },
    ],
    artists: [
      { name: "DJ Kairo", role: "Headline Producer" },
      { name: "Maya V", role: "Bass & Synth Live" },
    ],
    faqs: defaultFaqs(),
    mapUrl: "https://maps.google.com/maps?q=Noida+Sector+18&output=embed",
    organizer: organizerId,
  },
  // Past event included so attendees can view and submit verified Reviews
  {
    title: "Campus Winter Acoustic Jam (Archive)",
    description:
      "A cozy winter evening of unplugged campus bands, hot cocoa stalls, and open-mic performances under warm string lights.",
    category: "Music",
    date: futureDateAt(-5, 19, 0),
    venue: "South Lawn Courtyard, New Delhi",
    price: 199,
    totalTickets: 100,
    availableTickets: 12,
    imageUrl: "/events/acoustic-comedy.jpg",
    duration: "2.5 hours",
    language: "Hindi & English",
    ageLimit: "All ages",
    highlights: [
      "Unplugged student bands & solo vocalists",
      "Complimentary warm cocoa bar",
      "Verified past event open for attendee reviews",
    ],
    schedule: [
      { time: "6:30 PM", label: "Doors open" },
      { time: "7:00 PM", label: "Unplugged sets begin" },
      { time: "9:30 PM", label: "Closing sing-along" },
    ],
    artists: [{ name: "Aanya & Trio", role: "Acoustic Ensemble" }],
    faqs: defaultFaqs(),
    mapUrl: "https://maps.google.com/maps?q=North+Campus+New+Delhi&output=embed",
    organizer: organizerId,
  },
];

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for seeding...");

    const passwordHash = await bcrypt.hash("password123", 10);

    const demoUsers = [
      {
        name: "Aarav Mehta (Organizer)",
        email: "organizer@eventease.dev",
        password: passwordHash,
        role: "organizer",
      },
      {
        name: "Riya Verma (User)",
        email: "user@eventease.dev",
        password: passwordHash,
        role: "user",
      },
      {
        name: "EventEase Admin",
        email: "admin@eventease.dev",
        password: passwordHash,
        role: "admin",
      },
    ];

    for (const demo of demoUsers) {
      await User.findOneAndUpdate(
        { email: demo.email },
        { $setOnInsert: demo },
        { upsert: true, returnDocument: "after" }
      );
    }

    const organizer = await User.findOne({ email: "organizer@eventease.dev" });
    const demoUser = await User.findOne({ email: "user@eventease.dev" });
    const seedList = sampleEventsData(organizer._id);

    for (const item of seedList) {
      await Event.findOneAndUpdate(
        { title: item.title },
        {
          $set: {
            imageUrl: item.imageUrl,
            date: item.date,
            duration: item.duration,
            language: item.language,
            ageLimit: item.ageLimit,
            highlights: item.highlights,
            schedule: item.schedule,
            faqs: item.faqs,
            artists: item.artists,
            mapUrl: item.mapUrl,
          },
          $setOnInsert: {
            description: item.description,
            category: item.category,
            venue: item.venue,
            price: item.price,
            totalTickets: item.totalTickets,
            availableTickets: item.availableTickets,
            organizer: item.organizer,
          },
        },
        { upsert: true, returnDocument: "after" }
      );
    }

    // Ensure the past event has a confirmed booking for demoUser & 1 sample review
    const pastEvent = await Event.findOne({
      title: "Campus Winter Acoustic Jam (Archive)",
    });

    if (pastEvent && demoUser) {
      await Booking.findOneAndUpdate(
        { user: demoUser._id, event: pastEvent._id },
        {
          $setOnInsert: {
            user: demoUser._id,
            event: pastEvent._id,
            quantity: 2,
            totalAmount: 398,
            bookingStatus: "confirmed",
            ticketCode: "EVT-PAST-2026",
          },
        },
        { upsert: true, returnDocument: "after" }
      );

      await Review.findOneAndUpdate(
        { user: organizer._id, event: pastEvent._id },
        {
          $setOnInsert: {
            user: organizer._id,
            event: pastEvent._id,
            rating: 5,
            comment:
              "Amazing atmosphere, great sound quality, and super smooth QR check-in at the gate!",
          },
        },
        { upsert: true, returnDocument: "after" }
      );
    }

    console.log(`Synced ${seedList.length} sample events with rich details.`);
    console.log("\nDemo Credentials (password for all: password123):");
    console.log("  User:      user@eventease.dev");
    console.log("  Organizer: organizer@eventease.dev");
    console.log("  Admin:     admin@eventease.dev");
  } catch (error) {
    console.error("Seed error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedDatabase();
