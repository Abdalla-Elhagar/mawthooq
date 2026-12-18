import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  Linking,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { authed, errorText, get, signIn, signOut, signUp, type Branch, type Me, type Review } from './src/api';

const statusLabel: Record<string, string> = {
  pending: 'غير موثّق بعد',
  verified: '✓ موثّق',
  suspended: 'التوثيق موقوف',
  revoked: 'التوثيق مسحوب',
  expired: 'التوثيق منتهي',
  under_review: 'قيد المراجعة',
};

const sorts = [
  ['relevance', 'الأنسب'],
  ['community_rating', 'تقييم الناس'],
  ['inspection_score', 'درجة التفتيش'],
  ['newest', 'الأحدث'],
  ['most_reviewed', 'الأكثر تقييماً'],
] as const;

function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let cancelled = false;
    load()
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError(null);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(errorText(e));
      });
    return () => {
      cancelled = true;
    };
  }, [load, tick]);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  return { data, error, reload };
}

function Fallback({ error, retry }: { error: string | null; retry: () => void }) {
  if (!error) return <ActivityIndicator style={s.state} color="#0f766e" />;
  return (
    <Pressable onPress={retry} style={s.state}>
      <Text style={s.muted}>{error}</Text>
      <Text style={s.link}>حاول تاني</Text>
    </Pressable>
  );
}

function Button({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={[s.button, danger && s.danger]}>
      <Text style={s.buttonText}>{label}</Text>
    </Pressable>
  );
}

function BranchList({ branches, onOpen, empty }: { branches: Branch[]; onOpen: (b: Branch) => void; empty: string }) {
  return (
    <FlatList
      data={branches}
      keyExtractor={(b) => b.id}
      ListEmptyComponent={<Text style={[s.muted, s.state]}>{empty}</Text>}
      renderItem={({ item }) => (
        <Pressable style={s.card} onPress={() => onOpen(item)}>
          <Text style={s.name}>{item.nameAr}</Text>
          <Text style={s.text}>{item.address}</Text>
          <Text style={s.badge}>{statusLabel[item.verificationStatus] ?? item.verificationStatus}</Text>
        </Pressable>
      )}
    />
  );
}

