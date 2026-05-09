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
    title: "اجري يا رجب!",
    tagline: "اجري يا رجب، الكلاب وراك!",
    play: "إلعب",
    shop: "السوق",
    settings: "الإعدادات",
    language: "اللغة",
    back: "رجوع",
    highScore: "أعلى نتيجة",
    coins: "نقود",
    score: "النتيجة",
    distance: "المسافة",
    meters: "م",
    retry: "أعد",
    home: "الرئيسية",
    newRecord: "رقم قياسي جديد! 🔥",
    gameOver: "إنتهت اللعبة",
    caughtBy: "الكلاب لحقوك!",
    tapJump: "إضغط للقفز",
    swipeSlide: "إسحب للأسفل للانزلاق",
    paused: "متوقف",
    resume: "إستأنف",
    selectSkin: "اختر شخصية",
    unlock: "افتح",
    owned: "مملوك",
    equipped: "مفعل",
    notEnough: "ليس لديك نقود كافية!",
    events: {
      water: "الجار رمى الماء!",
      wedding: "عرس يقطع الطريق!",
      cat: "قطة! الكلاب مشتتة",
      police: "شرطة! إبطئ",
    },
    skins: {
      classic: { name: "رجب الكلاسيكي", desc: "الأصلي" },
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
    effects: "المؤثرات",
    vibration: "الاهتزاز",
    sound: "الصوت",
    controls: "التحكم",
    on: "مفعل",
    off: "متوقف",
    loading: "جاري التحميل",
    loadingHint: "نوقظ الكلاب...",
  },
};
