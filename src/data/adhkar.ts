export type DuaCategory =
  | "Morning"
  | "Evening"
  | "Salah"
  | "Masjid"
  | "Home & Travel"
  | "Sleep & Waking"
  | "Distress & Protection"
  | "Istighfar & Salawat";

export interface Supplication {
  id: string;
  category: DuaCategory;
  title: string;
  arabic: string;
  transliteration: string;
  translation: string;
  targetCount: number;
  reference: string;
  fadilah?: string;
  contextNotes?: string;
}

export const DUA_CATEGORIES: Array<{ id: "All" | "Saved" | DuaCategory; label: string; arabic: string }> = [
  { id: "All", label: "All Duas", arabic: "الكل" },
  { id: "Saved", label: "Saved", arabic: "المحفوظة" },
  { id: "Morning", label: "Morning", arabic: "أذكار الصباح" },
  { id: "Evening", label: "Evening", arabic: "أذكار المساء" },
  { id: "Salah", label: "After Salah", arabic: "أذكار الصلاة" },
  { id: "Masjid", label: "Masjid & Adhan", arabic: "المسجد والأذان" },
  { id: "Home & Travel", label: "Home & Travel", arabic: "المنزل والسفر" },
  { id: "Sleep & Waking", label: "Sleep & Waking", arabic: "النوم والاستيقاظ" },
  { id: "Distress & Protection", label: "Protection & Relief", arabic: "الكرب والحفظ" },
  { id: "Istighfar & Salawat", label: "Istighfar & Salawat", arabic: "الاستغفار والصلاة" },
];

