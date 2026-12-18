/** بيانات تجريبية للتطوير فقط (SEED_DEMO=true). الأسماء والأرقام خيالية. */

export type DemoBranch = {
  key: string;
  ar: string;
  en: string;
  address: string;
  governorate: string; // كود المحافظة
  city: string; // الاسم الإنجليزي للمدينة
  area?: string; // الاسم الإنجليزي للمنطقة
  lat: number;
  lng: number;
  phone: string;
  whatsapp?: string;
  hours: string;
  description: string;
  verified: boolean;
};

export type DemoBusiness = {
  key: string;
  ar: string;
  en: string;
  category: string; // slug
  verified: boolean;
  trust: number;
  branches: DemoBranch[];
};

const HOURS_DAILY = 'يوميًا من 10 صباحًا حتى 12 منتصف الليل';
const HOURS_LATE = 'يوميًا من 12 ظهرًا حتى 2 صباحًا';
const HOURS_SHOP = 'السبت إلى الخميس من 10 صباحًا حتى 10 مساءً، والجمعة من 4 عصرًا';
const HOURS_CAFE = 'يوميًا من 8 صباحًا حتى 1 صباحًا';

export const DEMO_BUSINESSES: DemoBusiness[] = [
  {
    key: 'bayt-el-mashawy',
    ar: 'بيت المشويات',
    en: 'Bayt El Mashawy',
    category: 'grills',
    verified: true,
    trust: 92,
    branches: [
      {
        key: 'bayt-el-mashawy-bassioun',
        ar: 'بيت المشويات - بسيون',
        en: 'Bayt El Mashawy - Bassioun',
        address: 'شارع الجمهورية، بجوار مجلس المدينة، بسيون',
        governorate: 'GHR',
        city: 'Bassioun',
        lat: 30.9397,
        lng: 30.8164,
        phone: '01000000011',
        whatsapp: '01000000011',
        hours: HOURS_LATE,
        description: 'مشويات على الفحم، كفتة وكباب وفراخ مشوية، مع أطباق جانبية طازجة وجلسات عائلية.',
        verified: true,
      },
      {
        key: 'bayt-el-mashawy-tanta',
        ar: 'بيت المشويات - طنطا',
        en: 'Bayt El Mashawy - Tanta',
        address: 'شارع البحر، أمام ميدان الساعة، طنطا',
        governorate: 'GHR',
        city: 'Tanta',
        area: 'El Bahr Street',
        lat: 30.7865,
        lng: 31.0004,
        phone: '01000000012',
        hours: HOURS_LATE,
        description: 'فرع طنطا بتوصيل للمنازل وجلسات داخلية وخارجية.',
        verified: false,
      },
    ],
  },
  {
    key: 'rakwa-coffee',
    ar: 'ركوة كوفي',
    en: 'Rakwa Coffee',
    category: 'specialty-coffee',
    verified: true,
    trust: 88,
    branches: [
      {
        key: 'rakwa-coffee-nasr-city',
        ar: 'ركوة كوفي - مدينة نصر',
        en: 'Rakwa Coffee - Nasr City',
        address: 'شارع عباس العقاد، مدينة نصر، القاهرة',
        governorate: 'CAI',
        city: 'Cairo',
        area: 'Nasr City',
        lat: 30.0561,
        lng: 31.3301,
        phone: '01000000021',
        whatsapp: '01000000021',
        hours: HOURS_CAFE,
        description: 'قهوة مختصة محمصة محليًا، ومشروبات باردة وحلويات منزلية، ومكان هادئ للعمل والمذاكرة.',
        verified: true,
      },
      {
        key: 'rakwa-coffee-maadi',
        ar: 'ركوة كوفي - المعادي',
        en: 'Rakwa Coffee - Maadi',
        address: 'شارع 9، المعادي، القاهرة',
        governorate: 'CAI',
        city: 'Cairo',
        area: 'Maadi',
        lat: 29.9602,
        lng: 31.2569,
        phone: '01000000022',
        hours: HOURS_CAFE,
        description: 'فرع المعادي بتراس خارجي وواي فاي سريع.',
        verified: true,
      },
    ],
  },
  {
    key: 'nakhla-fashion',
    ar: 'النخلة للأزياء',
    en: 'El Nakhla Fashion',
    category: 'womens-wear',
    verified: true,
    trust: 81,
    branches: [
      {
        key: 'nakhla-fashion-mansoura',
        ar: 'النخلة للأزياء - المنصورة',
        en: 'El Nakhla Fashion - Mansoura',
        address: 'شارع الجمهورية، وسط البلد، المنصورة',
        governorate: 'DKH',
        city: 'Mansoura',
        lat: 31.0409,
        lng: 31.3785,
        phone: '01000000031',
        whatsapp: '01000000031',
        hours: HOURS_SHOP,
        description: 'أزياء نسائية عصرية وملابس محجبات، مع إمكانية الاستبدال خلال 14 يومًا.',
        verified: true,
      },
    ],
  },
  {
    key: 'sahtein-bakery',
    ar: 'مخبز وحلويات صحتين',
    en: 'Sahtein Bakery',
    category: 'bakeries',
    verified: false,
    trust: 60,
    branches: [
      {
        key: 'sahtein-bakery-tanta',
        ar: 'صحتين - طنطا',
        en: 'Sahtein - Tanta',
        address: 'شارع سيجر، بجوار محطة القطار، طنطا',
        governorate: 'GHR',
        city: 'Tanta',
        area: 'Sigar',
        lat: 30.7912,
        lng: 31.0087,
        phone: '01000000041',
        hours: 'يوميًا من 6 صباحًا حتى 11 مساءً',
        description: 'عيش بلدي وفينو وفطائر وحلويات شرقية طازجة طوال اليوم.',
        verified: false,
      },
    ],
  },
  {
    key: 'el-amal-pharmacy',
    ar: 'صيدلية الأمل',
    en: 'El Amal Pharmacy',
    category: 'pharmacies',
    verified: true,
    trust: 95,
    branches: [
      {
        key: 'el-amal-pharmacy-smouha',
        ar: 'صيدلية الأمل - سموحة',
        en: 'El Amal Pharmacy - Smouha',
        address: 'شارع فوزي معاذ، سموحة، الإسكندرية',
        governorate: 'ALX',
        city: 'Alexandria',
        area: 'Smouha',
        lat: 31.2156,
        lng: 29.9553,
        phone: '01000000051',
        whatsapp: '01000000051',
        hours: 'على مدار 24 ساعة',
        description: 'صيدلية مفتوحة 24 ساعة مع خدمة توصيل للمنازل وأدوية مستوردة ومستحضرات تجميل.',
        verified: true,
      },
    ],
  },
  {
    key: 'gym-forma',
    ar: 'فورما جيم',
    en: 'Forma Gym',
    category: 'gyms',
    verified: false,
    trust: 55,
    branches: [
      {
        key: 'gym-forma-tagamoa',
        ar: 'فورما جيم - التجمع',
        en: 'Forma Gym - Fifth Settlement',
        address: 'شارع التسعين الشمالي، التجمع الخامس، القاهرة الجديدة',
        governorate: 'CAI',
        city: 'New Cairo',
        area: 'Fifth Settlement',
        lat: 30.0074,
        lng: 31.4913,
        phone: '01000000061',
        whatsapp: '01000000061',
        hours: 'يوميًا من 6 صباحًا حتى 12 منتصف الليل',
        description: 'أجهزة حديثة، مدربون معتمدون، وحصص جماعية ومنطقة خاصة للسيدات.',
        verified: false,
      },
    ],
  },
  {
    key: 'mawal-electronics',
    ar: 'موبايل زون',
    en: 'Mobile Zone',
    category: 'mobile-shops',
    verified: true,
    trust: 77,
    branches: [
      {
        key: 'mawal-electronics-zagazig',
        ar: 'موبايل زون - الزقازيق',
        en: 'Mobile Zone - Zagazig',
        address: 'شارع سعد زغلول، الزقازيق',
        governorate: 'SHR',
        city: 'Zagazig',
        lat: 30.5877,
        lng: 31.502,
        phone: '01000000071',
        hours: HOURS_SHOP,
        description: 'هواتف جديدة ومستعملة بضمان، إكسسوارات وصيانة فورية.',
        verified: true,
      },
    ],
  },
  {
    key: 'pizza-borg',
    ar: 'بيتزا البرج',
    en: 'Pizza El Borg',
    category: 'pizza-pasta',
    verified: false,
    trust: 64,
    branches: [
      {
        key: 'pizza-borg-bassioun',
        ar: 'بيتزا البرج - بسيون',
        en: 'Pizza El Borg - Bassioun',
        address: 'شارع المحطة، بسيون',
        governorate: 'GHR',
        city: 'Bassioun',
        lat: 30.9412,
        lng: 30.8189,
        phone: '01000000081',
        whatsapp: '01000000081',
        hours: HOURS_DAILY,
        description: 'بيتزا بعجينة طازجة ومكرونة وفطائر، توصيل سريع داخل المدينة.',
        verified: false,
      },
    ],
  },
];

export const DEMO_REVIEWS: Array<{ rating: number; title: string; titleEn: string; content: string }> = [
  { rating: 5, title: 'تجربة ممتازة', titleEn: 'Excellent experience', content: 'الخدمة سريعة والمكان نظيف والأسعار مناسبة. هرجع تاني أكيد.' },
  { rating: 5, title: 'أنصح بيه بشدة', titleEn: 'Highly recommended', content: 'جودة عالية وتعامل محترم من الفريق كله.' },
  { rating: 4, title: 'كويس جدًا', titleEn: 'Very good', content: 'المستوى كويس جدًا، بس أحيانًا في زحمة وقت الذروة.' },
  { rating: 4, title: 'مكان محترم', titleEn: 'A decent place', content: 'الأسعار معقولة والمكان مريح، والخدمة كانت كويسة.' },
  { rating: 3, title: 'عادي', titleEn: 'Average', content: 'التجربة مقبولة، لكن الانتظار كان أطول من المتوقع.' },
  { rating: 5, title: 'الأفضل في المنطقة', titleEn: 'Best in the area', content: 'جربت أماكن كتير في المنطقة وده من أحسنهم من ناحية الجودة والخدمة.' },
];
