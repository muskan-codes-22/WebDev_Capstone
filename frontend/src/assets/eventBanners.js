export const CATEGORY_THEMES = {
  Music: {
    defaultImage: "/events/music-night.jpg",
    tagline: "Concerts & Live Music",
  },
  Technology: {
    defaultImage: "/events/tech-summit.jpg",
    tagline: "Tech & Conferences",
  },
  Sports: {
    defaultImage: "/events/cricket-cup.jpg",
    tagline: "Matches & Tournaments",
  },
  Workshop: {
    defaultImage: "/events/design-workshop.jpg",
    tagline: "Hands-on Workshops",
  },
  Arts: {
    defaultImage: "/events/acoustic-comedy.jpg",
    tagline: "Comedy, Theatre & Arts",
  },
  Business: {
    defaultImage: "/events/startup-conclave.jpg",
    tagline: "Startups & Networking",
  },
  Other: {
    defaultImage: "/events/cloud-bootcamp.jpg",
    tagline: "Featured Experiences",
  },
};

export const getCategoryTheme = (category) => {
  return CATEGORY_THEMES[category] || CATEGORY_THEMES.Other;
};

export const getDateBadgeParts = (dateValue) => {
  if (!dateValue) return { month: "TBD", day: "--" };
  const date = new Date(dateValue);
  const month = date
    .toLocaleString("en-US", { month: "short" })
    .toUpperCase();
  const day = String(date.getDate()).padStart(2, "0");
  return { month, day };
};
