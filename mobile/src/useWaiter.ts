import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { authStorageKey, client, waiterApi } from './api';
import { WaiterFeed } from './feed';
import { disableNotifications, enableNotifications } from './notifications';
import type { WaiterProfile } from './types';
import { closeWaiterSession, recoverWaiterConnection } from './lifecycle';
import { loginFailureMessage } from './auth-error';
import { checkingNotification, type NotificationState } from './notification-state';

export function useWaiter() {
  const [feed] = useState(() => new WaiterFeed(waiterApi));
  const state = useSyncExternalStore(feed.subscribe, feed.getState);
  const [session, setSession] = useState<Session | null>(null);
  const [authLoaded, setAuthLoaded] = useState(!client);
  const [profiles, setProfiles] = useState<WaiterProfile[]>([]);
  const [profile, setProfile] = useState<WaiterProfile | null>(null);
  const [profileError, setProfileError] = useState('');
  const [notificationStatus, setNotificationStatus] = useState<NotificationState>(checkingNotification);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const authGeneration = useRef(0);
  const pushGeneration = useRef(0);
  const manualPush = useRef<number | null>(null);
  const closing = useRef(false);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  useEffect(() => {
    if (!client) return;
    let alive = true;
    const apply = (next: Session | null) => {
      if (!alive || closing.current) return;
      authGeneration.current++;
      pushGeneration.current++; manualPush.current = null; setNotificationStatus(checkingNotification);
      profileRef.current = null; feed.selectProfile(null);
      setProfile(null); setProfiles([]); setProfileError('');
      setSession(next); setAuthLoaded(true);
    };
    client.auth.getSession().then(({ data, error }) => {
      if (!alive) return;
      if (error) { setAuthError('Oturum okunamadı. Yeniden giriş yapın.'); setAuthLoaded(true); }
      else apply(data.session);
    });
    const { data } = client.auth.onAuthStateChange((event, next) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') apply(next);
    });
    return () => { alive = false; authGeneration.current++; data.subscription.unsubscribe(); feed.selectProfile(null); };
  }, [feed]);

  async function loadProfiles() {
    const generation = authGeneration.current;
    try {
      const next = await waiterApi.profiles();
      if (generation !== authGeneration.current) return;
      setProfiles(next); setProfileError('');
      const selected = profileRef.current;
      const matching = next.find(item => item.restaurantId === selected?.restaurantId);
      if (selected && (!matching || !matching.active)) { pushGeneration.current++; manualPush.current = null; setNotificationStatus(checkingNotification); profileRef.current = null; feed.selectProfile(null); setProfile(null); }
      if (!selected && next.length === 1 && next[0].active) {
        profileRef.current = next[0]; feed.selectProfile(next[0].restaurantId); setProfile(next[0]);
      }
    } catch { if (generation === authGeneration.current) setProfileError('Garson profili alınamadı. Bağlantıyı ve mobil migration kurulumunu kontrol edin.'); }
  }
  useEffect(() => { if (session) void loadProfiles(); }, [session]);

  useEffect(() => {
    let connected = true;
    let active = AppState.currentState === 'active';
    let recovering = false;
    let lastRecovery = 0;
    const recover = async () => {
      if (recovering || !session || closing.current) return;
      recovering = true;
      lastRecovery = Date.now();
      const generation = authGeneration.current;
      try {
        await recoverWaiterConnection({ loadProfiles, refresh: () => feed.refresh(), registerPush: () => registerPush(false),
          isCurrent: () => generation === authGeneration.current && !closing.current });
      } finally { recovering = false; }
    };
    const update = () => {
      feed.setConnected(connected && active);
      if (connected && active) { void feed.refresh(); void recover(); }
    };
    const unsubscribe = NetInfo.addEventListener(network => {
      connected = network.isConnected !== false && network.isInternetReachable !== false;
      update();
    });
    const listener = AppState.addEventListener('change', next => {
      active = next === 'active';
      if (active) { client?.auth.startAutoRefresh(); if (session) void loadProfiles(); }
      else client?.auth.stopAutoRefresh();
      update();
    });
    if (active) client?.auth.startAutoRefresh();
    update();
    const timer = setInterval(() => {
      if (active && connected) { void feed.refresh(); if (Date.now() - lastRecovery > 30000) void recover(); }
    }, 3000);
    return () => { unsubscribe(); listener.remove(); clearInterval(timer); };
  }, [feed, profile?.restaurantId, session?.user.id]);

  async function registerPush(requestPermission = false) {
    const selected = profileRef.current;
    if (!selected || closing.current || manualPush.current !== null) return;
    const version = ++pushGeneration.current;
    if (requestPermission) { manualPush.current = version; setNotificationStatus(checkingNotification); }
    try {
      const status = await enableNotifications(selected.restaurantId, requestPermission, () => version === pushGeneration.current && !closing.current);
      if (version === pushGeneration.current) setNotificationStatus(status);
    } catch { if (version === pushGeneration.current) setNotificationStatus({ kind: 'error', message: 'Push kaydı tamamlanamadı. Firebase/Expo ayarlarını ve bağlantıyı kontrol edin.' }); }
    finally { if (manualPush.current === version) manualPush.current = null; }
  }
  useEffect(() => { if (profile) void registerPush(false); }, [profile?.restaurantId, session?.user.id]);

  async function selectProfile(next: WaiterProfile | null) {
    pushGeneration.current++; manualPush.current = null; setNotificationStatus(checkingNotification);
    feed.selectProfile(null);
    profileRef.current = null;
    setProfile(null);
    try { await disableNotifications(); }
    catch { setProfileError('Bildirim aboneliği kapatılamadı. Bağlantıyı kontrol edip tekrar deneyin.'); return; }
    profileRef.current = next;
    feed.selectProfile(next?.restaurantId ?? null); setProfile(next);
  }
  async function login(email: string, password: string) {
    if (!client || authBusy) return;
    setAuthBusy(true); setAuthError('');
    try {
      const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
    } catch (error) { setAuthError(loginFailureMessage(error)); }
    finally { setAuthBusy(false); }
  }
  async function logout() {
    if (closing.current) return;
    closing.current = true;
    setAuthBusy(true);
    try {
      const clean = await closeWaiterSession({
        invalidate: () => {
          authGeneration.current++; pushGeneration.current++; manualPush.current = null; setNotificationStatus(checkingNotification); client?.auth.stopAutoRefresh();
          profileRef.current = null; feed.selectProfile(null); setProfile(null); setProfiles([]); setSession(null);
        },
        unregister: () => disableNotifications(),
        signOut: async () => { const { error } = await client!.auth.signOut({ scope: 'local' }); if (error) throw error; },
        clearStorage: () => AsyncStorage.multiRemove([authStorageKey, `${authStorageKey}-code-verifier`]),
      });
      setAuthError(clean ? '' : 'Çıkış yapıldı. Sunucudaki bildirim kaydı kapatılamadı; sonraki girişte yeniden eşleştirilecek.');
    } catch { setAuthError('Yerel oturum kaydı temizlenemedi. Telefonun depolama durumunu kontrol edin.'); }
    finally { closing.current = false; setAuthBusy(false); }
  }
  return { ...state, session, authLoaded, profiles, profile, profileError, notificationStatus, authBusy, authError,
    login, logout, selectProfile, loadProfiles, registerPush,
    refresh: async () => { await feed.refresh(); return feed.getState().data; }, command: feed.command.bind(feed) };
}
