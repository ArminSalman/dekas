import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Linking, Platform, Pressable, RefreshControl,
  ScrollView, StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { configError } from './src/api';
import { useWaiter } from './src/useWaiter';
import { themes, type Colors } from './src/theme';
import type { WaiterCommand, WaiterOrder } from './src/types';
import { notificationDestination } from './src/lifecycle';
import { notificationAction } from './src/notification-state';

const labels = { pending: 'Onay bekliyor', queued: 'Sipariş alındı', preparing: 'Hazırlanıyor', ready: 'Servise hazır' };
const money = (amount: number) => `${amount.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ₺`;
function elapsed(createdAt: number) {
  const minutes = Math.max(0, Math.floor((Date.now() - createdAt) / 60000));
  return minutes < 1 ? 'Az önce' : `${minutes} dk önce`;
}

export default function App() {
  return <SafeAreaProvider><WaiterApp /></SafeAreaProvider>;
}

function WaiterApp() {
  const waiter = useWaiter();
  const systemTheme = useColorScheme();
  const [theme, setTheme] = useState<'light' | 'dark'>(systemTheme === 'dark' ? 'dark' : 'light');
  const colors = themes[theme];
  const styles = makeStyles(colors);
  const [tab, setTab] = useState<'tasks' | 'tables' | 'account'>('tasks');
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [, tick] = useState(0);
  const openedEvents = useRef(new Set<string>());

  useEffect(() => {
    AsyncStorage.getItem('dekas.theme').then(value => { if (value === 'dark' || value === 'light') setTheme(value); });
    const timer = setInterval(() => tick(value => value + 1), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    setSelectedTable(null); setNotice('');
    if (waiter.session) setPassword('');
  }, [waiter.session?.user.id, waiter.profile?.restaurantId]);

  useEffect(() => {
    if (!waiter.session || !waiter.profile) return;
    let alive = true;
    const open = async (response: Notifications.NotificationResponse) => {
      if (!alive) return;
      const data = response.notification.request.content.data ?? {};
      if (typeof data.eventId === 'string' && openedEvents.current.has(data.eventId)) {
        await Notifications.clearLastNotificationResponseAsync(); return;
      }
      if (typeof data.eventId === 'string') openedEvents.current.add(data.eventId);
      if (data.restaurantId !== waiter.profile!.restaurantId) {
        setNotice('Bildirim farklı bir restoran profiline ait. Hesap bölümünden profilinizi seçin.');
        setTab('account');
      } else {
        const snapshot = await waiter.refresh();
        if (!alive) return;
        const destination = notificationDestination(data, snapshot);
        setTab('tasks');
        setSelectedTable(destination.type === 'task' ? destination.tableId : null);
        setNotice(destination.type === 'task' ? 'Bildirimdeki masanın güncel görevleri gösteriliyor.' : 'Bu görev artık aktif listenizde değil.');
      }
      await Notifications.clearLastNotificationResponseAsync();
    };
    const listener = Notifications.addNotificationResponseReceivedListener(response => { void open(response); });
    Notifications.getLastNotificationResponseAsync().then(response => { if (response) void open(response); });
    return () => { alive = false; listener.remove(); };
  }, [waiter.session?.user.id, waiter.profile?.restaurantId]);

  const button = (label: string, onPress: () => void, disabled = false, secondary = false) => (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.button, secondary && styles.secondary, (disabled || pressed) && { opacity: disabled ? 0.45 : 0.75 }]}>
      <Text style={[styles.buttonText, secondary && { color: colors.text }]}>{label}</Text>
    </Pressable>
  );
  async function command(value: WaiterCommand) {
    setNotice('');
    try {
      await waiter.command(value);
      setNotice(value.type === 'approve' ? 'Sipariş onaylandı ve mutfağa gönderildi.' : value.type === 'serve' ? 'Sipariş servis edildi.' : 'Garson çağrısı tamamlandı.');
    } catch { Alert.alert('Durumu kontrol edin', 'İşlem doğrulanamadı. Güncel görev listesi yeniden okunuyor.'); }
  }
  function changeTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    void AsyncStorage.setItem('dekas.theme', next);
  }

  if (!waiter.authLoaded) return <SafeAreaView style={styles.page}><ActivityIndicator color={colors.primary} style={{ flex: 1 }} /></SafeAreaView>;
  if (!waiter.session) return (
    <SafeAreaView style={styles.page}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.login}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Image source={require('./assets/dekas-mark.png')} style={{ width: 41, height: 41 }} accessibilityIgnoresInvertColors/><Text style={[styles.brand, { color: colors.text }]}>dekas</Text></View>
          <Text style={styles.eyebrow}>GARSON</Text>
          <View style={{ height: 40 }} />
          <Text style={styles.title}>Servis başlıyor</Text>
          <Text style={styles.description}>Masalarınız, siparişleriniz ve çağrılarınız tek yerde</Text>
          {!!(configError || waiter.authError) && <Text accessibilityRole="alert" style={styles.warning}>{configError || waiter.authError}</Text>}
          {!configError && <View style={{ gap: 12, marginTop: 24 }}>
            <Text style={styles.label}>E-posta</Text>
            <TextInput style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address"
              autoComplete="username" textContentType="username" placeholder="E-posta adresiniz" placeholderTextColor={colors.muted} accessibilityLabel="E-posta" />
            <Text style={styles.label}>Parola</Text>
            <TextInput style={styles.input} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none"
              autoComplete="current-password" textContentType="password" placeholder="Parolanız" placeholderTextColor={colors.muted} accessibilityLabel="Parola" />
            {button(waiter.authBusy ? 'Giriş yapılıyor…' : 'Giriş yap', () => { void waiter.login(email, password); }, waiter.authBusy || !email.trim() || !password)}
          </View>}
          <Text style={[styles.small, { marginTop: 24 }]}>Restoranınıza bağlı garson hesabınızla giriş yapın.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );

  if (!waiter.profile) return <SafeAreaView style={styles.page}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Image source={require('./assets/dekas-mark.png')} style={{ width: 41, height: 41 }} accessibilityIgnoresInvertColors/><Text style={[styles.brand, { color: colors.text }]}>dekas</Text></View><Text style={styles.title}>Restoranınızı seçin</Text>
      {!!(waiter.profileError || waiter.authError) && <Text style={styles.warning}>{waiter.profileError || waiter.authError}</Text>}
      {waiter.profiles.map(profile => <View key={profile.restaurantId} style={styles.card}>
        <Text style={styles.cardTitle}>{profile.restaurantName}</Text><Text style={styles.description}>{profile.waiterName}{profile.active ? '' : ' · Hesap pasif'}</Text>
        {button('Devam et', () => { void waiter.selectProfile(profile); }, !profile.active)}
      </View>)}
      {!waiter.profiles.length && <Text style={styles.description}>Hesabınıza bağlı garson profili bulunamadı. Restoran sorumlusundan hesap eşleştirmesini kontrol etmesini isteyin.</Text>}
      {button('Yeniden kontrol et', () => { void waiter.loadProfiles(); }, false, true)}
      {button('Çıkış yap', () => { void waiter.logout(); }, waiter.authBusy, true)}
    </ScrollView>
  </SafeAreaView>;

  const orders = waiter.data?.orders.filter(order => selectedTable === null || order.tableId === selectedTable) ?? [];
  const calls = waiter.data?.calls.filter(call => selectedTable === null || call.tableId === selectedTable) ?? [];
  const actionable = waiter.online && !waiter.busy;
  const pendingCount = waiter.data?.orders.filter(order => order.status === 'pending' || order.status === 'ready').length ?? 0;
  function orderCard(order: WaiterOrder) {
    const action = order.status === 'pending' ? 'approve' : order.status === 'ready' ? 'serve' : null;
    return <View key={order.id} style={[styles.card, action && { borderColor: colors.primary }]}>
      <View style={styles.row}><Text style={styles.cardTitle}>Masa {order.tableId}</Text><Text style={styles.small}>{elapsed(order.createdAt)}</Text></View>
      <Text style={[styles.status, { color: order.status === 'ready' ? colors.success : colors.primary }]}>{labels[order.status]}</Text>
      {order.items.map(item => <View key={item.productId} style={styles.row}>
        <Text style={[styles.body, { flex: 1 }]}>{item.quantity} × {item.name}</Text><Text style={styles.body}>{money(item.unitPrice * item.quantity)}</Text>
      </View>)}
      <View style={[styles.row, styles.total]}><Text style={styles.label}>Toplam</Text><Text style={styles.cardTitle}>{money(order.items.reduce((total, item) => total + item.quantity * item.unitPrice, 0))}</Text></View>
      {action && button(action === 'approve' ? 'Onayla ve mutfağa gönder' : 'Servis edildi', () => { void command({ type: action, id: order.id, expected: order.status }); }, !actionable)}
    </View>;
  }
  return <SafeAreaView style={styles.page} edges={['top', 'left', 'right']}>
    <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
    <View style={styles.header}>
      <View><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Image source={require('./assets/dekas-mark.png')} style={{ width: 41, height: 41 }} accessibilityIgnoresInvertColors/><Text style={[styles.brand, { color: colors.text }]}>dekas</Text></View><Text style={styles.small}>{waiter.profile.restaurantName}</Text></View>
      <View style={styles.connection}><View style={[styles.dot, { backgroundColor: waiter.online ? colors.success : colors.warning }]} /><Text style={styles.small}>{waiter.online ? 'Bağlı' : 'Bağlantı bekleniyor'}</Text></View>
    </View>
    <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={waiter.loading} onRefresh={() => { void waiter.refresh(); }} tintColor={colors.primary} />}>
      {!!(waiter.error || waiter.authError) && <Text accessibilityRole="alert" style={styles.warning}>{waiter.error || waiter.authError}</Text>}
      {!!notice && <Pressable onPress={() => setNotice('')} accessibilityRole="button"><Text style={styles.notice}>{notice}</Text></Pressable>}
      {tab === 'tasks' && <>
        <Text style={styles.eyebrow}>{waiter.profile.waiterName}</Text><Text style={styles.title}>{selectedTable === null ? 'Görevleriniz' : `Masa ${selectedTable}`}</Text>
        {selectedTable !== null && button('Tüm görevleri göster', () => setSelectedTable(null), false, true)}
        {calls.map(call => <View key={call.id} style={[styles.card, { borderColor: colors.primary }]}>
          <View style={styles.row}><Text style={styles.cardTitle}>Masa {call.tableId}</Text><Text style={styles.small}>{elapsed(call.createdAt)}</Text></View>
          <Text style={styles.status}>Garson çağrısı</Text>
          {button('Çağrıyı tamamla', () => { void command({ type: 'resolveCall', id: call.id }); }, !actionable)}
        </View>)}
        {[...orders].sort((a, b) => Number(b.status === 'ready') - Number(a.status === 'ready')).map(orderCard)}
        {!orders.length && !calls.length && !waiter.loading && <View style={styles.empty}><Text style={styles.cardTitle}>{waiter.online ? 'Bekleyen görev yok' : 'Görevler bekleniyor'}</Text><Text style={styles.description}>{waiter.online ? 'Yeni siparişler ve çağrılar burada görünecek.' : 'Bağlantı kurulunca güncel görevleriniz yüklenecek.'}</Text></View>}
      </>}
      {tab === 'tables' && <>
        <Text style={styles.eyebrow}>{waiter.profile.waiterName}</Text><Text style={styles.title}>Masalarınız</Text>
        {waiter.data?.tables.map(table => <Pressable key={table.id} accessibilityRole="button" onPress={() => { setSelectedTable(table.id); setTab('tasks'); }} style={styles.card}>
          <View style={styles.row}><Text style={styles.cardTitle}>Masa {table.id}</Text><Text style={styles.small}>{table.seats} kişilik</Text></View>
          <Text style={styles.description}>{table.area}</Text>
          <Text style={styles.status}>{waiter.data!.orders.filter(order => order.tableId === table.id).length} sipariş · {waiter.data!.calls.filter(call => call.tableId === table.id).length} çağrı</Text>
          <Text style={[styles.label, { color: colors.primary }]}>Görevleri aç →</Text>
        </Pressable>)}
        {!waiter.data?.tables.length && <View style={styles.empty}><Text style={styles.cardTitle}>Henüz atanmış masa yok</Text><Text style={styles.description}>Yeni sipariş veya çağrı geldiğinde atanan masalar burada görünür.</Text></View>}
      </>}
      {tab === 'account' && <>
        <Text style={styles.title}>Hesabınız</Text>
        <View style={styles.card}><Text style={styles.cardTitle}>{waiter.profile.waiterName}</Text><Text style={styles.body}>{waiter.session.user.email}</Text><Text style={styles.small}>{waiter.profile.restaurantName}</Text></View>
        <View style={styles.card}><Text style={styles.cardTitle}>Bildirimler</Text><Text accessibilityLiveRegion="polite" style={styles.description}>{waiter.notificationStatus.message}</Text>
          {waiter.notificationStatus.kind === 'enabled'
            ? <Text accessibilityLiveRegion="polite" style={[styles.label, { color: colors.success }]}>✓ Bildirimler etkin</Text>
            : button(notificationAction(waiter.notificationStatus), () => { void waiter.registerPush(true); }, !waiter.online || waiter.notificationStatus.kind === 'checking', true)}
          {button('Telefon bildirim ayarlarını aç', () => { void Linking.openSettings(); }, false, true)}
        </View>
        {button(theme === 'light' ? 'Koyu temaya geç' : 'Açık temaya geç', changeTheme, false, true)}
        {waiter.profiles.length > 1 && button('Restoran değiştir', () => { void waiter.selectProfile(null); }, waiter.authBusy || waiter.busy, true)}
        {button(waiter.authBusy ? 'Çıkış yapılıyor…' : 'Çıkış yap', () => { void waiter.logout(); }, waiter.authBusy || waiter.busy, true)}
      </>}
    </ScrollView>
    <SafeAreaView edges={['bottom']} style={styles.navigation}>
      <View style={styles.row}>
        {([{ id: 'tasks', label: `Görevler${pendingCount + (waiter.data?.calls.length ?? 0) ? ` (${pendingCount + (waiter.data?.calls.length ?? 0)})` : ''}` }, { id: 'tables', label: 'Masalar' }, { id: 'account', label: 'Hesap' }] as const).map(item =>
          <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected: tab === item.id }} onPress={() => { setTab(item.id); if (item.id === 'tasks') setSelectedTable(null); }} style={[styles.navItem, tab === item.id && { backgroundColor: colors.tint }]}>
            <Text style={[styles.label, { color: tab === item.id ? colors.primary : colors.muted }]}>{item.label}</Text>
          </Pressable>)}
      </View>
    </SafeAreaView>
  </SafeAreaView>;
}

