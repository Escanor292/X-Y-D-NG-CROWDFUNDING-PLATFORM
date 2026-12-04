// Complete Campaign Taxonomy Data - VIETNAMESE VERSION
import type { TaxonomyData, StarterTag, MainCategory, CategoryTaxonomy } from "@/types/taxonomy";
import { VIETNAMESE_LABELS, applyVietnameseLabels } from "./taxonomy-labels-vi";

// ============================================
// ALL STARTER TAGS POOL - VIETNAMESE
// ============================================
const ALL_STARTER_TAGS_RAW: StarterTag[] = [
  // Loại nội dung
  { id: "truyen-tranh", label: "Comics", group: "Content type" },
  { id: "comic", label: "Comic", group: "Content type" },
  { id: "manga", label: "Manga", group: "Content type" },
  { id: "webtoon", label: "Webtoon", group: "Content type" },
  { id: "minh-hoa", label: "Illustration", group: "Content type" },
  { id: "tranh-ve", label: "Drawing", group: "Content type" },
  { id: "artbook", label: "Artbook", group: "Content type" },
  { id: "phim-ngan", label: "Short film", group: "Content type" },
  { id: "am-nhac", label: "Music", group: "Content type" },
  { id: "album", label: "Album", group: "Content type" },
  { id: "video-game", label: "Video game", group: "Content type" },
  { id: "board-game", label: "Board game", group: "Content type" },
  { id: "hoc-lieu", label: "Learning materials", group: "Content type" },
  { id: "khoa-hoc", label: "Course", group: "Content type" },
  { id: "sach", label: "Book", group: "Content type" },
  { id: "giao-trinh", label: "Textbook", group: "Content type" },
  { id: "thiet-bi", label: "Equipment", group: "Content type" },
  { id: "phan-mem", label: "Software", group: "Content type" },
  { id: "ung-dung", label: "App", group: "Content type" },
  { id: "dich-vu", label: "Service", group: "Content type" },
  { id: "san-pham-vat-ly", label: "Physical product", group: "Content type" },
  { id: "nong-san", label: "Farm produce", group: "Content type" },
  { id: "thuc-pham", label: "Food", group: "Content type" },
  { id: "chuong-trinh", label: "Program", group: "Content type" },
  { id: "su-kien", label: "Event", group: "Content type" },
  { id: "workshop", label: "Workshop", group: "Content type" },
  { id: "hoi-thao", label: "Seminar", group: "Content type" },
  { id: "documentary", label: "Documentary", group: "Content type" },
  { id: "podcast", label: "Podcast", group: "Content type" },
  { id: "animation", label: "Animation", group: "Content type" },
  { id: "chuong-trinh-cuu-ho", label: "Rescue program", group: "Content type" },
  { id: "chien-dich-cong-dong", label: "Community campaign", group: "Content type" },
  { id: "su-kien-gay-quy", label: "Fundraiser", group: "Content type" },
  { id: "dich-vu-ho-tro", label: "Support service", group: "Content type" },

  // Định dạng phát hành
  { id: "sach-in", label: "Print book", group: "Release format" },
  { id: "ebook", label: "Ebook", group: "Release format" },
  { id: "digital", label: "Digital", group: "Release format" },
  { id: "physical", label: "Physical", group: "Release format" },
  { id: "series", label: "Series", group: "Release format" },
  { id: "trien-lam", label: "Exhibition", group: "Release format" },
  { id: "mobile-app", label: "Mobile app", group: "Release format" },
  { id: "web-app", label: "Web app", group: "Release format" },
  { id: "desktop-app", label: "Desktop app", group: "Release format" },
  { id: "saas", label: "SaaS", group: "Release format" },
  { id: "platform", label: "Platform", group: "Release format" },
  { id: "marketplace", label: "Marketplace", group: "Release format" },
  { id: "online", label: "Online", group: "Release format" },
  { id: "offline", label: "Offline", group: "Release format" },
  { id: "hybrid", label: "Hybrid", group: "Release format" },
  { id: "streaming", label: "Streaming", group: "Release format" },
  { id: "download", label: "Download", group: "Release format" },
  { id: "subscription", label: "Subscription", group: "Release format" },
  { id: "one-time", label: "One-time", group: "Release format" },

  // Mục đích / Phong cách
  { id: "indie", label: "Indie", group: "Purpose / style" },
  { id: "sang-tao", label: "Creative", group: "Purpose / style" },
  { id: "storytelling", label: "Storytelling", group: "Purpose / style" },
  { id: "giao-duc", label: "Education", group: "Purpose / style" },
  { id: "giai-tri", label: "Entertainment", group: "Purpose / style" },
  { id: "fandom", label: "Fandom", group: "Purpose / style" },
  { id: "community-driven", label: "Community-driven", group: "Purpose / style" },
  { id: "open-source", label: "Open source", group: "Purpose / style" },
  { id: "commercial", label: "Commercial", group: "Purpose / style" },
  { id: "non-profit", label: "Non-profit", group: "Purpose / style" },
  { id: "social-impact", label: "Social impact", group: "Purpose / style" },
  { id: "bao-ton", label: "Conservation", group: "Purpose / style" },
  { id: "doi-moi", label: "Innovation", group: "Purpose / style" },
  { id: "truyen-thong", label: "Traditional", group: "Purpose / style" },
  { id: "hien-dai", label: "Modern", group: "Purpose / style" },
  { id: "experimental", label: "Experimental", group: "Purpose / style" },
  { id: "mainstream", label: "Mainstream", group: "Purpose / style" },
  { id: "phuc-loi-dong-vat", label: "Animal welfare", group: "Purpose / style" },
  { id: "bao-ve-moi-truong", label: "Environmental protection", group: "Purpose / style" },
  { id: "bao-ton-thien-nhien", label: "Nature conservation", group: "Purpose / style" },
  { id: "tac-dong-xa-hoi", label: "Social impact", group: "Purpose / style" },

  // Loại sản phẩm
  { id: "hardware", label: "Hardware", group: "Product type" },
  { id: "software", label: "Software", group: "Product type" },
  { id: "robot", label: "Robot", group: "Product type" },
  { id: "wearable", label: "Wearable", group: "Product type" },
  { id: "smart-device", label: "Smart device", group: "Product type" },
  { id: "consumer-product", label: "Consumer product", group: "Product type" },
  { id: "b2b-solution", label: "B2B solution", group: "Product type" },
  { id: "b2c-product", label: "B2C product", group: "Product type" },
  { id: "merchandise", label: "Merchandise", group: "Product type" },
  { id: "handmade", label: "Handmade", group: "Product type" },
  { id: "mass-production", label: "Mass production", group: "Product type" },
  { id: "limited-edition", label: "Limited edition", group: "Product type" },
  { id: "custom", label: "Custom", group: "Product type" },

  // Công nghệ / Kỹ thuật
  { id: "ai", label: "AI", group: "Technology" },
  { id: "machine-learning", label: "Machine Learning", group: "Technology" },
  { id: "iot", label: "IoT", group: "Technology" },
  { id: "blockchain", label: "Blockchain", group: "Technology" },
  { id: "ar-vr", label: "AR/VR", group: "Technology" },
  { id: "cloud", label: "Cloud", group: "Technology" },
  { id: "robotics", label: "Robotics", group: "Technology" },
  { id: "automation", label: "Automation", group: "Technology" },
  { id: "sensor", label: "Sensor", group: "Technology" },
  { id: "drone", label: "Drone", group: "Technology" },
  { id: "3d-printing", label: "3D Printing", group: "Technology" },
  { id: "digital-art", label: "Digital art", group: "Technology" },
  { id: "3d-art", label: "3D art", group: "Technology" },
  { id: "game-engine", label: "Game engine", group: "Technology" },
  { id: "unity", label: "Unity", group: "Technology" },
  { id: "unreal", label: "Unreal", group: "Technology" },
  { id: "renewable-energy", label: "Renewable energy", group: "Technology" },
  { id: "solar", label: "Solar", group: "Technology" },
  { id: "biotech", label: "Biotech", group: "Technology" },
  { id: "agritech", label: "Agritech", group: "Technology" },
  { id: "healthtech", label: "Healthtech", group: "Technology" },
  { id: "edtech", label: "Edtech", group: "Technology" },
  { id: "fintech", label: "Fintech", group: "Technology" },
  { id: "cleantech", label: "Cleantech", group: "Technology" },

  // Giai đoạn phát triển
  { id: "idea", label: "Idea", group: "Development stage" },
  { id: "concept", label: "Concept", group: "Development stage" },
  { id: "prototype", label: "Prototype", group: "Development stage" },
  { id: "mvp", label: "MVP", group: "Development stage" },
  { id: "alpha", label: "Alpha", group: "Development stage" },
  { id: "beta", label: "Beta", group: "Development stage" },
  { id: "pre-order", label: "Pre-order", group: "Development stage" },
  { id: "production", label: "Production", group: "Development stage" },
  { id: "retail-launch", label: "Retail launch", group: "Development stage" },
  { id: "expansion", label: "Expansion", group: "Development stage" },
  { id: "scale-up", label: "Scale-up", group: "Development stage" },
  { id: "pilot", label: "Pilot", group: "Development stage" },
  { id: "trial", label: "Trial", group: "Development stage" },
  { id: "draft", label: "Draft", group: "Development stage" },
  { id: "phat-hanh", label: "Release", group: "Development stage" },

  // Mô hình / Vận hành
  { id: "startup", label: "Startup", group: "Model / operations" },
  { id: "small-business", label: "Small business", group: "Model / operations" },
  { id: "social-enterprise", label: "Social enterprise", group: "Model / operations" },
  { id: "cooperative", label: "Cooperative", group: "Model / operations" },
  { id: "ngo", label: "NGO", group: "Model / operations" },
  { id: "donation", label: "Donation", group: "Model / operations" },
  { id: "reward-based", label: "Reward-based", group: "Model / operations" },
  { id: "equity", label: "Equity", group: "Model / operations" },
  { id: "pre-sale", label: "Pre-sale", group: "Model / operations" },
  { id: "franchise", label: "Franchise", group: "Model / operations" },
  { id: "licensing", label: "Licensing", group: "Model / operations" },
  { id: "phi-loi-nhuan", label: "Nonprofit", group: "Model / operations" },
  { id: "tinh-nguyen-vien", label: "Volunteers", group: "Model / operations" },
  { id: "shelter", label: "Shelter", group: "Model / operations" },
  { id: "doanh-nghiep-xa-hoi", label: "Social enterprise", group: "Model / operations" },

  // Đối tượng hưởng lợi
  { id: "tre-em", label: "Children", group: "Who it helps" },
  { id: "hoc-sinh", label: "Students", group: "Who it helps" },
  { id: "sinh-vien", label: "University students", group: "Who it helps" },
  { id: "nguoi-lon", label: "Adults", group: "Who it helps" },
  { id: "nguoi-cao-tuoi", label: "Seniors", group: "Who it helps" },
  { id: "benh-nhan", label: "Patients", group: "Who it helps" },
  { id: "nong-dan", label: "Farmers", group: "Who it helps" },
  { id: "cong-dong-dia-phuong", label: "Local community", group: "Who it helps" },
  { id: "dan-toc-thieu-so", label: "Ethnic minorities", group: "Who it helps" },
  { id: "nguoi-khuyet-tat", label: "People with disabilities", group: "Who it helps" },
  { id: "phu-nu", label: "Women", group: "Who it helps" },
  { id: "nan-nhan-thien-tai", label: "Disaster survivors", group: "Who it helps" },
  { id: "nguoi-ngheo", label: "People in poverty", group: "Who it helps" },
  { id: "gamers", label: "Gamers", group: "Who it helps" },
  { id: "creators", label: "Creators", group: "Who it helps" },
  { id: "developers", label: "Developers", group: "Who it helps" },
  { id: "doanh-nghiep", label: "Businesses", group: "Who it helps" },
  { id: "dong-vat-bi-bo-roi", label: "Abandoned animals", group: "Who it helps" },
  { id: "cho-meo", label: "Dogs and cats", group: "Who it helps" },
  { id: "dong-vat-hoang-da", label: "Wildlife", group: "Who it helps" },
  { id: "khu-vuc-bi-o-nhiem", label: "Polluted areas", group: "Who it helps" },
  { id: "tre-em-vung-anh-huong-moi-truong", label: "Children in affected areas", group: "Who it helps" },

  // Phạm vi
  { id: "local", label: "Local", group: "Scope" },
  { id: "national", label: "National", group: "Scope" },
  { id: "regional", label: "Regional", group: "Scope" },
  { id: "global", label: "Global", group: "Scope" },
  { id: "urban", label: "Urban", group: "Scope" },
  { id: "rural", label: "Rural", group: "Scope" },
  { id: "thanh-thi", label: "Urban", group: "Scope" },
  { id: "nong-thon", label: "Rural", group: "Scope" },

  // Thời gian
  { id: "urgent", label: "Urgent", group: "Timeline" },
  { id: "short-term", label: "Short-term", group: "Timeline" },
  { id: "long-term", label: "Long-term", group: "Timeline" },
  { id: "ongoing", label: "Ongoing", group: "Timeline" },
  { id: "seasonal", label: "Seasonal", group: "Timeline" },
  { id: "one-time-event", label: "One-time", group: "Timeline" },
  { id: "ngan-han", label: "Short term", group: "Timeline" },
  { id: "dai-han", label: "Long term", group: "Timeline" },

  // Tags động vật
  { id: "cuu-ho-dong-vat", label: "Animal rescue", group: "Purpose / style" },
  { id: "triet-san", label: "Spay and neuter", group: "Content type" },
  { id: "dieu-tri-thu-y", label: "Veterinary care", group: "Content type" },
  { id: "nhan-nuoi", label: "Adoption", group: "Content type" },
  { id: "thuc-an-cho-dong-vat", label: "Animal food", group: "Content type" },
  { id: "cuu-ho-khan-cap", label: "Emergency rescue", group: "Content type" },
  { id: "bao-ve-dong-vat", label: "Animal protection", group: "Purpose / style" },
  { id: "chong-nguoc-dai-dong-vat", label: "Anti-cruelty", group: "Purpose / style" },
  { id: "cham-soc-sau-cuu-ho", label: "Post-rescue care", group: "Content type" },
  { id: "tinh-nguyen-cuu-ho", label: "Rescue volunteers", group: "Model / operations" },

  // Tags môi trường
  { id: "trong-cay", label: "Tree planting", group: "Content type" },
  { id: "lam-sach-moi-truong", label: "Environmental cleanup", group: "Content type" },
  { id: "giam-rac-thai", label: "Waste reduction", group: "Purpose / style" },
  { id: "tai-che", label: "Recycling", group: "Purpose / style" },
  { id: "nuoc-sach", label: "Clean water", group: "Content type" },
  { id: "bien-doi-khi-hau", label: "Climate change", group: "Purpose / style" },
  { id: "nang-luong-sach", label: "Clean energy", group: "Technology" },
  { id: "cuu-tro-moi-truong", label: "Environmental relief", group: "Content type" },
  { id: "phuc-hoi-he-sinh-thai", label: "Ecosystem restoration", group: "Purpose / style" },
  { id: "chong-o-nhiem", label: "Anti-pollution", group: "Purpose / style" },
  { id: "bao-ve-nguon-nuoc", label: "Water protection", group: "Purpose / style" },
  { id: "song-xanh", label: "Green living", group: "Purpose / style" },
  { id: "giao-duc-moi-truong", label: "Environmental education", group: "Content type" },
];

