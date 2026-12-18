/** بيانات المحافظات والمدن والمناطق في مصر (مرجعية، آمنة للتشغيل في الإنتاج). */

export type CitySeed = { ar: string; en: string; areas?: Array<[string, string]> };
export type GovernorateSeed = { code: string; ar: string; en: string; cities: CitySeed[] };

export const GOVERNORATES: GovernorateSeed[] = [
  {
    code: 'CAI',
    ar: 'القاهرة',
    en: 'Cairo',
    cities: [
      {
        ar: 'القاهرة',
        en: 'Cairo',
        areas: [
          ['مدينة نصر', 'Nasr City'],
          ['مصر الجديدة', 'Heliopolis'],
          ['المعادي', 'Maadi'],
          ['الزمالك', 'Zamalek'],
          ['وسط البلد', 'Downtown'],
          ['شبرا', 'Shubra'],
          ['حلوان', 'Helwan'],
          ['المقطم', 'Mokattam'],
        ],
      },
      {
        ar: 'القاهرة الجديدة',
        en: 'New Cairo',
        areas: [
          ['التجمع الخامس', 'Fifth Settlement'],
          ['التجمع الأول', 'First Settlement'],
          ['الرحاب', 'Al Rehab'],
        ],
      },
      { ar: 'الشروق', en: 'El Shorouk' },
    ],
  },
  {
    code: 'GIZ',
    ar: 'الجيزة',
    en: 'Giza',
    cities: [
      {
        ar: 'الجيزة',
        en: 'Giza',
        areas: [
          ['الدقي', 'Dokki'],
          ['المهندسين', 'Mohandessin'],
          ['العجوزة', 'Agouza'],
          ['فيصل', 'Faisal'],
          ['الهرم', 'Haram'],
        ],
      },
      { ar: 'السادس من أكتوبر', en: '6th of October' },
      { ar: 'الشيخ زايد', en: 'Sheikh Zayed' },
    ],
  },
  {
    code: 'ALX',
    ar: 'الإسكندرية',
    en: 'Alexandria',
    cities: [
      {
        ar: 'الإسكندرية',
        en: 'Alexandria',
        areas: [
          ['سموحة', 'Smouha'],
          ['ستانلي', 'Stanley'],
          ['سيدي جابر', 'Sidi Gaber'],
          ['المنتزه', 'Montaza'],
          ['العجمي', 'Agami'],
          ['محطة الرمل', 'Raml Station'],
        ],
      },
      { ar: 'برج العرب', en: 'Borg El Arab' },
    ],
  },
  {
    code: 'GHR',
    ar: 'الغربية',
    en: 'Gharbia',
    cities: [
      {
        ar: 'طنطا',
        en: 'Tanta',
        areas: [
          ['شارع البحر', 'El Bahr Street'],
          ['سيجر', 'Sigar'],
          ['الإستاد', 'El Estad'],
          ['ميدان الساعة', 'Clock Square'],
        ],
      },
      { ar: 'المحلة الكبرى', en: 'El Mahalla El Kubra' },
      { ar: 'كفر الزيات', en: 'Kafr El Zayat' },
      { ar: 'زفتى', en: 'Zefta' },
      { ar: 'السنطة', en: 'El Santa' },
      { ar: 'بسيون', en: 'Bassioun' },
      { ar: 'قطور', en: 'Qutur' },
      { ar: 'سمنود', en: 'Samannoud' },
    ],
  },
  {
    code: 'DKH',
    ar: 'الدقهلية',
    en: 'Dakahlia',
    cities: [
      { ar: 'المنصورة', en: 'Mansoura' },
      { ar: 'ميت غمر', en: 'Mit Ghamr' },
      { ar: 'طلخا', en: 'Talkha' },
      { ar: 'السنبلاوين', en: 'El Senbellawein' },
      { ar: 'دكرنس', en: 'Dikirnis' },
      { ar: 'بلقاس', en: 'Belqas' },
    ],
  },
  {
    code: 'SHR',
    ar: 'الشرقية',
    en: 'Sharqia',
    cities: [
      { ar: 'الزقازيق', en: 'Zagazig' },
      { ar: 'العاشر من رمضان', en: '10th of Ramadan' },
      { ar: 'بلبيس', en: 'Belbeis' },
      { ar: 'منيا القمح', en: 'Minya El Qamh' },
      { ar: 'أبو كبير', en: 'Abu Kabir' },
      { ar: 'فاقوس', en: 'Faqous' },
      { ar: 'ههيا', en: 'Hihya' },
    ],
  },
  {
    code: 'QLY',
    ar: 'القليوبية',
    en: 'Qalyubia',
    cities: [
      { ar: 'بنها', en: 'Banha' },
      { ar: 'شبرا الخيمة', en: 'Shubra El Kheima' },
      { ar: 'قليوب', en: 'Qalyub' },
      { ar: 'الخانكة', en: 'El Khanka' },
      { ar: 'الخصوص', en: 'El Khosous' },
      { ar: 'طوخ', en: 'Toukh' },
      { ar: 'القناطر الخيرية', en: 'El Qanater El Khayreya' },
    ],
  },
  {
    code: 'MNF',
    ar: 'المنوفية',
    en: 'Monufia',
    cities: [
      { ar: 'شبين الكوم', en: 'Shebin El Kom' },
      { ar: 'منوف', en: 'Menouf' },
      { ar: 'السادات', en: 'Sadat City' },
      { ar: 'أشمون', en: 'Ashmoun' },
      { ar: 'الباجور', en: 'El Bagour' },
      { ar: 'قويسنا', en: 'Quesna' },
      { ar: 'تلا', en: 'Tala' },
    ],
  },
  {
    code: 'BHR',
    ar: 'البحيرة',
    en: 'Beheira',
    cities: [
      { ar: 'دمنهور', en: 'Damanhour' },
      { ar: 'كفر الدوار', en: 'Kafr El Dawwar' },
      { ar: 'رشيد', en: 'Rashid' },
      { ar: 'إدكو', en: 'Edko' },
      { ar: 'أبو حمص', en: 'Abu Hummus' },
      { ar: 'إيتاي البارود', en: 'Itay El Barud' },
      { ar: 'كوم حمادة', en: 'Kom Hamada' },
    ],
  },
  {
    code: 'KFS',
    ar: 'كفر الشيخ',
    en: 'Kafr El Sheikh',
    cities: [
      { ar: 'كفر الشيخ', en: 'Kafr El Sheikh' },
      { ar: 'دسوق', en: 'Desouk' },
      { ar: 'بيلا', en: 'Bella' },
      { ar: 'فوه', en: 'Fuwwah' },
      { ar: 'بلطيم', en: 'Baltim' },
      { ar: 'مطوبس', en: 'Metoubes' },
      { ar: 'سيدي سالم', en: 'Sidi Salem' },
    ],
  },
  {
    code: 'DMT',
    ar: 'دمياط',
    en: 'Damietta',
    cities: [
      { ar: 'دمياط', en: 'Damietta' },
      { ar: 'دمياط الجديدة', en: 'New Damietta' },
      { ar: 'رأس البر', en: 'Ras El Bar' },
      { ar: 'فارسكور', en: 'Faraskur' },
      { ar: 'كفر سعد', en: 'Kafr Saad' },
    ],
  },
  {
    code: 'PTS',
    ar: 'بورسعيد',
    en: 'Port Said',
    cities: [
      { ar: 'بورسعيد', en: 'Port Said' },
      { ar: 'بورفؤاد', en: 'Port Fouad' },
    ],
  },
  {
    code: 'ISM',
    ar: 'الإسماعيلية',
    en: 'Ismailia',
    cities: [
      { ar: 'الإسماعيلية', en: 'Ismailia' },
      { ar: 'فايد', en: 'Fayed' },
      { ar: 'القنطرة شرق', en: 'El Qantara Sharq' },
      { ar: 'التل الكبير', en: 'Tell El Kebir' },
    ],
  },
  { code: 'SUZ', ar: 'السويس', en: 'Suez', cities: [{ ar: 'السويس', en: 'Suez' }] },
  {
    code: 'SIN',
    ar: 'جنوب سيناء',
    en: 'South Sinai',
    cities: [
      { ar: 'شرم الشيخ', en: 'Sharm El Sheikh' },
      { ar: 'الطور', en: 'El Tor' },
      { ar: 'دهب', en: 'Dahab' },
      { ar: 'نويبع', en: 'Nuweiba' },
      { ar: 'سانت كاترين', en: 'Saint Catherine' },
    ],
  },
  {
    code: 'SIS',
    ar: 'شمال سيناء',
    en: 'North Sinai',
    cities: [
      { ar: 'العريش', en: 'Arish' },
      { ar: 'الشيخ زويد', en: 'Sheikh Zuweid' },
      { ar: 'رفح', en: 'Rafah' },
      { ar: 'بئر العبد', en: 'Bir El Abd' },
    ],
  },
  {
    code: 'FYM',
    ar: 'الفيوم',
    en: 'Faiyum',
    cities: [
      { ar: 'الفيوم', en: 'Faiyum' },
      { ar: 'سنورس', en: 'Sinnuris' },
      { ar: 'إطسا', en: 'Itsa' },
      { ar: 'طامية', en: 'Tamiya' },
      { ar: 'إبشواي', en: 'Ibshaway' },
    ],
  },
  {
    code: 'BNS',
    ar: 'بني سويف',
    en: 'Beni Suef',
    cities: [
      { ar: 'بني سويف', en: 'Beni Suef' },
      { ar: 'الواسطى', en: 'El Wasta' },
      { ar: 'ناصر', en: 'Nasser' },
      { ar: 'ببا', en: 'Beba' },
      { ar: 'الفشن', en: 'El Fashn' },
      { ar: 'سمسطا', en: 'Samasta' },
    ],
  },
  {
    code: 'MNY',
    ar: 'المنيا',
    en: 'Minya',
    cities: [
      { ar: 'المنيا', en: 'Minya' },
      { ar: 'ملوي', en: 'Mallawi' },
      { ar: 'سمالوط', en: 'Samalut' },
      { ar: 'مغاغة', en: 'Maghagha' },
      { ar: 'بني مزار', en: 'Beni Mazar' },
      { ar: 'أبو قرقاص', en: 'Abu Qurqas' },
      { ar: 'ديرمواس', en: 'Deir Mawas' },
    ],
  },
  {
    code: 'AST',
    ar: 'أسيوط',
    en: 'Asyut',
    cities: [
      { ar: 'أسيوط', en: 'Asyut' },
      { ar: 'ديروط', en: 'Dairut' },
      { ar: 'منفلوط', en: 'Manfalut' },
      { ar: 'القوصية', en: 'El Qusiya' },
      { ar: 'أبنوب', en: 'Abnub' },
      { ar: 'أبو تيج', en: 'Abu Tig' },
      { ar: 'صدفا', en: 'Sidfa' },
    ],
  },
  {
    code: 'SHG',
    ar: 'سوهاج',
    en: 'Sohag',
    cities: [
      { ar: 'سوهاج', en: 'Sohag' },
      { ar: 'أخميم', en: 'Akhmim' },
      { ar: 'جرجا', en: 'Girga' },
      { ar: 'طما', en: 'Tima' },
      { ar: 'طهطا', en: 'Tahta' },
      { ar: 'المراغة', en: 'El Maragha' },
      { ar: 'البلينا', en: 'El Balyana' },
    ],
  },
  {
    code: 'QNA',
    ar: 'قنا',
    en: 'Qena',
    cities: [
      { ar: 'قنا', en: 'Qena' },
      { ar: 'نجع حمادي', en: 'Nag Hammadi' },
      { ar: 'قوص', en: 'Qus' },
      { ar: 'دشنا', en: 'Dishna' },
      { ar: 'أبو تشت', en: 'Abu Tesht' },
      { ar: 'فرشوط', en: 'Farshut' },
    ],
  },
  {
    code: 'LXR',
    ar: 'الأقصر',
    en: 'Luxor',
    cities: [
      { ar: 'الأقصر', en: 'Luxor' },
      { ar: 'إسنا', en: 'Esna' },
      { ar: 'أرمنت', en: 'Armant' },
      { ar: 'الطود', en: 'El Tod' },
    ],
  },
  {
    code: 'ASW',
    ar: 'أسوان',
    en: 'Aswan',
    cities: [
      { ar: 'أسوان', en: 'Aswan' },
      { ar: 'كوم أمبو', en: 'Kom Ombo' },
      { ar: 'إدفو', en: 'Edfu' },
      { ar: 'دراو', en: 'Daraw' },
      { ar: 'نصر النوبة', en: 'Nasr El Nuba' },
    ],
  },
  {
    code: 'RSS',
    ar: 'البحر الأحمر',
    en: 'Red Sea',
    cities: [
      { ar: 'الغردقة', en: 'Hurghada' },
      { ar: 'سفاجا', en: 'Safaga' },
      { ar: 'القصير', en: 'El Quseir' },
      { ar: 'مرسى علم', en: 'Marsa Alam' },
      { ar: 'رأس غارب', en: 'Ras Gharib' },
    ],
  },
  {
    code: 'WAD',
    ar: 'الوادي الجديد',
    en: 'New Valley',
    cities: [
      { ar: 'الخارجة', en: 'El Kharga' },
      { ar: 'الداخلة', en: 'El Dakhla' },
      { ar: 'الفرافرة', en: 'El Farafra' },
      { ar: 'باريس', en: 'Paris' },
      { ar: 'بلاط', en: 'Balat' },
    ],
  },
  {
    code: 'MAT',
    ar: 'مطروح',
    en: 'Matrouh',
    cities: [
      { ar: 'مرسى مطروح', en: 'Marsa Matrouh' },
      { ar: 'الحمام', en: 'El Hamam' },
      { ar: 'العلمين', en: 'El Alamein' },
      { ar: 'سيوة', en: 'Siwa' },
      { ar: 'الضبعة', en: 'El Dabaa' },
    ],
  },
];

/** كود قصير ثابت من الاسم الإنجليزي (بيتخزن في cities.code / areas.code ويتحدد منه الـ upsert). */
export function slugCode(en: string): string {
  return en
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 20);
}
