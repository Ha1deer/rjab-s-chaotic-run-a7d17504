// All UI text in 3 languages.
export type Lang = "en" | "fr" | "ar";

export const LANG_META: Record<Lang, { label: string; flag: string; dir: "ltr" | "rtl" }> = {
  en: { label: "English", flag: "EN", dir: "ltr" },
  fr: { label: "Français", flag: "FR", dir: "ltr" },
  ar: { label: "العربية", flag: "AR", dir: "rtl" },
};


type Dict = {
  statistics: string;
  totalDistance: string;
  totalRuns: string;
  lifetimeCoins: string;
  bestRunCoins: string;
  recentRuns: string;
  noRuns: string;
  trackingNote: string;
  nearMiss: string;
  title: string;
  tagline: string;
  play: string;
  shop: string;
  campaign: string;
  comingSoon: string;
  dailyReward: string;
  powerups: { magnet: string; shield: string; boost: string };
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
  dailyMissions: string;
  achievements: string;
  claim: string;
  claimed: string;
  missionRun: string;     // "Run {n}m"
  missionCoins: string;   // "Collect {n} coins"
  missionRuns: string;    // "Play {n} runs"
  achievementUnlocked: string;
};

export const T: Record<Lang, Dict> = {
  en: {
    statistics: "Run statistics",
    totalDistance: "Total distance",
    totalRuns: "Total runs",
    lifetimeCoins: "Coins collected",
    bestRunCoins: "Best coin run",
    recentRuns: "Recent runs",
    noRuns: "Finish a run to see it here.",
    trackingNote: "Distance, coin-run records and run history are tracked from this update. Earlier totals and your high score are kept.",
    nearMiss: "That was close!",
    title: "Run, TOOHEMI!",
    tagline: "Run TOOHEMI, run! The dogs are coming!",
    play: "Play",
    shop: "Shop",
    campaign: "Campaign",
    comingSoon: "Coming soon",
    dailyReward: "Daily chest",
    powerups: { magnet: "Magnet", shield: "Shield", boost: "Speed boost" },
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
    newRecord: "New record!",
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
      cat: "Cat on the road!",
      police: "Police! Slow down",
    },
    skins: {
      classic: { name: "Classic TOOHEMI", desc: "The original" },
      football: { name: "Football Star", desc: "Tunisia jersey" },
      groom: { name: "The Groom", desc: "Wedding outfit" },
      tourist: { name: "Tourist", desc: "Hat and shorts" },
      chef: { name: "Chef TOOHEMI", desc: "Double-breasted jacket & toque" },
      astronaut: { name: "Astro TOOHEMI", desc: "Space suit & bubble helmet" },
      hero: { name: "Super TOOHEMI", desc: "Flying cape & eye mask" },
      jebba: { name: "Jebba TOOHEMI", desc: "Embroidered Tunisian jebba" },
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
    dailyMissions: "Daily Missions",
    achievements: "Achievements",
    claim: "Claim",
    claimed: "Claimed",
    missionRun: "Run {n}m in one go",
    missionCoins: "Collect {n} coins (lifetime)",
    missionRuns: "Play {n} runs",
    achievementUnlocked: "Achievement unlocked!",
  },
  fr: {
    statistics: "Statistiques",
    totalDistance: "Distance totale",
    totalRuns: "Parties jouées",
    lifetimeCoins: "Pièces collectées",
    bestRunCoins: "Record de pièces",
    recentRuns: "Parties récentes",
    noRuns: "Termine une partie pour la voir ici.",
    trackingNote: "La distance, les records de pièces par partie et l’historique sont suivis depuis cette mise à jour. Les anciens totaux et le meilleur score sont conservés.",
    nearMiss: "C’était juste !",
    title: "Cours, TOOHEMI !",
    tagline: "Cours TOOHEMI, cours ! Les chiens arrivent !",
    play: "Jouer",
    shop: "Boutique",
    campaign: "Campagne",
    comingSoon: "Bientôt disponible",
    dailyReward: "Coffre quotidien",
    powerups: { magnet: "Aimant", shield: "Bouclier", boost: "Turbo" },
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
    newRecord: "Nouveau record !",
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
      cat: "Un chat sur la route !",
      police: "Police ! Ralentis",
    },
    skins: {
      classic: { name: "TOOHEMI Classique", desc: "L'original" },
      football: { name: "Star du foot", desc: "Maillot Tunisie" },
      groom: { name: "Le marié", desc: "Tenue de mariage" },
      tourist: { name: "Touriste", desc: "Chapeau et short" },
      chef: { name: "Chef TOOHEMI", desc: "Veste blanche et toque" },
      astronaut: { name: "Astro TOOHEMI", desc: "Combinaison spatiale et casque" },
      hero: { name: "Super TOOHEMI", desc: "Cape et masque" },
      jebba: { name: "TOOHEMI en jebba", desc: "Jebba tunisienne brodée" },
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
    dailyMissions: "Missions du jour",
    achievements: "Succès",
    claim: "Réclamer",
    claimed: "Réclamé",
    missionRun: "Cours {n}m d'un coup",
    missionCoins: "Récolte {n} pièces (à vie)",
    missionRuns: "Joue {n} parties",
    achievementUnlocked: "Succès débloqué !",
  },
  ar: {
    statistics: "إحصائيات الجولات",
    totalDistance: "المسافة الإجمالية",
    totalRuns: "عدد الجولات",
    lifetimeCoins: "العملات المجموعة",
    bestRunCoins: "أفضل جولة عملات",
    recentRuns: "الجولات الأخيرة",
    noRuns: "أكمل جولة لتظهر هنا.",
    trackingNote: "يبدأ تسجيل المسافة وأفضل جولة عملات وسجل الجولات من هذا التحديث. تبقى المجاميع السابقة وأفضل نتيجة محفوظة.",
    nearMiss: "نجوت بأعجوبة!",
    title: "اجرِ يا توهامي!",
    tagline: "اجرِ يا توهامي، الكلاب وراك!",
    play: "العب",
    shop: "المتجر",
    campaign: "الحملة",
    comingSoon: "قريبًا",
    dailyReward: "الصندوق اليومي",
    powerups: { magnet: "مغناطيس", shield: "درع", boost: "تسارع" },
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
    newRecord: "رقم قياسي جديد!",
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
      cat: "قطة على الطريق!",
      police: "الشرطة! خفّف السرعة",
    },
    skins: {
      classic: { name: "توهامي الكلاسيكي", desc: "النسخة الأصلية" },
      football: { name: "نجم الكرة", desc: "قميص تونس" },
      groom: { name: "العريس", desc: "بدلة العرس" },
      tourist: { name: "السائح", desc: "قبعة وشورت" },
      chef: { name: "توهامي الطباخ", desc: "سترة بيضاء وقبعة الطباخ" },
      astronaut: { name: "توهامي الفضائي", desc: "بدلة فضاء وخوذة" },
      hero: { name: "توهامي البطل", desc: "عباءة وقناع" },
      jebba: { name: "توهامي بالجبّة", desc: "جبّة تونسية مطرّزة" },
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
    dailyMissions: "مهام اليوم",
    achievements: "الإنجازات",
    claim: "استلم",
    claimed: "تم الاستلام",
    missionRun: "اركض {n}م دفعة واحدة",
    missionCoins: "اجمع {n} عملة (إجمالًا)",
    missionRuns: "العب {n} جولات",
    achievementUnlocked: "تم فتح إنجاز!",
  },
};