// ============================================
// TAXONOMY BY CATEGORY
// ============================================

const GIAO_DUC_TAXONOMY: CategoryTaxonomy = {
  allowedTagGroups: [
    "Content type",
    "Release format",
    "Purpose / style",
    "Technology",
    "Development stage",
    "Who it helps",
    "Scope",
  ],
  recommendedStarterTags: [
    "khoa-hoc",
    "hoc-lieu",
    "mobile-app",
    "web-app",
    "edtech",
    "online",
    "tre-em",
    "hoc-sinh",
  ],
  disallowedStarterTags: [
    "manga",
    "webtoon",
    "artbook",
    "album",
    "fandom",
    "merchandise",
    "game-engine",
    "unity",
    "unreal",
    "benh-nhan",
    "nong-dan",
    "nan-nhan-thien-tai",
    "donation",
    "urgent",
    "agritech",
    "healthtech",
    "nong-san",
    "thuc-pham",
  ],
  tagGroups: {
    "Content type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["khoa-hoc", "hoc-lieu", "sach", "giao-trinh", "ung-dung", "phan-mem", "workshop", "hoi-thao", "podcast", "video-game", "board-game"].includes(t.id)
    )),
    "Release format": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["mobile-app", "web-app", "platform", "online", "offline", "hybrid", "ebook", "sach-in", "subscription", "one-time"].includes(t.id)
    )),
    "Purpose / style": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["giao-duc", "community-driven", "open-source", "commercial", "non-profit", "doi-moi", "truyen-thong"].includes(t.id)
    )),
    "Technology": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["ai", "machine-learning", "edtech", "cloud", "ar-vr"].includes(t.id)
    )),
    "Development stage": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["idea", "concept", "prototype", "mvp", "beta", "production", "pilot", "trial"].includes(t.id)
    )),
    "Who it helps": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["tre-em", "hoc-sinh", "sinh-vien", "nguoi-lon", "nguoi-khuyet-tat", "dan-toc-thieu-so", "gamers"].includes(t.id)
    )),
    "Scope": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["local", "national", "regional", "global", "urban", "rural"].includes(t.id)
    )),
    "Product type": [],
    "Model / operations": [],
    "Timeline": [],
  },
};

