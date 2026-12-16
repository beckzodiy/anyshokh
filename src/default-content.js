// Starting content. The admin panel saves its own copy to R2 (content.json),
// which replaces this as soon as Shohruh clicks Save for the first time.
export const DEFAULT_CONTENT = {
  hero: {
    bigText: "SHOHRUH",
    bigTextMobile: "SHOKH",
    eyebrow: "Video Editor · Videographer · SMM",
    right: "Based in Denmark · Available in Dubai",
    portrait: "/assets/hero-portrait.webp",
  },
  about: {
    title: "Behind\nthe screen.",
    text: "I'm SHOKH — an SMM specialist and video editor. I help brands grow through creative content, strategic social media and powerful visuals.\n\nLet's turn ideas into something great.",
    photo: "/assets/shohruh.jpg",
    languages: "Uzbek · English · Russian · Turkish · Korean",
    basedIn: "Denmark · available for Dubai and remote work",
  },
  services: [
    { title: "Social media management", text: "" },
    { title: "Video editing", text: "" },
    { title: "Content creation", text: "" },
    { title: "Reels & short-form video", text: "" },
  ],
  works: [
    {
      id: "automotive-edit",
      title: "Automotive Edit",
      client: "",
      category: "Video Editing",
      type: "file",
      src: "/assets/works/automotive-edit.mp4",
      thumb: "/assets/works/automotive-edit.jpg",
      orientation: "horizontal",
      duration: 8,
    },
  ],
  tools: ["Pr", "Ae", "Ps", "CapCut", "Canva"],
  contact: {
    email: "anyshokh@icloud.com",
    whatsapp: "4541147171",
    instagram: "",
    tiktok: "",
    youtube: "",
    telegram: "",
    linkedin: "",
  },
  showreel: "",
};
