import type { StudioLanguage, StudioPage } from "./types";

export interface StudioStrings {
  studioTagline: string;
  nav: Record<StudioPage, string>;
  changeTheme: string;
  lightMode: string;
  darkMode: string;
  homeHeading: string;
  homeSubtitle: string;
  quickPromptPlaceholder: string;
  quickLaunchChat: string;
  quickLaunchImage: string;
  quickLaunchCode: string;
  openTool: string;
  recentCreations: string;
  recentEmpty: string;
  toolDescriptions: {
    chat: string;
    image: string;
    video: string;
    code: string;
    voice: string;
  };
  chat: {
    title: string;
    newChat: string;
    placeholder: string;
    you: string;
    assistant: string;
    copy: string;
    copied: string;
    listen: string;
    stopAudio: string;
    emptyTitle: string;
    emptyBody: string;
    starters: string[];
  };
  image: {
    title: string;
    subtitle: string;
    placeholder: string;
    generate: string;
    generating: string;
    styleLabel: string;
    ratioLabel: string;
    downloadSvg: string;
    downloadPng: string;
    copyPrompt: string;
    galleryTitle: string;
    emptyState: string;
    tierNote: string;
  };
  video: {
    title: string;
    subtitle: string;
    placeholder: string;
    generate: string;
    generating: string;
    moodLabel: string;
    ratioLabel: string;
    play: string;
    pause: string;
    restart: string;
    speakNarration: string;
    exportScript: string;
    sceneLabel: string;
    galleryTitle: string;
    emptyState: string;
    tierNote: string;
  };
  code: {
    title: string;
    subtitle: string;
    placeholder: string;
    languageLabel: string;
    generate: string;
    generating: string;
    copyCode: string;
    downloadFile: string;
    codeTab: string;
    previewTab: string;
    explanationHeading: string;
    historyTitle: string;
    emptyState: string;
  };
  voice: {
    title: string;
    subtitle: string;
    startListening: string;
    stopListening: string;
    recordFallback: string;
    stopRecording: string;
    thinking: string;
    speaking: string;
    ready: string;
    voiceLabel: string;
    autoSpeak: string;
    clearHistory: string;
    transcriptEmpty: string;
    orTypePrompt: string;
  };
  settings: {
    title: string;
    subtitle: string;
    languageLabel: string;
    languageDesc: string;
    themeLabel: string;
    themeDesc: string;
    voiceLabel: string;
    voiceDesc: string;
    autoSpeakLabel: string;
    autoSpeakDesc: string;
    storageLabel: string;
    storageDesc: string;
    clearAll: string;
    confirmClear: string;
    cancel: string;
    clearedToast: string;
  };
  footer: string;
}