const Y_TE_TAXONOMY: CategoryTaxonomy = {
  allowedTagGroups: [
    "Content type",
    "Release format",
    "Purpose / style",
    "Product type",
    "Technology",
    "Development stage",
    "Who it helps",
    "Scope",
  ],
  recommendedStarterTags: [
    "thiet-bi",
    "ung-dung",
    "healthtech",
    "mobile-app",
    "ai",
    "benh-nhan",
    "prototype",
    "mvp",
  ],
  disallowedStarterTags: [
    "manga",
    "webtoon",
    "artbook",
    "album",
    "am-nhac",
    "video-game",
    "board-game",
    "fandom",
    "merchandise",
    "game-engine",
    "unity",
    "unreal",
    "nong-san",
    "thuc-pham",
    "agritech",
    "nong-dan",
    "gamers",
    "storytelling",
  ],
  tagGroups: {
    "Content type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["thiet-bi", "ung-dung", "phan-mem", "dich-vu", "san-pham-vat-ly", "chuong-trinh", "workshop"].includes(t.id))),
    "Release format": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["mobile-app", "web-app", "platform", "saas", "physical", "online", "offline", "hybrid"].includes(t.id))),
    "Purpose / style": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["social-impact", "non-profit", "commercial", "community-driven", "doi-moi"].includes(t.id))),
    "Product type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["hardware", "software", "wearable", "smart-device", "b2b-solution", "b2c-product"].includes(t.id))),
    "Technology": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["ai", "machine-learning", "iot", "healthtech", "biotech", "cloud", "sensor"].includes(t.id))),
    "Development stage": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["idea", "concept", "prototype", "mvp", "beta", "pilot", "trial", "production"].includes(t.id))),
    "Who it helps": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["benh-nhan", "nguoi-cao-tuoi", "tre-em", "nguoi-khuyet-tat", "phu-nu", "cong-dong-dia-phuong"].includes(t.id))),
    "Scope": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["local", "national", "regional", "global", "urban", "rural"].includes(t.id))),
    "Model / operations": [],
    "Timeline": [],
  },
};