export const AUTHENTIC_ADHKAR: Supplication[] = [
  // --- MORNING ---
  {
    id: "morning-asbahna",
    category: "Morning",
    title: "Entering the Morning Upon Fitrah",
    arabic:
      "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ",
    transliteration:
      "Aṣbaḥnā wa aṣbaḥal-mulku lillāh, wal-ḥamdu lillāh, lā ilāha illallāhu waḥdahū lā sharīka lah, lahul-mulku wa lahul-ḥamdu wa huwa ʿalā kulli shayʾin qadīr.",
    translation:
      "We have reached the morning and at this very time all sovereignty belongs to Allah, and all praise is for Allah. None has the right to be worshipped except Allah alone, without partner; to Him belongs all sovereignty and praise, and He is over all things omnipotent.",
    targetCount: 1,
    reference: "Sahih Muslim (2723)",
    fadilah: "Renews servitude and gratitude to Allah at the start of every day.",
  },
  {
    id: "morning-bismillah",
    category: "Morning",
    title: "Shield Against Harm (Morning)",
    arabic:
      "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
    transliteration:
      "Bismillāhil-ladhī lā yaḍurru maʿas-mihī shayʾun fil-arḍi wa lā fis-samāʾi wa huwas-samīʿul-ʿalīm.",
    translation:
      "In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.",
    targetCount: 3,
    reference: "Abu Dawud (5088), at-Tirmidhi (3388) · Sahih",
    fadilah: "Whoever recites this three times in the morning will not be touched by sudden affliction until evening.",
  },
  {
    id: "morning-raditu",
    category: "Morning",
    title: "Contentment with Allah, Islam & the Prophet ﷺ",
    arabic:
      "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا",
    transliteration:
      "Raḍītu billāhi Rabban, wa bil-Islāmi dīnan, wa bi-Muḥammadin ṣallallāhu ʿalayhi wa sallama Nabiyyā.",
    translation:
      "I am pleased with Allah as my Lord, with Islam as my religion, and with Muhammad (ﷺ) as my Prophet.",
    targetCount: 3,
    reference: "Abu Dawud (5072), at-Tirmidhi (3389) · Sahih",
    fadilah: "Whoever recites this three times in the morning and evening, Allah has promised to please them on the Day of Resurrection.",
  },
  {
    id: "morning-hayyu-qayyum",
    category: "Morning",
    title: "Seeking Rectification of All Affairs",
    arabic:
      "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ وَلَا تَكِلْنِي إِلَىٰ نَفْسِي طَرْفَةَ عَيْنٍ",
    transliteration:
      "Yā Ḥayyu yā Qayyūmu bi-raḥmatika astaghīth, aṣliḥ lī shaʾnī kullahū wa lā takilnī ilā nafsī ṭarfata ʿayn.",
    translation:
      "O Ever-Living, O Sustainer of all, in Your mercy I seek relief; rectify all of my affairs and do not leave me to myself even for the blink of an eye.",
    targetCount: 1,
    reference: "An-Nasa'i (Al-Kubra 10405), al-Hakim · Hasan",
    fadilah: "Entrusts every decision and effort of the day entirely to Allah's care.",
  },

  // --- EVENING ---
  {
    id: "evening-amsayna",
    category: "Evening",
    title: "Entering the Evening Under Allah's Care",
    arabic:
      "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ",
    transliteration:
      "Amsaynā wa amsal-mulku lillāh, wal-ḥamdu lillāh, lā ilāha illallāhu waḥdahū lā sharīka lah, lahul-mulku wa lahul-ḥamdu wa huwa ʿalā kulli shayʾin qadīr.",
    translation:
      "We have reached the evening and at this very time all sovereignty belongs to Allah, and all praise is for Allah. None has the right to be worshipped except Allah alone, without partner; to Him belongs all sovereignty and praise.",
    targetCount: 1,
    reference: "Sahih Muslim (2723)",
  },
  {
    id: "evening-kalimat",
    category: "Evening",
    title: "Protection Through Allah's Perfect Words",
    arabic: "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ",
    transliteration: "Aʿūdhu bi-kalimātillāhit-tāmmāti min sharri mā khalaq.",
    translation: "I seek refuge in the perfect words of Allah from the evil of what He has created.",
    targetCount: 3,
    reference: "Sahih Muslim (2709)",
    fadilah: "Protects from harm throughout the night wherever one rests.",
  },
  {
    id: "evening-muawwidhat",
    category: "Evening",
    title: "Al-Ikhlas, Al-Falaq & An-Nas",
    arabic:
      "قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ",
    transliteration:
      "Qul huwallāhu aḥad, Allāhuṣ-ṣamad, lam yalid wa lam yūlad, wa lam yakul-lahū kufuwan aḥad. (Followed by Al-Falaq & An-Nas, 3× each)",
    translation:
      "Say, 'He is Allah, [who is] One, Allah, the Eternal Refuge. He neither begets nor is born, nor is there to Him any equivalent.'",
    targetCount: 3,
    reference: "Abu Dawud (5082), at-Tirmidhi (3575) · Sahih",
    fadilah: "Reciting Al-Ikhlas, Al-Falaq, and An-Nas three times morning and evening suffices against all harm.",
  },

  // --- SALAH ---
  {
    id: "salah-istighfar",
    category: "Salah",
    title: "Immediately After Tasleem",
    arabic:
      "أَسْتَغْفِرُ اللَّهَ (٣×) • اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ",
    transliteration:
      "Astaghfirullāh (3×). Allāhumma antas-salām wa minkas-salām, tabārakta yā dhal-jalāli wal-ikrām.",
    translation:
      "I ask Allah for forgiveness (3×). O Allah, You are Peace and from You comes peace; blessed are You, O Possessor of majesty and honor.",
    targetCount: 1,
    reference: "Sahih Muslim (591)",
    fadilah: "Mends shortcomings that occurred during the prayer.",
  },
  {
    id: "salah-tahlil",
    category: "Salah",
    title: "Declaration of Tawhid After Prayer",
    arabic:
      "لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ",
    transliteration:
      "Lā ilāha illallāhu waḥdahū lā sharīka lah, lahul-mulku wa lahul-ḥamdu wa huwa ʿalā kulli shayʾin qadīr. Allāhumma lā māniʿa limā aʿṭayt, wa lā muʿṭiya limā manaʿt, wa lā yanfaʿu dhal-jaddi minkal-jadd.",
    translation:
      "None has the right to be worshipped but Allah alone, without partner. To Him belongs sovereignty and praise, and He is omnipotent. O Allah, none can withhold what You give, and none can give what You withhold, nor can the fortune of any fortunate person avail against You.",
    targetCount: 1,
    reference: "Sahih al-Bukhari (844), Sahih Muslim (593)",
  },
  {
    id: "salah-kursi",
    category: "Salah",
    title: "Ayat al-Kursi After Every Fard Prayer",
    arabic:
      "اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ",
    transliteration:
      "Allāhu lā ilāha illā huwal-ḥayyul-qayyūm, lā taʾkhudhuhū sinatuw-wa lā nawm, lahū mā fis-samāwāti wa mā fil-arḍ, man dhal-ladhī yashfaʿu ʿindahū illā bi-idhnih, yaʿlamu mā bayna aydīhim wa mā khalfahum, wa lā yuḥīṭūna bi-shayʾim-min ʿilmihī illā bimā shāʾ, wasiʿa kursiyyuhus-samāwāti wal-arḍ, wa lā yaʾūduhū ḥifẓuhumā, wa huwal-ʿaliyyul-ʿaẓīm.",
    translation:
      "Allah — there is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth...",
    targetCount: 1,
    reference: "An-Nasa'i (Al-Kubra 9928) · Sahih",
    fadilah:
      "Nothing stands between the one who recites Ayat al-Kursi after every obligatory prayer and entering Paradise except death.",
  },
  {
    id: "salah-a-inni",
    category: "Salah",
    title: "Seeking Help in Remembrance & Excellence",
    arabic: "اللَّهُمَّ أَعِنِّي عَلَىٰ ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ",
    transliteration: "Allāhumma aʿinnī ʿalā dhikrika, wa shukrika, wa ḥusni ʿibādatik.",
    translation:
      "O Allah, help me to remember You, to be grateful to You, and to worship You in the best manner.",
    targetCount: 1,
    reference: "Abu Dawud (1522), an-Nasa'i (1303) · Sahih",
    fadilah: "The Prophet ﷺ specifically advised Muʿadh ibn Jabal never to omit this after every prayer.",
  },

  // --- MASJID & ADHAN ---
  {
    id: "adhan-response",
    category: "Masjid",
    title: "After Hearing the Adhan",
    arabic:
      "اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ",
    transliteration:
      "Allāhumma Rabba hādhihid-daʿwatit-tāmmah, waṣ-ṣalātil-qāʾimah, āti Muḥammadanil-wasīlata wal-faḍīlah, wabʿath-hu maqāmam-maḥmūdanil-ladhī waʿadtah.",
    translation:
      "O Allah, Lord of this perfect call and established prayer, grant Muhammad the intercession and favor, and raise him to the praised station that You have promised him.",
    targetCount: 1,
    reference: "Sahih al-Bukhari (614)",
    fadilah: "The Prophet's ﷺ intercession becomes guaranteed for the one who recites this upon hearing the Adhan.",
  },
  {
    id: "masjid-walking",
    category: "Masjid",
    title: "Walking to the Masjid (Dua an-Nur)",
    arabic:
      "اللَّهُمَّ اجْعَلْ فِي قَلْبِي نُورًا، وَفِي لِسَانِي نُورًا، وَفِي سَمْعِي نُورًا، وَفِي بَصَرِي نُورًا، وَمِنْ فَوْقِي نُورًا، وَمِنْ تَحْتِي نُورًا، وَعَنْ يَمِينِي نُورًا، وَعَنْ شِمَالِي نُورًا",
    transliteration:
      "Allāhummaj-ʿal fī qalbī nūrā, wa fī lisānī nūrā, wa fī samʿī nūrā, wa fī baṣarī nūrā, wa min fawqī nūrā, wa min taḥtī nūrā, wa ʿan yamīnī nūrā, wa ʿan shimālī nūrā.",
    translation:
      "O Allah, place light in my heart, light in my tongue, light in my hearing, light in my sight, light above me, light below me, light to my right, and light to my left.",
    targetCount: 1,
    reference: "Sahih al-Bukhari (6316), Sahih Muslim (763)",
  },
  {
    id: "masjid-enter",
    category: "Masjid",
    title: "Upon Entering the Masjid",
    arabic:
      "بِسْمِ اللَّهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَىٰ رَسُولِ اللَّهِ، اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
    transliteration:
      "Bismillāh, waṣ-ṣalātu was-salāmu ʿalā rasūlillāh, Allāhummaf-taḥ lī abwāba raḥmatik.",
    translation:
      "In the name of Allah, and peace and blessings be upon the Messenger of Allah. O Allah, open for me the gates of Your mercy.",
    targetCount: 1,
    reference: "Sahih Muslim (713), Ibn Majah (771)",
    contextNotes: "Step in with your right foot first.",
  },
  {
    id: "masjid-exit",
    category: "Masjid",
    title: "Upon Leaving the Masjid",
    arabic:
      "بِسْمِ اللَّهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَىٰ رَسُولِ اللَّهِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ، اللَّهُمَّ اعْصِمْنِي مِنَ الشَّيْطَانِ الرَّجِيمِ",
    transliteration:
      "Bismillāh, waṣ-ṣalātu was-salāmu ʿalā rasūlillāh, Allāhumma innī asʾaluka min faḍlik, Allāhummā-ʿṣimnī minash-shayṭānir-rajīm.",
    translation:
      "In the name of Allah, and peace and blessings be upon the Messenger of Allah. O Allah, I ask You from Your bounty. O Allah, guard me from the accursed Shaytan.",
    targetCount: 1,
    reference: "Sahih Muslim (713), Ibn Majah (773) · Sahih",
    contextNotes: "Step out with your left foot first.",
  },

  // --- HOME & TRAVEL ---
  {
    id: "home-exit",
    category: "Home & Travel",
    title: "When Leaving the House",
    arabic: "بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
    transliteration: "Bismillāh, tawakkaltu ʿalallāh, wa lā ḥawla wa lā quwwata illā billāh.",
    translation:
      "In the name of Allah, I place my trust in Allah; there is no might nor power except with Allah.",
    targetCount: 1,
    reference: "Abu Dawud (5095), at-Tirmidhi (3426) · Sahih",
    fadilah: "It is said to the servant: 'You are guided, defended, and protected', and Shaytan turns away.",
  },
  {
    id: "home-enter",
    category: "Home & Travel",
    title: "When Entering the House",
    arabic: "بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَىٰ رَبِّنَا تَوَكَّلْنَا",
    transliteration: "Bismillāhi walajnā, wa bismillāhi kharajnā, wa ʿalā rabbinā tawakkalnā.",
    translation:
      "In the name of Allah we enter, in the name of Allah we leave, and upon our Lord we rely.",
    targetCount: 1,
    reference: "Abu Dawud (5096)",
    contextNotes: "Follow by greeting your household with As-Salamu ʿAlaykum.",
  },
  {
    id: "travel-dua",
    category: "Home & Travel",
    title: "When Embarking on a Journey",
    arabic:
      "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ، وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ",
    transliteration:
      "Subḥānal-ladhī sakh-khara lanā hādhā wa mā kunnā lahū muqrinīn, wa innā ilā Rabbinā la-munqalibūn.",
    translation:
      "Glory to Him who has subjected this to us, and we could never have achieved it by ourselves, and indeed to our Lord we will return.",
    targetCount: 1,
    reference: "Sahih Muslim (1342)",
  },

  // --- SLEEP & WAKING ---
  {
    id: "sleep-bismika",
    category: "Sleep & Waking",
    title: "Before Sleeping",
    arabic: "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
    transliteration: "Bismikallāhumma amūtu wa aḥyā.",
    translation: "In Your name, O Allah, I die and I live.",
    targetCount: 1,
    reference: "Sahih al-Bukhari (6324)",
  },
  {
    id: "sleep-tasbih",
    category: "Sleep & Waking",
    title: "Tasbih Before Sleep",
    arabic: "سُبْحَانَ اللَّهِ (٣٣×) • الْحَمْدُ لِلَّهِ (٣٣×) • اللَّهُ أَكْبَرُ (٣٤×)",
    transliteration: "Subḥānallāh (33×), Alḥamdulillāh (33×), Allāhu Akbar (34×).",
    translation:
      "Glory be to Allah (33×), all praise is for Allah (33×), Allah is the Greatest (34×).",
    targetCount: 34,
    reference: "Sahih al-Bukhari (3705), Sahih Muslim (2727)",
    fadilah: "The Prophet ﷺ taught Fatimah (RA) that this is better for strength and barakah than a servant.",
  },
  {
    id: "waking-up",
    category: "Sleep & Waking",
    title: "Upon Waking Up",
    arabic: "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
    transliteration: "Alḥamdulillāhil-ladhī aḥyānā baʿda mā amātanā wa ilayhin-nushūr.",
    translation:
      "All praise is for Allah who restored us to life after causing us to die, and unto Him is the resurrection.",
    targetCount: 1,
    reference: "Sahih al-Bukhari (6312)",
  },

  // --- DISTRESS & PROTECTION ---
  {
    id: "yunus-distress",
    category: "Distress & Protection",
    title: "Dua of Prophet Yunus (In Any Hardship)",
    arabic: "لَا إِلَٰهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
    transliteration: "Lā ilāha illā anta subḥānaka innī kuntu minaẓ-ẓālimīn.",
    translation:
      "There is no deity except You; exalted are You! Indeed, I have been among the wrongdoers.",
    targetCount: 1,
    reference: "Surah Al-Anbiya 21:87 · at-Tirmidhi (3505) Sahih",
    fadilah: "No Muslim supplicates with these words in distress except that Allah answers them.",
  },
  {
    id: "anxiety-hamm",
    category: "Distress & Protection",
    title: "Relief from Worry, Grief & Debt",
    arabic:
      "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ",
    transliteration:
      "Allāhumma innī aʿūdhu bika minal-hammi wal-ḥazan, wal-ʿajzi wal-kasal, wal-bukhli wal-jubn, wa ḍalaʿid-dayni wa ghalabatir-rijāl.",
    translation:
      "O Allah, I seek refuge in You from worry and grief, from incapacity and laziness, from miserliness and cowardice, from being overwhelmed by debt and overpowered by people.",
    targetCount: 1,
    reference: "Sahih al-Bukhari (6363)",
  },
  {
    id: "rabbana-dunya",
    category: "Distress & Protection",
    title: "Comprehensive Good in Both Worlds",
    arabic:
      "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    transliteration:
      "Rabbanā ātinā fid-dunyā ḥasanatan wa fil-ākhirati ḥasanatan wa qinā ʿadhāban-nār.",
    translation:
      "Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.",
    targetCount: 1,
    reference: "Surah Al-Baqarah 2:201 · Sahih al-Bukhari (6389)",
    fadilah: "The most frequent supplication of the Prophet ﷺ.",
  },

  // --- ISTIGHFAR & SALAWAT ---
  {
    id: "sayyid-al-istighfar",
    category: "Istighfar & Salawat",
    title: "Sayyid al-Istighfar (Master Supplication for Forgiveness)",
    arabic:
      "اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَىٰ عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ",
    transliteration:
      "Allāhumma anta Rabbī lā ilāha illā ant, khalaqtanī wa anā ʿabduk, wa anā ʿalā ʿahdika wa waʿdika mastaṭaʿt, aʿūdhu bika min sharri mā ṣanaʿt, abūʾu laka bi-niʿmatika ʿalayy, wa abūʾu bi-dhambī faghfir lī fa-innahū lā yaghfirudh-dhunūba illā ant.",
    translation:
      "O Allah, You are my Lord; there is none worthy of worship but You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil I have done. I acknowledge Your favor upon me, and I confess my sin, so forgive me, for none forgives sins except You.",
    targetCount: 1,
    reference: "Sahih al-Bukhari (6306)",
    fadilah: "Whoever recites it with conviction in the morning or evening and passes away enters Paradise.",
  },
  {
    id: "salawat-ibrahimiyyah",
    category: "Istighfar & Salawat",
    title: "Salawat upon the Prophet ﷺ",
    arabic:
      "اللَّهُمَّ صَلِّ عَلَىٰ مُحَمَّدٍ وَعَلَىٰ آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَىٰ إِبْرَاهِيمَ وَعَلَىٰ آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ",
    transliteration:
      "Allāhumma ṣalli ʿalā Muḥammadin wa ʿalā āli Muḥammad, kamā ṣallayta ʿalā Ibrāhīma wa ʿalā āli Ibrāhīm, innaka Ḥamīdun Majīd.",
    translation:
      "O Allah, send prayers upon Muhammad and upon the family of Muhammad, as You sent prayers upon Ibrahim and upon the family of Ibrahim; indeed You are Praiseworthy and Glorious.",
    targetCount: 10,
    reference: "Sahih al-Bukhari (3370), Sahih Muslim (406)",
    fadilah: "Whoever sends one blessing upon the Prophet ﷺ, Allah sends ten blessings upon them.",
  },
];
