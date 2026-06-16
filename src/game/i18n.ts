// All UI text in 4 languages.
// Languages: derja (Tunisian), en, fr, ar
export type Lang = "derja" | "en" | "fr" | "ar";

export const LANG_META: Record<Lang, { label: string; flag: string; dir: "ltr" | "rtl" }> = {
  derja: { label: "Tounsi", flag: "🇹🇳", dir: "ltr" },
  en: { label: "English", flag: "🇬🇧", dir: "ltr" },
  fr: { label: "Français", flag: "🇫🇷", dir: "ltr" },
  ar: { label: "العربية", flag: "🇸🇦", dir: "rtl" },
};

type Dict = {
  title: string;
  tagline: string;
  play: string;
  shop: string;
  settings: string;
  language: string;
  back: string;
  highScore: string;
  coins: string;
  score: string;
  distance: string;
  meters: string;
  retry: string;
  home: string;
  newRecord: string;
  gameOver: string;
  caughtBy: string;
  tapJump: string;
  swipeSlide: string;
  paused: string;
  resume: string;
  selectSkin: string;
  unlock: string;
  owned: string;
  equipped: string;
  notEnough: string;
  events: {
    water: string;
    wedding: string;
    cat: string;
    police: string;
  };
  skins: Record<string, { name: string; desc: string }>;
  bark: string;
  // settings
  difficulty: string;
  diffChill: string;
  diffNormal: string;
  diffHard: string;
  sensitivity: string;
  sensLow: string;
  sensHigh: string;
  effects: string;
  vibration: string;
  sound: string;
  controls: string;
  on: string;
  off: string;
  loading: string;
  loadingHint: string;
};