const CONG_DONG_TAXONOMY: CategoryTaxonomy = {
  allowedTagGroups: [
    "Content type",
    "Release format",
    "Purpose / style",
    "Development stage",
    "Model / operations",
    "Who it helps",
    "Scope",
    "Timeline",
  ],
  recommendedStarterTags: [
    "su-kien",
    "chuong-trinh",
    "workshop",
    "community-driven",
    "social-impact",
    "cong-dong-dia-phuong",
    "local",
    "non-profit",
  ],
  disallowedStarterTags: [
    "manga",
    "webtoon",
    "artbook",
    "album",
    "video-game",
    "board-game",
    "fandom",
    "merchandise",
    "game-engine",
    "unity",
    "unreal",
    "pre-order",
    "retail-launch",
    "mass-production",
    "gamers",
  ],
  tagGroups: {
    "Content type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["su-kien", "chuong-trinh", "workshop", "hoi-thao", "dich-vu"].includes(t.id))),
    "Release format": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["online", "offline", "hybrid", "platform", "marketplace"].includes(t.id))),
    "Purpose / style": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["community-driven", "social-impact", "non-profit", "bao-ton", "doi-moi", "truyen-thong"].includes(t.id))),
    "Development stage": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["idea", "concept", "pilot", "trial", "expansion"].includes(t.id))),
    "Model / operations": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["ngo", "social-enterprise", "cooperative", "donation", "reward-based"].includes(t.id))),
    "Who it helps": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["cong-dong-dia-phuong", "dan-toc-thieu-so", "nguoi-khuyet-tat", "phu-nu", "nguoi-ngheo", "tre-em", "nguoi-cao-tuoi"].includes(t.id))),
    "Scope": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["local", "regional", "national", "urban", "rural"].includes(t.id))),
    "Timeline": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["short-term", "long-term", "ongoing", "seasonal", "one-time-event"].includes(t.id))),
    "Product type": [],
    "Technology": [],
  },
};

