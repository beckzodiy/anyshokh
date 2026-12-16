// Starting content. The admin panel saves its own copy to R2 (content.json),
// which replaces this as soon as Shohruh clicks Save for the first time.
export const DEFAULT_CONTENT = {
  hero: {
    eyebrow: "Video editor · Videographer · SMM",
    title: "Videos that\n*stop the* scroll.",
    lead: "I'm Shohruh. I shoot and edit videos and run social media for restaurants, cafés and small businesses.",
  },
  ticker: ["Reels", "Promo videos", "Food & venues", "Social media", "Targeted ads"],
  services: [
    { title: "Video shooting", text: "On-location shooting of food, venues, products and people, planned around what you want to sell." },
    { title: "Video editing", text: "Cuts, pacing, color, music and captions that keep people watching to the end." },
    { title: "Reels & short-form", text: "Vertical videos made for Instagram, TikTok and Shorts, with a hook in the first seconds." },
    { title: "Social media (SMM)", text: "Content planning, posting and page management, so your page stays active and on-brand." },
    { title: "Targeted ads", text: "Paid campaigns on Instagram and Facebook aimed at the customers you actually want." },
  ],
  process: [
    { title: "Brief", text: "We agree on the goal, the audience and the deadline." },
    { title: "Shoot", text: "I film on location or work with the footage you have." },
    { title: "Edit", text: "You get a first cut and one round of changes." },
    { title: "Publish", text: "Ready-to-post files, or I post and promote them for you." },
  ],
  about: {
    title: "Hi, I'm Shohruh.",
    text: "I'm a video editor, videographer and social media marketer from Uzbekistan, now based in Denmark. I've made videos and run social media for small businesses in Uzbekistan.\n\nI've also spent over three years working in restaurants, so I know hospitality from the inside. That's why food and venue content is my favorite to make.",
    photo: "/assets/shohruh.jpg",
    languages: "Uzbek · English · Russian · Turkish · Korean",
    basedIn: "Denmark · available for Dubai and remote work",
  },
  contact: {
    heading: "Got a project?\n*Let's talk.*",
    email: "anyshokh@icloud.com",
    whatsapp: "4541147171",
    instagram: "",
    tiktok: "",
    telegram: "",
  },
  showreel: "",
  works: [],
};