const HINDI_COPY: StudioStrings = {
  studioTagline: "आपका पर्सनल एआई स्टूडियो",
  nav: {
    Home: "डैशबोर्ड",
    "AI Chat": "एआई चैट",
    "Image Generator": "इमेज स्टूडियो",
    "Video Generator": "वीडियो स्टूडियो",
    "Code Generator": "कोड जनरेटर",
    "Voice Assistant": "वॉइस असिस्टेंट",
    Settings: "सेटिंग्स",
  },
  changeTheme: "थीम बदलें",
  lightMode: "लाइट मोड",
  darkMode: "डार्क मोड",
  homeHeading: "LAIGARBOY07 STUDIO AI",
  homeSubtitle:
    "चैट, वेक्टर आर्टवर्क, एनिमेटेड स्टोरीबोर्ड, क्लीन कोड और नैचुरल हिंदी-इंग्लिश वॉइस असिस्टेंट—सब एक ही स्टूडियो में।",
  quickPromptPlaceholder: "कोई आइडिया लिखें—सवाल पूछें, इमेज बनाएं या कोड लिखवाएं...",
  quickLaunchChat: "चैट में पूछें",
  quickLaunchImage: "इमेज बनाएं",
  quickLaunchCode: "कोड लिखें",
  openTool: "टूल खोलें",
  recentCreations: "हाल की क्रिएशन्स",
  recentEmpty: "आप जो भी इमेज, स्टोरीबोर्ड या कोड बनाएंगे, वह यहाँ सेव दिखाई देगा।",
  toolDescriptions: {
    chat: "हिंदी और इंग्लिश में तेज़, सटीक बातचीत, वॉइस इनपुट और ऑडियो प्लेबैक के साथ।",
    image: "लेयर्ड वेक्टर इलस्ट्रेशन, कलर पैलेट और HD PNG/SVG एक्सपोर्ट तैयार करें।",
    video: "4-सीन एनिमेटेड स्टोरीबोर्ड फिल्म, कैमरा मोशन और एआई वॉइसओवर के साथ।",
    code: "साफ़, प्रोडक्शन-रेडी कोड, स्पष्ट व्याख्या और लाइव HTML प्रीव्यू जनरेट करें।",
    voice: "हिंदी या इंग्लिश में बोलकर बात करें और नैचुरल स्टूडियो आवाज़ में जवाब सुनें।",
  },
  chat: {
    title: "AI Chat",
    newChat: "नई चैट",
    placeholder: "कुछ भी पूछें...",
    you: "आप",
    assistant: "LAIGARBOY07 AI",
    copy: "कॉपी",
    copied: "क्लिपबोर्ड पर कॉपी हो गया।",
    listen: "सुनें",
    stopAudio: "रोकें",
    emptyTitle: "आज क्या बनाना चाहते हैं?",
    emptyBody: "हिंदी या इंग्लिश में टाइप करें या माइक्रोफ़ोन दबाकर बोलें।",
    starters: [
      "यूट्यूब चैनल के लिए 5 क्रिएटिव वीडियो आइडिया बताओ",
      "पायथन और जावास्क्रिप्ट में अंतर आसान भाषा में समझाओ",
      "एक छोटी प्रेरणादायक हिंदी कहानी लिखो",
      "मेरी वेबसाइट के लिए आधुनिक हीरो सेक्शन कॉपी लिखो",
    ],
  },
  image: {
    title: "Image Studio",
    subtitle: "स्टूडियो-ग्रेड लेयर्ड वेक्टर आर्टवर्क बनाएं और SVG या 2x PNG में डाउनलोड करें।",
    placeholder: "उस दृश्य या आर्टवर्क का वर्णन करें जिसे आप बनाना चाहते हैं...",
    generate: "आर्टवर्क बनाएं",
    generating: "आर्टवर्क तैयार हो रहा है...",
    styleLabel: "स्टाइल",
    ratioLabel: "आस्पेक्ट रेशियो",
    downloadSvg: "SVG डाउनलोड",
    downloadPng: "PNG डाउनलोड",
    copyPrompt: "प्रॉम्प्ट कॉपी करें",
    galleryTitle: "स्टूडियो गैलरी",
    emptyState: "अपना प्रॉम्प्ट लिखें और 'आर्टवर्क बनाएं' पर क्लिक करें।",
    tierNote:
      "स्टैंडर्ड API कुंजी पर यह स्टूडियो उच्च-गुणवत्ता वाला वेक्टर आर्टवर्क और HD PNG एक्सपोर्ट बनाता है। फोटोरियलिस्टिक इमेज मॉडल के लिए Settings > Secrets में बिलिंग-सक्षम API कुंजी चुनें।",
  },
  video: {
    title: "Video Studio",
    subtitle: "4-सीन एनिमेटेड स्टोरीबोर्ड फिल्म, कैमरा मोशन, सबटाइटल और वॉइसओवर तैयार करें।",
    placeholder: "अपने वीडियो की कहानी, माहौल और मुख्य दृश्यों का वर्णन करें...",
    generate: "स्टोरीबोर्ड बनाएं",
    generating: "सीन और स्टोरीबोर्ड डायरेक्ट हो रहे हैं...",
    moodLabel: "मूड",
    ratioLabel: "फ़ॉर्मेट",
    play: "चलाएं",
    pause: "रोकें",
    restart: "शुरू से",
    speakNarration: "सीन वॉइसओवर सुनें",
    exportScript: "स्क्रिप्ट डाउनलोड",
    sceneLabel: "सीन",
    galleryTitle: "सेव किए गए स्टोरीबोर्ड",
    emptyState: "कोई कहानी लिखें और 4-सीन एनिमेटेड स्टोरीबोर्ड डायरेक्ट करें।",
    tierNote:
      "स्टैंडर्ड API कुंजी पर यह स्टूडियो एनिमेटेड स्टोरीबोर्ड फिल्म और AI वॉइसओवर तैयार करता है। सीधे फोटोरियलिस्टिक MP4 वीडियो रेंडरिंग के लिए Settings > Secrets में बिलिंग-सक्षम API कुंजी चुनें।",
  },
  code: {
    title: "Code Generator",
    subtitle: "किसी भी भाषा में साफ़, कमेंटेड कोड और लाइव वेब प्रीव्यू तैयार करें।",
    placeholder: "बताएं आपको कौन-सा फ़ंक्शन, कंपोनेंट या स्क्रिप्ट चाहिए...",
    languageLabel: "प्रोग्रामिंग भाषा",
    generate: "कोड बनाएं",
    generating: "कोड लिखा जा रहा है...",
    copyCode: "कोड कॉपी करें",
    downloadFile: "फ़ाइल डाउनलोड",
    codeTab: "कोड",
    previewTab: "लाइव प्रीव्यू",
    explanationHeading: "कोड की व्याख्या",
    historyTitle: "पिछले स्निपेट्स",
    emptyState: "ऊपर अपनी आवश्यकता लिखें और 'कोड बनाएं' दबाएं।",
  },
  voice: {
    title: "Voice Assistant",
    subtitle: "हिंदी या इंग्लिश में बोलें और प्राकृतिक AI आवाज़ में तुरंत उत्तर सुनें।",
    startListening: "बोलना शुरू करें",
    stopListening: "सुनना रोकें",
    recordFallback: "ऑडियो रिकॉर्ड करें",
    stopRecording: "रिकॉर्डिंग भेजें",
    thinking: "जवाब तैयार हो रहा है...",
    speaking: "जवाब बोला जा रहा है...",
    ready: "सुनने के लिए तैयार",
    voiceLabel: "स्टूडियो आवाज़",
    autoSpeak: "उत्तर अपने-आप बोलें",
    clearHistory: "संवाद साफ़ करें",
    transcriptEmpty: "माइक्रोफ़ोन बटन दबाएं और हिंदी या इंग्लिश में कोई भी सवाल पूछें।",
    orTypePrompt: "या यहाँ लिखकर बोलवाएं...",
  },
  settings: {
    title: "Settings",
    subtitle: "अपनी भाषा, थीम, आवाज़ और लोकल स्टूडियो स्टोरेज प्रबंधित करें।",
    languageLabel: "स्टूडियो भाषा",
    languageDesc: "इंटरफ़ेस और AI के जवाबों की डिफ़ॉल्ट भाषा चुनें।",
    themeLabel: "दिखावट (थीम)",
    themeDesc: "डार्क और लाइट मोड के बीच स्विच करें।",
    voiceLabel: "वॉइस असिस्टेंट आवाज़",
    voiceDesc: "ऑडियो उत्तरों और स्टोरीबोर्ड वॉइसओवर के लिए आवाज़ चुनें।",
    autoSpeakLabel: "ऑटो-स्पीक उत्तर",
    autoSpeakDesc: "वॉइस असिस्टेंट में जवाब मिलते ही ऑडियो अपने-आप चलाएं।",
    storageLabel: "लोकल स्टूडियो डेटा",
    storageDesc: "इस ब्राउज़र में सेव की गई चैट, इमेज, स्टोरीबोर्ड और कोड हिस्ट्री साफ़ करें।",
    clearAll: "सभी हिस्ट्री साफ़ करें",
    confirmClear: "हाँ, सब साफ़ करें",
    cancel: "रद्द करें",
    clearedToast: "सभी लोकल स्टूडियो हिस्ट्री साफ़ कर दी गई।",
  },
  footer: "© 2026 LAIGARBOY07 STUDIO AI",
};