const CONG_NGHE_TAXONOMY: CategoryTaxonomy = {
  allowedTagGroups: [
    "Content type",
    "Release format",
    "Purpose / style",
    "Product type",
    "Technology",
    "Development stage",
    "Model / operations",
    "Who it helps",
  ],
  recommendedStarterTags: [
    "mobile-app",
    "web-app",
    "platform",
    "ai",
    "iot",
    "prototype",
    "mvp",
    "startup",
  ],
  disallowedStarterTags: [
    "manga",
    "webtoon",
    "artbook",
    "album",
    "am-nhac",
    "fandom",
    "storytelling",
    "nong-san",
    "thuc-pham",
    "benh-nhan",
    "nan-nhan-thien-tai",
    "donation",
    "urgent",
  ],
  tagGroups: {
    "Content type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["phan-mem", "ung-dung", "thiet-bi", "san-pham-vat-ly", "dich-vu"].includes(t.id))),
    "Release format": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["mobile-app", "web-app", "desktop-app", "saas", "platform", "marketplace", "physical", "subscription", "one-time"].includes(t.id))),
    "Purpose / style": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["indie", "open-source", "commercial", "community-driven", "doi-moi", "experimental"].includes(t.id))),
    "Product type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["hardware", "software", "robot", "wearable", "smart-device", "consumer-product", "b2b-solution", "b2c-product"].includes(t.id))),
    "Technology": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["ai", "machine-learning", "iot", "blockchain", "ar-vr", "cloud", "robotics", "automation", "sensor", "drone", "3d-printing"].includes(t.id))),
    "Development stage": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["idea", "concept", "prototype", "mvp", "alpha", "beta", "pre-order", "production", "retail-launch"].includes(t.id))),
    "Model / operations": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["startup", "small-business", "pre-sale", "reward-based", "equity"].includes(t.id))),
    "Who it helps": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["developers", "doanh-nghiep", "nguoi-lon", "sinh-vien"].includes(t.id))),
    "Scope": [],
    "Timeline": [],
  },
};