function SearchScreen({ onOpen }: { onOpen: (b: Branch) => void }) {
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<string>('relevance');
  const load = useCallback(
    () => get<Branch[]>(`/branches?sort=${sort}${q ? `&q=${encodeURIComponent(q)}` : ''}`),
    [q, sort],
  );
  const { data, error, reload } = useLoad(load);
  return (
    <View style={s.flex}>
      <TextInput style={s.input} placeholder="ابحث عن نشاط أو عنوان..." value={input} onChangeText={setInput} onSubmitEditing={() => setQ(input.trim())} returnKeyType="search" maxLength={100} />
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.chips}>
          {sorts.map(([key, label]) => (
            <Pressable key={key} onPress={() => setSort(key)} style={[s.chip, sort === key && s.chipActive]}>
              <Text style={sort === key ? s.chipActiveText : s.chipText}>{label}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>
      {data ? <BranchList branches={data} onOpen={onOpen} empty="مفيش نتائج." /> : <Fallback error={error} retry={reload} />}
    </View>
  );
}

function FavoritesScreen({ onOpen }: { onOpen: (b: Branch) => void }) {
  const load = useCallback(() => authed<Branch[]>('/me/favorites'), []);
  const { data, error, reload } = useLoad(load);
  return data ? (
    <View style={s.flex}>
      <BranchList branches={data} onOpen={onOpen} empty="مفيش أماكن في المفضلة لسه." />
    </View>
  ) : (
    <Fallback error={error} retry={reload} />
  );
}

function BranchScreen({ branch, onBack }: { branch: Branch; onBack: () => void }) {
  const loadReviews = useCallback(() => get<Review[]>(`/reviews/branch/${branch.id}`), [branch.id]);
  const loadFavorites = useCallback(() => authed<Branch[]>('/me/favorites'), []);
  const reviews = useLoad(loadReviews);
  const favorites = useLoad(loadFavorites);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [busy, setBusy] = useState(false);
  const saved = favorites.data?.some((b) => b.id === branch.id) ?? false;

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  async function run(action: () => Promise<unknown>, done: string, after: () => void) {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      Alert.alert(done);
      after();
    } catch (e) {
      Alert.alert(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  function send(kind: 'reviews' | 'complaints') {
    const t = title.trim();
    if (!t) return Alert.alert('اكتب عنوان الأول');
    void run(
      () => authed(`/${kind}`, 'POST', { branchId: branch.id, titleAr: t, titleEn: t, contentAr: content.trim(), ...(kind === 'reviews' ? { rating } : {}) }),
      kind === 'reviews' ? 'تقييمك اتنشر' : 'الشكوى اتسجلت',
      () => {
        setTitle('');
        setContent('');
        reviews.reload();
      },
    );
  }

  const open = (url: string) => Linking.openURL(url).catch(() => Alert.alert('تعذّر فتح الرابط'));
  const whatsapp = branch.whatsapp?.replace(/\D/g, '');

  return (
    <ScrollView style={s.flex} keyboardShouldPersistTaps="handled">
      <Pressable onPress={onBack}>
        <Text style={s.link}>رجوع</Text>
      </Pressable>
      <Text style={s.title}>{branch.nameAr}</Text>
      <Text style={[s.text, s.center]}>{branch.address}</Text>
      {branch.description ? <Text style={s.text}>{branch.description}</Text> : null}
      <View style={s.verify}>
        <Text style={s.muted}>الاعتماد الرسمي</Text>
        <Text style={s.verifyText}>{statusLabel[branch.verificationStatus] ?? branch.verificationStatus}</Text>
      </View>
      {branch.openingHours ? (
        <View style={s.card}>
          <Text style={s.name}>مواعيد العمل</Text>
          <Text style={s.text}>{branch.openingHours}</Text>
        </View>
      ) : null}
      {branch.phone ? <Button label="اتصال" onPress={() => open(`tel:${branch.phone}`)} /> : null}
      {whatsapp ? <Button label="واتساب" onPress={() => open(`https://wa.me/${whatsapp}`)} /> : null}
      <Button
        label={saved ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
        onPress={() => void run(() => authed(`/me/favorites/${branch.id}`, saved ? 'DELETE' : 'PUT'), 'تم', favorites.reload)}
      />

      <Text style={s.section}>تقييمات الناس</Text>
      {reviews.data ? (
        reviews.data.length ? (
          reviews.data.map((r) => (
            <View key={r.id} style={s.card}>
              <Text style={s.name}>{'★'.repeat(r.rating)}  {r.titleAr}</Text>
              {r.contentAr ? <Text style={s.text}>{r.contentAr}</Text> : null}
            </View>
          ))
        ) : (
          <Text style={s.muted}>مفيش تقييمات لسه.</Text>
        )
      ) : (
        <Fallback error={reviews.error} retry={reviews.reload} />
      )}

      <Text style={s.section}>تقييم أو شكوى</Text>
      <View style={s.stars}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={() => setRating(n)} hitSlop={8} accessibilityLabel={`${n} نجوم`}>
            <Text style={[s.star, n <= rating && s.starOn]}>★</Text>
          </Pressable>
        ))}
      </View>
      <TextInput style={s.input} placeholder="العنوان" value={title} onChangeText={setTitle} maxLength={200} />
      <TextInput style={[s.input, s.multiline]} placeholder="التفاصيل" value={content} onChangeText={setContent} multiline maxLength={5000} />
      <Button label="نشر التقييم" onPress={() => send('reviews')} />
      <Button label="إرسال كشكوى" danger onPress={() => send('complaints')} />
      <View style={s.spacer} />
    </ScrollView>
  );
}

function AccountScreen() {
  const load = useCallback(() => authed<Me>('/auth/me'), []);
  const { data, error, reload } = useLoad(load);
  const [signedOut, setSignedOut] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [form, setForm] = useState({ email: '', password: '', nameAr: '', nameEn: '' });

  async function submit() {
    try {
      if (mode === 'signin') await signIn(form.email.trim(), form.password);
      else await signUp({ ...form, email: form.email.trim() });
      setSignedOut(false);
      reload();
    } catch (e) {
      Alert.alert(errorText(e));
    }
  }

  async function logout() {
    await signOut().catch(() => undefined);
    setSignedOut(true);
  }

  if (data && !error && !signedOut) {
    return (
      <View style={s.flex}>
        <View style={s.card}>
          <Text style={s.name}>{data.nameAr ?? 'حسابي'}</Text>
          <Text style={s.text}>{data.email}</Text>
        </View>
        <Button label="تسجيل الخروج" danger onPress={() => void logout()} />
      </View>
    );
  }
  if (!data && !error) return <Fallback error={null} retry={reload} />;

  const field = (key: keyof typeof form, placeholder: string, secure = false) => (
    <TextInput style={s.input} placeholder={placeholder} value={form[key]} onChangeText={(v) => setForm({ ...form, [key]: v })} secureTextEntry={secure} autoCapitalize="none" keyboardType={key === 'email' ? 'email-address' : 'default'} />
  );
  return (
    <ScrollView style={s.flex} keyboardShouldPersistTaps="handled">
      <Text style={s.section}>{mode === 'signin' ? 'تسجيل الدخول' : 'حساب جديد'}</Text>
      {mode === 'signup' ? (
        <>
          {field('nameAr', 'الاسم بالعربي')}
          {field('nameEn', 'Name in English')}
        </>
      ) : null}
      {field('email', 'البريد الإلكتروني')}
      {field('password', 'كلمة المرور', true)}
      <Button label={mode === 'signin' ? 'دخول' : 'إنشاء الحساب'} onPress={() => void submit()} />
      <Pressable onPress={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
        <Text style={s.link}>{mode === 'signin' ? 'ما عندكش حساب؟ سجّل' : 'عندك حساب؟ ادخل'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const tabs = [
  ['search', 'بحث'],
  ['favorites', 'المفضلة'],
  ['account', 'حسابي'],
] as const;

export default function App() {
  const [tab, setTab] = useState<(typeof tabs)[number][0]>('search');
  const [selected, setSelected] = useState<Branch | null>(null);
  const back = useCallback(() => setSelected(null), []);
  return (
    <SafeAreaView style={s.screen}>
      <View style={s.body}>
        {selected ? (
          <BranchScreen branch={selected} onBack={back} />
        ) : tab === 'search' ? (
          <SearchScreen onOpen={setSelected} />
        ) : tab === 'favorites' ? (
          <FavoritesScreen onOpen={setSelected} />
        ) : (
          <AccountScreen />
        )}
      </View>
      {!selected ? (
        <View style={s.tabbar}>
          {tabs.map(([key, label]) => (
            <Pressable key={key} style={s.tab} onPress={() => setTab(key)}>
              <Text style={[s.tabText, tab === key && s.tabActive]}>{label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <StatusBar style="dark" />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f8faf9', paddingTop: 40 },
  body: { flex: 1 },
  flex: { flex: 1, padding: 16 },
  center: { textAlign: 'center' },
  title: { fontSize: 26, fontWeight: '800', color: '#102a27', textAlign: 'center', marginBottom: 8 },
  section: { fontSize: 19, fontWeight: '700', color: '#102a27', marginTop: 24, marginBottom: 12, textAlign: 'center' },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e3eae8', borderRadius: 14, padding: 13, marginBottom: 12, textAlign: 'right' },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  chips: { marginBottom: 12, flexGrow: 0 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e3eae8', marginEnd: 8 },
  chipActive: { backgroundColor: '#0f766e', borderColor: '#0f766e' },
  chipText: { color: '#5f716e' },
  chipActiveText: { color: '#fff', fontWeight: '600' },
  card: { backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#e3eae8', padding: 15, marginBottom: 10 },
  name: { fontSize: 16, fontWeight: '700', color: '#102a27', textAlign: 'right' },
  text: { marginTop: 5, color: '#334e4a', textAlign: 'right' },
  badge: { marginTop: 9, color: '#0f766e', fontWeight: '600', textAlign: 'right' },
  verify: { alignItems: 'center', backgroundColor: '#e6f2f0', borderRadius: 16, padding: 16, marginVertical: 14 },
  verifyText: { marginTop: 6, fontSize: 18, fontWeight: '700', color: '#0f766e' },
  button: { backgroundColor: '#0f766e', borderRadius: 14, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  danger: { backgroundColor: '#c62828' },
  buttonText: { color: '#fff', fontWeight: '700' },
  muted: { color: '#5f716e', textAlign: 'center' },
  link: { color: '#0f766e', paddingVertical: 12, textAlign: 'center', fontWeight: '600' },
  state: { marginTop: 40, padding: 16 },
  stars: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginBottom: 12 },
  star: { fontSize: 36, color: '#d6dedc' },
  starOn: { color: '#f5b301' },
  spacer: { height: 48 },
  tabbar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#e3eae8', backgroundColor: '#fff' },
  tab: { flex: 1, paddingVertical: 14, alignItems: 'center' },
  tabText: { color: '#5f716e', fontWeight: '600' },
  tabActive: { color: '#0f766e' },
});