const ENGLISH_COPY: StudioStrings = {
  studioTagline: "Your Personal AI Studio",
  nav: {
    Home: "Dashboard",
    "AI Chat": "AI Chat",
    "Image Generator": "Image Studio",
    "Video Generator": "Video Studio",
    "Code Generator": "Code Generator",
    "Voice Assistant": "Voice Assistant",
    Settings: "Settings",
  },
  changeTheme: "Change Theme",
  lightMode: "Light Mode",
  darkMode: "Dark Mode",
  homeHeading: "LAIGARBOY07 STUDIO AI",
  homeSubtitle:
    "Chat, layered vector artwork, animated storyboards, clean code generation, and bilingual voice assistance in one focused workspace.",
  quickPromptPlaceholder: "Describe an idea—ask a question, design artwork, or generate code...",
  quickLaunchChat: "Ask in Chat",
  quickLaunchImage: "Create Artwork",
  quickLaunchCode: "Write Code",
  openTool: "Open tool",
  recentCreations: "Recent Creations",
  recentEmpty: "Your generated artwork, storyboards, and code snippets will appear here.",
  toolDescriptions: {
    chat: "Fast bilingual Hindi and English conversations with voice input and speech playback.",
    image: "Craft layered vector illustrations with curated color palettes and HD PNG/SVG export.",
    video: "Direct 4-scene animated storyboards with camera motion, subtitles, and AI narration.",
    code: "Generate clean, idiomatic code with clear explanations and live HTML preview.",
    voice: "Speak naturally in Hindi or English and hear studio-quality spoken AI responses.",
  },
  chat: {
    title: "AI Chat",
    newChat: "New Chat",
    placeholder: "Ask anything...",
    you: "You",
    assistant: "LAIGARBOY07 AI",
    copy: "Copy",
    copied: "Copied to clipboard.",
    listen: "Listen",
    stopAudio: "Stop",
    emptyTitle: "What would you like to build today?",
    emptyBody: "Type in Hindi or English, or use the microphone to speak your prompt.",
    starters: [
      "Give me 5 creative YouTube video concepts for tech creators",
      "Explain async/await in JavaScript with a clean practical example",
      "Write a concise motivational short story in Hindi",
      "Draft landing page hero copy for a modern creative studio",
    ],
  },
  image: {
    title: "Image Studio",
    subtitle: "Design layered studio vector artwork and export crisp SVG or 2x HD PNG files.",
    placeholder: "Describe the scene, subject, lighting, and composition you want...",
    generate: "Generate Artwork",
    generating: "Crafting artwork...",
    styleLabel: "Style",
    ratioLabel: "Aspect Ratio",
    downloadSvg: "Download SVG",
    downloadPng: "Download PNG",
    copyPrompt: "Copy Prompt",
    galleryTitle: "Studio Gallery",
    emptyState: "Enter a creative prompt and select Generate Artwork to begin.",
    tierNote:
      "Runs layered vector illustration with HD PNG export on the standard API key. For photorealistic raster image models, select a billing-enabled key in Settings > Secrets.",
  },
  video: {
    title: "Video Studio",
    subtitle: "Direct 4-scene animated storyboard films with camera movement, subtitles, and voiceover.",
    placeholder: "Describe your video story, visual atmosphere, and key shots...",
    generate: "Direct Storyboard",
    generating: "Directing scenes and storyboard...",
    moodLabel: "Visual Mood",
    ratioLabel: "Format",
    play: "Play",
    pause: "Pause",
    restart: "Restart",
    speakNarration: "Play Scene Voiceover",
    exportScript: "Export Script",
    sceneLabel: "Scene",
    galleryTitle: "Saved Storyboards",
    emptyState: "Describe a concept above to generate a playable 4-scene animated storyboard.",
    tierNote:
      "Runs animated storyboard direction with AI voiceover on the standard API key. For direct photorealistic MP4 video synthesis, select a billing-enabled key in Settings > Secrets.",
  },
  code: {
    title: "Code Generator",
    subtitle: "Generate structured, production-ready code with clear notes and live web preview.",
    placeholder: "Describe the component, algorithm, API, or webpage you need...",
    languageLabel: "Language",
    generate: "Generate Code",
    generating: "Writing code...",
    copyCode: "Copy Code",
    downloadFile: "Download File",
    codeTab: "Code",
    previewTab: "Live Preview",
    explanationHeading: "Explanation",
    historyTitle: "Recent Snippets",
    emptyState: "Describe what you want to build and select Generate Code.",
  },
  voice: {
    title: "Voice Assistant",
    subtitle: "Speak in Hindi or English and hear natural spoken answers powered by Gemini.",
    startListening: "Start Speaking",
    stopListening: "Stop Listening",
    recordFallback: "Record Audio",
    stopRecording: "Send Recording",
    thinking: "Thinking...",
    speaking: "Speaking...",
    ready: "Ready to listen",
    voiceLabel: "Studio Voice",
    autoSpeak: "Auto-speak replies",
    clearHistory: "Clear conversation",
    transcriptEmpty: "Press the microphone button and ask anything in Hindi or English.",
    orTypePrompt: "Or type a spoken prompt here...",
  },
  settings: {
    title: "Settings",
    subtitle: "Manage your studio language, theme, voice persona, and local storage.",
    languageLabel: "Studio Language",
    languageDesc: "Sets both interface copy and default AI response language.",
    themeLabel: "Appearance",
    themeDesc: "Switch cleanly between dark and light studio modes.",
    voiceLabel: "Voice Persona",
    voiceDesc: "Choose the default voice for Voice Assistant and storyboard narration.",
    autoSpeakLabel: "Auto-Speak Responses",
    autoSpeakDesc: "Automatically play voice audio after each Voice Assistant reply.",
    storageLabel: "Local Studio Data",
    storageDesc: "Remove locally saved chat history, artworks, storyboards, and code snippets.",
    clearAll: "Clear All History",
    confirmClear: "Confirm Clear",
    cancel: "Cancel",
    clearedToast: "All local studio history cleared.",
  },
  footer: "© 2026 LAIGARBOY07 STUDIO AI",
};

export function getStudioCopy(language: StudioLanguage): StudioStrings {
  return language === "Hindi" ? HINDI_COPY : ENGLISH_COPY;
}