const NGHE_THUAT_TAXONOMY: CategoryTaxonomy = {
  allowedTagGroups: [
    "Content type",
    "Release format",
    "Purpose / style",
    "Technology",
    "Development stage",
    "Product type",
  ],
  recommendedStarterTags: [
    "truyen-tranh",
    "webtoon",
    "artbook",
    "album",
    "phim-ngan",
    "digital",
    "sach-in",
    "indie",
  ],
  disallowedStarterTags: [
    "thiet-bi",
    "iot",
    "sensor",
    "drone",
    "robot",
    "agritech",
    "healthtech",
    "nong-san",
    "thuc-pham",
    "benh-nhan",
    "nong-dan",
    "nan-nhan-thien-tai",
    "donation",
    "urgent",
    "b2b-solution",
  ],
  tagGroups: {
    "Content type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["truyen-tranh", "comic", "manga", "webtoon", "minh-hoa", "tranh-ve", "artbook", "phim-ngan", "am-nhac", "album", "animation", "documentary", "podcast"].includes(t.id))),
    "Release format": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["sach-in", "ebook", "digital", "physical", "series", "trien-lam", "streaming", "download"].includes(t.id))),
    "Purpose / style": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["indie", "sang-tao", "storytelling", "fandom", "community-driven", "experimental", "mainstream", "truyen-thong", "hien-dai"].includes(t.id))),
    "Technology": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["digital-art", "3d-art", "animation", "ar-vr"].includes(t.id))),
    "Development stage": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["idea", "draft", "prototype", "pre-order", "phat-hanh"].includes(t.id))),
    "Product type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["merchandise", "handmade", "limited-edition", "custom"].includes(t.id))),
    "Model / operations": [],
    "Who it helps": [],
    "Scope": [],
    "Timeline": [],
  },
};

const MOI_TRUONG_TAXONOMY: CategoryTaxonomy = {
  allowedTagGroups: [
    "Content type",
    "Release format",
    "Purpose / style",
    "Product type",
    "Technology",
    "Development stage",
    "Model / operations",
    "Who it helps",
    "Scope",
    "Timeline",
  ],
  recommendedStarterTags: [
    "san-pham-vat-ly",
    "cleantech",
    "renewable-energy",
    "social-impact",
    "bao-ton",
    "bao-ve-moi-truong",
    "trong-cay",
    "lam-sach-moi-truong",
  ],
  disallowedStarterTags: [
    "manga",
    "webtoon",
    "artbook",
    "album",
    "am-nhac",
    "video-game",
    "board-game",
    "fandom",
    "merchandise",
    "game-engine",
    "unity",
    "unreal",
    "gamers",
    "storytelling",
  ],
  tagGroups: {
    "Content type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      [
        "san-pham-vat-ly", "thiet-bi", "dich-vu", "chuong-trinh", "su-kien",
        "trong-cay", "lam-sach-moi-truong", "nuoc-sach", "cuu-tro-moi-truong", "giao-duc-moi-truong"
      ].includes(t.id))),
    "Release format": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["physical", "platform", "marketplace", "online", "offline", "hybrid"].includes(t.id))),
    "Purpose / style": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      [
        "social-impact", "non-profit", "bao-ton", "doi-moi", "community-driven",
        "bao-ve-moi-truong", "bao-ton-thien-nhien", "giam-rac-thai", "tai-che",
        "bien-doi-khi-hau", "phuc-hoi-he-sinh-thai", "chong-o-nhiem", "bao-ve-nguon-nuoc", "song-xanh"
      ].includes(t.id))),
    "Product type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["consumer-product", "b2b-solution", "b2c-product", "handmade"].includes(t.id))),
    "Technology": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["cleantech", "renewable-energy", "solar", "iot", "sensor", "3d-printing", "biotech", "nang-luong-sach"].includes(t.id))),
    "Development stage": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["idea", "concept", "prototype", "pilot", "mvp", "production", "scale-up"].includes(t.id))),
    "Model / operations": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["social-enterprise", "ngo", "cooperative", "startup", "small-business", "tinh-nguyen-vien"].includes(t.id))),
    "Who it helps": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      [
        "cong-dong-dia-phuong", "nong-dan", "nguoi-ngheo", "dan-toc-thieu-so",
        "khu-vuc-bi-o-nhiem", "tre-em-vung-anh-huong-moi-truong"
      ].includes(t.id))),
    "Scope": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["local", "regional", "national", "global", "urban", "rural"].includes(t.id))),
    "Timeline": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["short-term", "long-term", "ongoing"].includes(t.id))),
  },
};

const NONG_NGHIEP_TAXONOMY: CategoryTaxonomy = {
  allowedTagGroups: [
    "Content type",
    "Release format",
    "Purpose / style",
    "Product type",
    "Technology",
    "Development stage",
    "Model / operations",
    "Who it helps",
    "Scope",
  ],
  recommendedStarterTags: [
    "nong-san",
    "thuc-pham",
    "agritech",
    "iot",
    "marketplace",
    "nong-dan",
    "pilot",
    "rural",
  ],
  disallowedStarterTags: [
    "manga",
    "webtoon",
    "artbook",
    "album",
    "am-nhac",
    "video-game",
    "board-game",
    "fandom",
    "merchandise",
    "game-engine",
    "unity",
    "unreal",
    "benh-nhan",
    "gamers",
    "storytelling",
    "healthtech",
  ],
  tagGroups: {
    "Content type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["nong-san", "thuc-pham", "thiet-bi", "ung-dung", "dich-vu", "chuong-trinh"].includes(t.id))),
    "Release format": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["physical", "marketplace", "platform", "mobile-app", "web-app", "subscription"].includes(t.id))),
    "Purpose / style": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["social-impact", "commercial", "community-driven", "doi-moi", "truyen-thong"].includes(t.id))),
    "Product type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["hardware", "software", "consumer-product", "b2b-solution", "b2c-product"].includes(t.id))),
    "Technology": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["agritech", "iot", "sensor", "drone", "automation", "ai", "biotech"].includes(t.id))),
    "Development stage": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["idea", "concept", "prototype", "pilot", "trial", "mvp", "production", "scale-up"].includes(t.id))),
    "Model / operations": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["startup", "small-business", "social-enterprise", "cooperative", "pre-sale"].includes(t.id))),
    "Who it helps": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["nong-dan", "cong-dong-dia-phuong", "dan-toc-thieu-so", "doanh-nghiep"].includes(t.id))),
    "Scope": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["local", "regional", "national", "rural", "urban"].includes(t.id))),
    "Timeline": [],
  },
};

