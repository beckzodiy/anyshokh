/*
  ANYSHOKH — site settings and video list.
  This is the only file you need to edit to update the portfolio.
*/
window.SITE = {
  name: "Shohruhbek Kodirov",
  shortName: "Shohruh",
  email: "anyshokh@icloud.com",
  whatsapp: "4541147171",        // digits only, with country code
  instagram: "",                 // e.g. "https://instagram.com/yourhandle" (leave "" to hide)
  tiktok: "",                    // e.g. "https://tiktok.com/@yourhandle"
  telegram: "",                  // e.g. "https://t.me/yourhandle"

  // Optional background showreel for the top of the page:
  // put a short, muted mp4 in /videos and write its path here, e.g. "videos/showreel.mp4"
  showreel: "",

  /*
    WORKS — add one block per video. Newest first.

    type:        "youtube" | "vimeo" | "file"
    src:         YouTube link (normal, youtu.be or Shorts), Vimeo link, or a file path like "videos/cafe.mp4"
    orientation: "vertical" (reels, 9:16) or "horizontal" (16:9)
    thumb:       optional cover image path, e.g. "thumbs/cafe.jpg" (YouTube makes its own)
    category:    short tag used for the filter buttons, e.g. "Reels", "Food", "Commercial"

    Example:
    {
      title: "Grand opening reel",
      client: "Café name, Andijan",
      category: "Food",
      type: "youtube",
      src: "https://youtube.com/shorts/VIDEO_ID",
      orientation: "vertical",
      thumb: ""
    },
  */
  works: [
  ]
};
