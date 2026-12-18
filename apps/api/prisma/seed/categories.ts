/** شجرة الفئات. الأيقونات أسماء lucide-react (بتستخدمها الواجهة). */

export type CategorySeed = {
  slug: string;
  ar: string;
  en: string;
  icon: string;
  children?: Array<{ slug: string; ar: string; en: string }>;
};

export const CATEGORIES: CategorySeed[] = [
  {
    slug: 'restaurants',
    ar: 'مطاعم',
    en: 'Restaurants',
    icon: 'utensils',
    children: [
      { slug: 'fast-food', ar: 'وجبات سريعة', en: 'Fast food' },
      { slug: 'grills', ar: 'مشويات', en: 'Grills' },
      { slug: 'oriental', ar: 'مأكولات شرقية', en: 'Oriental' },
      { slug: 'seafood', ar: 'مأكولات بحرية', en: 'Seafood' },
      { slug: 'pizza-pasta', ar: 'بيتزا ومكرونة', en: 'Pizza & pasta' },
      { slug: 'breakfast', ar: 'فطور مصري', en: 'Egyptian breakfast' },
    ],
  },
  {
    slug: 'cafes',
    ar: 'كافيهات',
    en: 'Cafes',
    icon: 'coffee',
    children: [
      { slug: 'specialty-coffee', ar: 'قهوة مختصة', en: 'Specialty coffee' },
      { slug: 'desserts', ar: 'حلويات', en: 'Desserts' },
      { slug: 'shisha-cafes', ar: 'مقاهي وشيشة', en: 'Traditional cafes' },
      { slug: 'juice-bars', ar: 'عصائر', en: 'Juice bars' },
    ],
  },
  {
    slug: 'clothing',
    ar: 'ملابس',
    en: 'Clothing',
    icon: 'shirt',
    children: [
      { slug: 'mens-wear', ar: 'ملابس رجالي', en: "Men's wear" },
      { slug: 'womens-wear', ar: 'ملابس حريمي', en: "Women's wear" },
      { slug: 'kids-wear', ar: 'ملابس أطفال', en: "Kids' wear" },
      { slug: 'shoes-bags', ar: 'أحذية وحقائب', en: 'Shoes & bags' },
    ],
  },
  {
    slug: 'groceries',
    ar: 'سوبر ماركت وبقالة',
    en: 'Groceries',
    icon: 'shopping-basket',
    children: [
      { slug: 'supermarkets', ar: 'سوبر ماركت', en: 'Supermarkets' },
      { slug: 'bakeries', ar: 'مخابز', en: 'Bakeries' },
      { slug: 'butchers', ar: 'جزارة', en: 'Butchers' },
    ],
  },
  {
    slug: 'health-beauty',
    ar: 'صحة وجمال',
    en: 'Health & beauty',
    icon: 'sparkles',
    children: [
      { slug: 'pharmacies', ar: 'صيدليات', en: 'Pharmacies' },
      { slug: 'salons', ar: 'صالونات', en: 'Salons' },
      { slug: 'barbers', ar: 'حلاقة رجالي', en: 'Barbers' },
      { slug: 'gyms', ar: 'جيم ولياقة', en: 'Gyms & fitness' },
      { slug: 'clinics', ar: 'عيادات', en: 'Clinics' },
    ],
  },
  {
    slug: 'electronics',
    ar: 'إلكترونيات',
    en: 'Electronics',
    icon: 'smartphone',
    children: [
      { slug: 'mobile-shops', ar: 'موبايلات', en: 'Mobile shops' },
      { slug: 'computers', ar: 'كمبيوتر ولابتوب', en: 'Computers' },
      { slug: 'appliances', ar: 'أجهزة منزلية', en: 'Appliances' },
    ],
  },
  {
    slug: 'home-furniture',
    ar: 'أثاث ومنزل',
    en: 'Home & furniture',
    icon: 'sofa',
  },
  {
    slug: 'automotive',
    ar: 'سيارات',
    en: 'Automotive',
    icon: 'car',
    children: [
      { slug: 'car-service', ar: 'صيانة سيارات', en: 'Car service' },
      { slug: 'car-wash', ar: 'غسيل سيارات', en: 'Car wash' },
      { slug: 'spare-parts', ar: 'قطع غيار', en: 'Spare parts' },
    ],
  },
  {
    slug: 'education',
    ar: 'تعليم',
    en: 'Education',
    icon: 'graduation-cap',
    children: [
      { slug: 'nurseries', ar: 'حضانات', en: 'Nurseries' },
      { slug: 'training-centers', ar: 'مراكز تدريب', en: 'Training centers' },
      { slug: 'bookstores', ar: 'مكتبات', en: 'Bookstores' },
    ],
  },
  {
    slug: 'services',
    ar: 'خدمات',
    en: 'Services',
    icon: 'wrench',
    children: [
      { slug: 'laundry', ar: 'مغاسل', en: 'Laundry' },
      { slug: 'maintenance', ar: 'صيانة وسباكة وكهرباء', en: 'Home maintenance' },
      { slug: 'printing', ar: 'مطابع وتصوير', en: 'Printing' },
    ],
  },
];