const GIAI_TRI_TAXONOMY: CategoryTaxonomy = {
  allowedTagGroups: [
    "Content type",
    "Release format",
    "Purpose / style",
    "Product type",
    "Technology",
    "Development stage",
    "Who it helps",
  ],
  recommendedStarterTags: [
    "video-game",
    "board-game",
    "animation",
    "indie",
    "prototype",
    "alpha",
    "gamers",
    "fandom",
  ],
  disallowedStarterTags: [
    "benh-nhan",
    "nong-dan",
    "nan-nhan-thien-tai",
    "donation",
    "urgent",
    "ngo",
    "nong-san",
    "thuc-pham",
    "agritech",
    "healthtech",
    "hoc-lieu",
    "giao-trinh",
  ],
  tagGroups: {
    "Content type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["video-game", "board-game", "animation", "phim-ngan", "am-nhac", "album", "su-kien", "podcast"].includes(t.id))),
    "Release format": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["mobile-app", "web-app", "desktop-app", "digital", "physical", "streaming", "download", "subscription"].includes(t.id))),
    "Purpose / style": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["indie", "fandom", "storytelling", "community-driven", "commercial", "experimental", "mainstream"].includes(t.id))),
    "Product type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["merchandise", "consumer-product", "limited-edition", "handmade"].includes(t.id))),
    "Technology": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["game-engine", "unity", "unreal", "ar-vr", "3d-art", "ai"].includes(t.id))),
    "Development stage": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["idea", "concept", "prototype", "alpha", "beta", "pre-order", "phat-hanh", "expansion"].includes(t.id))),
    "Who it helps": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["gamers", "creators", "tre-em", "nguoi-lon"].includes(t.id))),
    "Model / operations": [],
    "Scope": [],
    "Timeline": [],
  },
};

const KINH_DOANH_TAXONOMY: CategoryTaxonomy = {
  allowedTagGroups: [
    "Content type",
    "Release format",
    "Purpose / style",
    "Product type",
    "Technology",
    "Development stage",
    "Model / operations",
    "Who it helps",
    "Scope",
  ],
  recommendedStarterTags: [
    "startup",
    "san-pham-vat-ly",
    "dich-vu",
    "mvp",
    "pre-sale",
    "commercial",
    "doanh-nghiep",
    "local",
  ],
  disallowedStarterTags: [
    "manga",
    "webtoon",
    "artbook",
    "album",
    "am-nhac",
    "video-game",
    "board-game",
    "fandom",
    "game-engine",
    "unity",
    "unreal",
    "benh-nhan",
    "nan-nhan-thien-tai",
    "donation",
    "urgent",
    "ngo",
  ],
  tagGroups: {
    "Content type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["san-pham-vat-ly", "dich-vu", "ung-dung", "phan-mem", "thiet-bi", "nong-san", "thuc-pham"].includes(t.id))),
    "Release format": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["physical", "digital", "platform", "marketplace", "saas", "mobile-app", "web-app", "subscription", "one-time"].includes(t.id))),
    "Purpose / style": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["commercial", "social-impact", "doi-moi", "truyen-thong", "indie"].includes(t.id))),
    "Product type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["consumer-product", "b2b-solution", "b2c-product", "hardware", "software", "handmade", "mass-production", "limited-edition"].includes(t.id))),
    "Technology": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["ai", "iot", "fintech", "cloud", "automation", "3d-printing"].includes(t.id))),
    "Development stage": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["idea", "concept", "prototype", "mvp", "beta", "pre-order", "production", "retail-launch", "expansion", "scale-up"].includes(t.id))),
    "Model / operations": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["startup", "small-business", "social-enterprise", "pre-sale", "reward-based", "equity", "franchise", "licensing"].includes(t.id))),
    "Who it helps": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["doanh-nghiep", "nguoi-lon", "cong-dong-dia-phuong", "nong-dan"].includes(t.id))),
    "Scope": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["local", "regional", "national", "global", "urban", "rural"].includes(t.id))),
    "Timeline": [],
  },
};