export const T: Record<Lang, Dict> = {
  derja: {
    title: "Ejrii YAA TOOHEMI!",
    tagline: "Ejri, TOOHEMI, ejri! El kleb wraak!",
    play: "Aaleb",
    shop: "Souk",
    settings: "Réglages",
    language: "Logha",
    back: "Erjaa",
    highScore: "Ahssen score",
    coins: "Flous",
    score: "Score",
    distance: "Mesefa",
    meters: "m",
    retry: "Aaowed",
    home: "Dar",
    newRecord: "Record jdid! 🔥",
    gameOver: "Khalas!",
    caughtBy: "Kalouk el kleb!",
    tapJump: "Touch bech tnoss",
    swipeSlide: "Glisser ll teht bech tezleg",
    paused: "Mwa9ef",
    resume: "Kammel",
    selectSkin: "Ekhtar skin",
    unlock: "Aftah",
    owned: "Aandek",
    equipped: "Mottabbak",
    notEnough: "Flousek mech kifaya!",
    events: {
      water: "Jara rmet ma!",
      wedding: "3ors fi tri9!",
      cat: "9attous! El kleb mhayyrin",
      police: "Hakim! 9off chwaya",
    },
    skins: {
      classic: { name: "TOOHEMI Classic", desc: "El asli" },
      football: { name: "Najm el koura", desc: "Maillot t-tounsi" },
      groom: { name: "El aris", desc: "Lebss el aars" },
      tourist: { name: "Touriste", desc: "Chamsiyya w short" },
    },
    bark: "WAW WAW!",
    difficulty: "Su3oubaa",
    diffChill: "Hadi",
    diffNormal: "3aadi",
    diffHard: "S3iib",
    sensitivity: "Hassasiyya",
    sensLow: "Battii",
    sensHigh: "Sari3",
    effects: "Effets",
    vibration: "Vibration",
    sound: "Sout",
    controls: "Controls",
    on: "Khdma",
    off: "Mafrouqa",
    loading: "Yetla7a9...",
    loadingHint: "El kleb ywallou...",
  },
  en: {
    title: "Run, TOOHEMI!",
    tagline: "Run TOOHEMI, run! The dogs are coming!",
    play: "Play",
    shop: "Shop",
    settings: "Settings",
    language: "Language",
    back: "Back",
    highScore: "High score",
    coins: "Coins",
    score: "Score",
    distance: "Distance",
    meters: "m",
    retry: "Retry",
    home: "Home",
    newRecord: "New record! 🔥",
    gameOver: "Game Over",
    caughtBy: "The dogs got you!",
    tapJump: "Tap to jump",
    swipeSlide: "Swipe down to slide",
    paused: "Paused",
    resume: "Resume",
    selectSkin: "Choose a skin",
    unlock: "Unlock",
    owned: "Owned",
    equipped: "Equipped",
    notEnough: "Not enough coins!",
    events: {
      water: "Neighbor threw water!",
      wedding: "Wedding blocking the road!",
      cat: "Cat! Dogs distracted",
      police: "Police! Slow down",
    },
    skins: {
      classic: { name: "Classic TOOHEMI", desc: "The original" },
      football: { name: "Football Star", desc: "Tunisia jersey" },
      groom: { name: "The Groom", desc: "Wedding outfit" },
      tourist: { name: "Tourist", desc: "Hat and shorts" },
    },
    bark: "WOOF WOOF!",
    difficulty: "Difficulty",
    diffChill: "Chill",
    diffNormal: "Normal",
    diffHard: "Hard",
    sensitivity: "Swipe sensitivity",
    sensLow: "Low",
    sensHigh: "High",
    effects: "Visual effects",
    vibration: "Vibration",
    sound: "Sound",
    controls: "Controls",
    on: "On",
    off: "Off",
    loading: "Loading game",
    loadingHint: "Warming up the dogs...",
  },
  fr: {
    title: "Cours, TOOHEMI !",
    tagline: "Cours TOOHEMI, cours ! Les chiens arrivent !",
    play: "Jouer",
    shop: "Boutique",
    settings: "Paramètres",
    language: "Langue",
    back: "Retour",
    highScore: "Meilleur score",
    coins: "Pièces",
    score: "Score",
    distance: "Distance",
    meters: "m",
    retry: "Recommencer",
    home: "Accueil",
    newRecord: "Nouveau record ! 🔥",
    gameOver: "Partie terminée",
    caughtBy: "Les chiens t'ont eu !",
    tapJump: "Touche pour sauter",
    swipeSlide: "Glisse vers le bas pour glisser",
    paused: "En pause",
    resume: "Reprendre",
    selectSkin: "Choisis un skin",
    unlock: "Débloquer",
    owned: "Possédé",
    equipped: "Équipé",
    notEnough: "Pas assez de pièces !",
    events: {
      water: "Le voisin jette de l'eau !",
      wedding: "Mariage sur la route !",
      cat: "Un chat ! Chiens distraits",
      police: "Police ! Ralentis",
    },
    skins: {
      classic: { name: "TOOHEMI Classique", desc: "L'original" },
      football: { name: "Star du foot", desc: "Maillot Tunisie" },
      groom: { name: "Le marié", desc: "Tenue de mariage" },
      tourist: { name: "Touriste", desc: "Chapeau et short" },
    },
    bark: "OUAF OUAF !",
    difficulty: "Difficulté",
    diffChill: "Cool",
    diffNormal: "Normal",
    diffHard: "Difficile",
    sensitivity: "Sensibilité",
    sensLow: "Faible",
    sensHigh: "Élevée",
    effects: "Effets visuels",
    vibration: "Vibration",
    sound: "Son",
    controls: "Contrôles",
    on: "Activé",
    off: "Désactivé",
    loading: "Chargement",
    loadingHint: "On réveille les chiens...",
  },
  ar: {
    title: "اجرِ يا توهامي!",
    tagline: "اجرِ يا توهامي، الكلاب وراك!",
    play: "العب",
    shop: "المتجر",
    settings: "الإعدادات",
    language: "اللغة",
    back: "رجوع",
    highScore: "أفضل نتيجة",
    coins: "العملات",
    score: "النتيجة",
    distance: "المسافة",
    meters: "م",
    retry: "إعادة",
    home: "الرئيسية",
    newRecord: "رقم قياسي جديد! 🔥",
    gameOver: "انتهت اللعبة",
    caughtBy: "أمسكت بك الكلاب!",
    tapJump: "اضغط للقفز",
    swipeSlide: "اسحب للأسفل للانزلاق",
    paused: "إيقاف مؤقت",
    resume: "استئناف",
    selectSkin: "اختر شخصية",
    unlock: "فتح",
    owned: "مملوكة",
    equipped: "مُجهَّزة",
    notEnough: "ليس لديك عملات كافية!",
    events: {
      water: "الجار سكب الماء!",
      wedding: "عرس يقطع الطريق!",
      cat: "قطة! تشتّت الكلاب",
      police: "الشرطة! خفّف السرعة",
    },
    skins: {
      classic: { name: "توهامي الكلاسيكي", desc: "النسخة الأصلية" },
      football: { name: "نجم الكرة", desc: "قميص تونس" },
      groom: { name: "العريس", desc: "بدلة العرس" },
      tourist: { name: "السائح", desc: "قبعة وشورت" },
    },
    bark: "هاو هاو!",
    difficulty: "الصعوبة",
    diffChill: "هادئ",
    diffNormal: "عادي",
    diffHard: "صعب",
    sensitivity: "حساسية السحب",
    sensLow: "منخفضة",
    sensHigh: "عالية",
    effects: "المؤثرات البصرية",
    vibration: "الاهتزاز",
    sound: "الصوت",
    controls: "التحكم",
    on: "مفعّل",
    off: "متوقف",
    loading: "جارٍ التحميل",
    loadingHint: "نوقظ الكلاب...",
  },
};