function makeStyles(c: Colors) {
  return StyleSheet.create({
    page: { flex: 1, backgroundColor: c.background },
    login: { flexGrow: 1, justifyContent: 'center', padding: 28, paddingBottom: 48 },
    content: { padding: 22, gap: 16, paddingBottom: 32 },
    header: { paddingHorizontal: 22, paddingTop: 14, paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: c.border, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
    brand: { color: c.primary, fontSize: 37, fontWeight: '800', letterSpacing: -2 },
    eyebrow: { color: c.muted, fontSize: 12, fontWeight: '700', letterSpacing: 2, marginTop: 4 },
    title: { color: c.text, fontSize: 30, fontWeight: '700', letterSpacing: -0.8 },
    description: { color: c.muted, fontSize: 15, lineHeight: 23 },
    card: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 20, gap: 13 },
    cardTitle: { color: c.text, fontSize: 20, fontWeight: '700' },
    body: { color: c.text, fontSize: 16, lineHeight: 23 },
    small: { color: c.muted, fontSize: 12, lineHeight: 18 },
    label: { color: c.text, fontSize: 14, fontWeight: '600' },
    input: { backgroundColor: c.surface, color: c.text, borderColor: c.border, borderWidth: 1, borderRadius: 12, padding: 16, fontSize: 16, minHeight: 54 },
    button: { backgroundColor: c.primary, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 17, minHeight: 54, alignItems: 'center', justifyContent: 'center' },
    buttonText: { color: c.primaryText, fontWeight: '700', fontSize: 15 },
    secondary: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
    status: { color: c.primary, fontWeight: '600', fontSize: 14 },
    total: { borderTopWidth: 1, borderTopColor: c.border, paddingTop: 14 },
    warning: { color: c.warning, backgroundColor: c.tint, padding: 16, borderRadius: 12, fontSize: 14, lineHeight: 21 },
    notice: { color: c.success, backgroundColor: c.surface, padding: 16, borderRadius: 12, fontSize: 14, lineHeight: 21 },
    connection: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 },
    dot: { width: 7, height: 7, borderRadius: 4 },
    empty: { paddingVertical: 48, paddingHorizontal: 16, gap: 10, alignItems: 'center' },
    navigation: { backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.border, paddingHorizontal: 16, paddingTop: 9 },
    navItem: { flex: 1, paddingVertical: 17, paddingHorizontal: 8, borderRadius: 12, alignItems: 'center', minHeight: 52 },
  });
}