const KHAN_CAP_TU_THIEN_TAXONOMY: CategoryTaxonomy = {
  allowedTagGroups: [
    "Content type",
    "Purpose / style",
    "Model / operations",
    "Who it helps",
    "Scope",
    "Timeline",
    "Technology",
  ],
  recommendedStarterTags: [
    "donation",
    "urgent",
    "non-profit",
    "social-impact",
    "cuu-ho-dong-vat",
    "phuc-loi-dong-vat",
    "bao-ve-moi-truong",
    "cho-meo",
    "dong-vat-bi-bo-roi",
    "trong-cay",
  ],
  disallowedStarterTags: [
    "manga",
    "webtoon",
    "artbook",
    "album",
    "am-nhac",
    "video-game",
    "board-game",
    "fandom",
    "merchandise",
    "game-engine",
    "unity",
    "unreal",
    "pre-order",
    "retail-launch",
    "pre-sale",
    "commercial",
    "startup",
    "equity",
    "franchise",
    "licensing",
    "gamers",
    "storytelling",
    "mass-production",
  ],
  tagGroups: {
    "Content type": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      [
        "chuong-trinh", "su-kien", "dich-vu",
        "chuong-trinh-cuu-ho", "chien-dich-cong-dong", "su-kien-gay-quy", "dich-vu-ho-tro",
        "triet-san", "dieu-tri-thu-y", "nhan-nuoi", "thuc-an-cho-dong-vat", "cuu-ho-khan-cap",
        "cham-soc-sau-cuu-ho", "trong-cay", "lam-sach-moi-truong", "nuoc-sach",
        "cuu-tro-moi-truong", "giao-duc-moi-truong"
      ].includes(t.id))),
    "Purpose / style": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      [
        "non-profit", "social-impact", "community-driven",
        "phuc-loi-dong-vat", "bao-ve-moi-truong", "bao-ton-thien-nhien",
        "cuu-ho-dong-vat", "bao-ve-dong-vat", "chong-nguoc-dai-dong-vat",
        "giam-rac-thai", "tai-che", "bien-doi-khi-hau", "phuc-hoi-he-sinh-thai",
        "chong-o-nhiem", "bao-ve-nguon-nuoc", "song-xanh"
      ].includes(t.id))),
    "Model / operations": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      [
        "donation", "ngo", "social-enterprise", "phi-loi-nhuan", "tinh-nguyen-vien",
        "shelter", "tinh-nguyen-cuu-ho"
      ].includes(t.id))),
    "Who it helps": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      [
        "nan-nhan-thien-tai", "benh-nhan", "nguoi-ngheo", "tre-em", "nguoi-cao-tuoi",
        "nguoi-khuyet-tat", "phu-nu", "dan-toc-thieu-so", "cong-dong-dia-phuong",
        "dong-vat-bi-bo-roi", "cho-meo", "dong-vat-hoang-da",
        "khu-vuc-bi-o-nhiem", "tre-em-vung-anh-huong-moi-truong"
      ].includes(t.id))),
    "Scope": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["local", "regional", "national", "global", "urban", "rural"].includes(t.id))),
    "Timeline": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["urgent", "short-term", "long-term", "ongoing", "one-time-event"].includes(t.id))),
    "Technology": applyVietnameseLabels(ALL_STARTER_TAGS_RAW.filter((t) =>
      ["cleantech", "renewable-energy", "solar", "nang-luong-sach"].includes(t.id))),
    "Release format": [],
    "Product type": [],
    "Development stage": [],
  },
};

// ============================================
// EXPORT TAXONOMY DATA WITH VIETNAMESE LABELS
// ============================================

// Apply Vietnamese labels to all tags
export const ALL_STARTER_TAGS = applyVietnameseLabels(ALL_STARTER_TAGS_RAW);

export const TAXONOMY_DATA: TaxonomyData = {
  mainCategories: [
    "Giáo dục",
    "Y tế",
    "Cộng đồng",
    "Công nghệ",
    "Nghệ thuật",
    "Môi trường",
    "Nông nghiệp",
    "Giải trí",
    "Kinh doanh",
    "Khẩn cấp & Từ thiện",
  ],
  starterTagsByCategory: {
    "Giáo dục": GIAO_DUC_TAXONOMY,
    "Y tế": Y_TE_TAXONOMY,
    "Cộng đồng": CONG_DONG_TAXONOMY,
    "Công nghệ": CONG_NGHE_TAXONOMY,
    "Nghệ thuật": NGHE_THUAT_TAXONOMY,
    "Môi trường": MOI_TRUONG_TAXONOMY,
    "Nông nghiệp": NONG_NGHIEP_TAXONOMY,
    "Giải trí": GIAI_TRI_TAXONOMY,
    "Kinh doanh": KINH_DOANH_TAXONOMY,
    "Khẩn cấp & Từ thiện": KHAN_CAP_TU_THIEN_TAXONOMY,
  },
  allStarterTags: ALL_STARTER_TAGS,
};
