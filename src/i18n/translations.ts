import type { Language } from '../types/domain';

export interface TranslationBundle {
  brand: {
    name: string;
    tagline: string;
    region: string;
  };
  nav: {
    home: string;
    explore: string;
    services: string;
    partners: string;
    pickup: string;
    orders: string;
    impact: string;
    profile: string;
    schedulePickup: string;
    sellScrap: string;
    signIn: string;
    signOut: string;
  };
  hero: {
    headline: string;
    subheadline: string;
    primaryCta: string;
    secondaryCta: string;
    regionNote: string;
  };
  categories: {
    recycle: { title: string; subtitle: string };
    'e-waste': { title: string; subtitle: string };
    donate: { title: string; subtitle: string };
    repair: { title: string; subtitle: string };
    exchange: { title: string; subtitle: string };
    'sell-scrap': { title: string; subtitle: string };
  };
  camera: {
    openCamera: string;
    uploadFiles: string;
    capture: string;
    retake: string;
    switchCamera: string;
    closeCamera: string;
    dropHint: string;
    exifNotice: string;
    deniedTitle: string;
    noCameraTitle: string;
  };
  location: {
    currentLocation: string;
    interactiveMap: string;
    manualAddress: string;
    detecting: string;
    accuracyPrefix: string;
    privacyNote: string;
  };
  payments: {
    upi: string;
    cashOnPickup: string;
    cardUnavailable: string;
    netbankingUnavailable: string;
    payoutTitle: string;
    payoutDisclaimer: string;
    externalUpiNotice: string;
    statusSelected: string;
    statusInitiated: string;
    statusReported: string;
    statusAwaiting: string;
    statusReconciled: string;
  };
  common: {
    offlineBanner: string;
    loading: string;
    save: string;
    cancel: string;
    submit: string;
    back: string;
    next: string;
    help: string;
    about: string;
    privacy: string;
    terms: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationBundle> = {
  en: {
    brand: {
      name: 'ReLoop',
      tagline: 'Waste Less. Live Better.',
      region: 'Jabalpur, Madhya Pradesh',
    },
    nav: {
      home: 'Home',
      explore: 'Marketplace',
      services: 'Services',
      partners: 'Partners',
      pickup: 'Pickup',
      orders: 'Orders',
      impact: 'Impact',
      profile: 'Profile',
      schedulePickup: 'Schedule Pickup',
      sellScrap: 'Sell Scrap',
      signIn: 'Sign in',
      signOut: 'Sign out',
    },
    hero: {
      headline: 'Give everything a second life.',
      subheadline: 'Recycle responsibly. Repair thoughtfully. Reuse effortlessly.',
      primaryCta: 'Schedule a Pickup',
      secondaryCta: 'Estimate & Sell Scrap',
      regionNote: 'Built for circular living across Jabalpur — Napier Town, Civil Lines, Vijay Nagar, Wright Town, Sadar & beyond.',
    },
    categories: {
      recycle: { title: 'Recycle', subtitle: 'Segregated paper, cardboard, plastics, glass & metals' },
      'e-waste': { title: 'E-Waste', subtitle: 'Phones, laptops, appliances & isolated battery care' },
      donate: { title: 'Donate', subtitle: 'Books, clothing, furniture & household goods to NGOs' },
      repair: { title: 'Repair', subtitle: 'Diagnostic inspection & restoration by local technicians' },
      exchange: { title: 'Exchange', subtitle: 'Neighborhood sharing & reuse with private addresses' },
      'sell-scrap': { title: 'Sell Scrap', subtitle: 'Transparent weight verification & UPI/cash payouts' },
    },
    camera: {
      openCamera: 'Open Camera',
      uploadFiles: 'Upload Files',
      capture: 'Capture Photo',
      retake: 'Retake',
      switchCamera: 'Switch Camera',
      closeCamera: 'Close Camera',
      dropHint: 'Drag and drop JPEG, PNG, or WebP photos here (max 10 MB)',
      exifNotice: 'EXIF & GPS metadata are stripped in-browser before upload.',
      deniedTitle: 'Camera permission was denied',
      noCameraTitle: 'No active camera detected on this device',
    },
    location: {
      currentLocation: 'Use Current Location',
      interactiveMap: 'Pick on Map',
      manualAddress: 'Enter Manually',
      detecting: 'Locating position...',
      accuracyPrefix: 'Reported accuracy',
      privacyNote: 'Exact pickup coordinates stay private and are shared only with your assigned collector.',
    },
    payments: {
      upi: 'UPI',
      cashOnPickup: 'Cash on Pickup',
      cardUnavailable: 'Credit / Debit Card (Gateway unavailable in this release)',
      netbankingUnavailable: 'Net Banking (Gateway unavailable in this release)',
      payoutTitle: 'Citizen UPI Payout Settings',
      payoutDisclaimer: 'Saving a UPI ID stores your payout preference privately; it does not verify bank ownership or initiate automatic debits.',
      externalUpiNotice: 'Opening an external UPI app never automatically confirms payment. Settlements remain unverified until reconciled.',
      statusSelected: 'Method Selected',
      statusInitiated: 'Initiated Externally',
      statusReported: 'Reported by Participant',
      statusAwaiting: 'Awaiting Verification',
      statusReconciled: 'Manually Reconciled',
    },
    common: {
      offlineBanner: 'Offline Mode — Cached views active. Drafts are saved locally and never auto-submitted without your confirmation.',
      loading: 'Loading...',
      save: 'Save',
      cancel: 'Cancel',
      submit: 'Submit',
      back: 'Back',
      next: 'Continue',
      help: 'Help & Safety',
      about: 'About ReLoop',
      privacy: 'Privacy Policy',
      terms: 'Terms of Use',
    },
  },
  hi: {
    brand: {
      name: 'रीलूप (ReLoop)',
      tagline: 'कम कचरा। बेहतर जीवन।',
      region: 'जबलपुर, मध्य प्रदेश',
    },
    nav: {
      home: 'होम',
      explore: 'बाज़ार',
      services: 'सेवाएँ',
      partners: 'पार्टनर',
      pickup: 'पिकअप',
      orders: 'ऑर्डर',
      impact: 'प्रभाव',
      profile: 'प्रोफ़ाइल',
      schedulePickup: 'पिकअप बुक करें',
      sellScrap: 'कबाड़ बेचें',
      signIn: 'साइन इन',
      signOut: 'साइन आउट',
    },
    hero: {
      headline: 'हर वस्तु को दूसरा जीवन दें।',
      subheadline: 'ज़िम्मेदारी से रीसायकल करें। सोच-समझकर मरम्मत करें। सहजता से पुनः उपयोग करें।',
      primaryCta: 'पिकअप शेड्यूल करें',
      secondaryCta: 'कबाड़ मूल्य जानें और बेचें',
      regionNote: 'जबलपुर के लिए सर्कुलर इकोनॉमी — नेपियर टाउन, सिविल लाइंस, विजय नगर, राइट टाउन, सदर और आसपास।',
    },
    categories: {
      recycle: { title: 'रीसायकल', subtitle: 'कागज़, गत्ता, प्लास्टिक, काँच और धातु का पृथक संग्रह' },
      'e-waste': { title: 'ई-वेस्ट', subtitle: 'फ़ोन, लैपटॉप, उपकरण और सुरक्षित बैटरी निपटान' },
      donate: { title: 'दान करें', subtitle: 'किताबें, कपड़े, फ़र्नीचर और घरेलू सामान एनजीओ को दें' },
      repair: { title: 'मरम्मत', subtitle: 'स्थानीय तकनीशियनों द्वारा जांच और मरम्मत' },
      exchange: { title: 'अदला-बदली', subtitle: 'पड़ोस में सुरक्षित और निजी पुन: उपयोग साझाकरण' },
      'sell-scrap': { title: 'कबाड़ बेचें', subtitle: 'सत्यापित तौल और यूपीआई/नकद भुगतान रिकॉर्ड' },
    },
    camera: {
      openCamera: 'कैमरा खोलें',
      uploadFiles: 'फ़ाइलें चुनें',
      capture: 'फ़ोटो खींचें',
      retake: 'दोबारा खींचें',
      switchCamera: 'कैमरा बदलें',
      closeCamera: 'कैमरा बंद करें',
      dropHint: 'यहाँ JPEG, PNG या WebP फ़ोटो खींचें या चुनें (अधिकतम 10 MB)',
      exifNotice: 'अपलोड से पहले EXIF और GPS डेटा ब्राउज़र में हटाया जाता है।',
      deniedTitle: 'कैमरा अनुमति अस्वीकृत हुई',
      noCameraTitle: 'इस डिवाइस पर सक्रिय कैमरा नहीं मिला',
    },
    location: {
      currentLocation: 'वर्तमान लोकेशन उपयोग करें',
      interactiveMap: 'मानचित्र पर चुनें',
      manualAddress: 'पता स्वयं लिखें',
      detecting: 'लोकेशन खोजी जा रही है...',
      accuracyPrefix: 'अनुमानित सटीकता',
      privacyNote: 'सटीक पता पूरी तरह निजी रहता है और केवल नियुक्त संग्रहकर्ता को दिखता है।',
    },
    payments: {
      upi: 'यूपीआई (UPI)',
      cashOnPickup: 'पिकअप पर नकद',
      cardUnavailable: 'क्रेडिट / डेबिट कार्ड (इस रिलीज़ में गेटवे उपलब्ध नहीं)',
      netbankingUnavailable: 'नेट बैंकिंग (इस रिलीज़ में गेटवे उपलब्ध नहीं)',
      payoutTitle: 'नागरिक यूपीआई भुगतान सेटिंग्स',
      payoutDisclaimer: 'यूपीआई आईडी सहेजना केवल भुगतान प्राथमिकता रिकॉर्ड करता है; यह बैंक स्वामित्व सत्यापित नहीं करता।',
      externalUpiNotice: 'बाहरी यूपीआई ऐप खोलने से भुगतान अपने आप सफल नहीं माना जाता।',
      statusSelected: 'विधि चयनित',
      statusInitiated: 'बाहरी रूप से प्रारंभ',
      statusReported: 'प्रतिभागी द्वारा रिपोर्ट',
      statusAwaiting: 'सत्यापन प्रतीक्षित',
      statusReconciled: 'मैन्युअल रूप से मिलान',
    },
    common: {
      offlineBanner: 'ऑफ़लाइन मोड — कैश डेटा सक्रिय है। ड्राफ़्ट स्थानीय रूप से सुरक्षित हैं।',
      loading: 'लोड हो रहा है...',
      save: 'सहेजें',
      cancel: 'रद्द करें',
      submit: 'सबमिट करें',
      back: 'वापस',
      next: 'आगे बढ़ें',
      help: 'सहायता और सुरक्षा',
      about: 'रीलूप के बारे में',
      privacy: 'गोपनीयता नीति',
      terms: 'उपयोग की शर्तें',
    },
  },
};
