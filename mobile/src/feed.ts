import type { WaiterCommand, WaiterSnapshot } from './types';

interface FeedApi {
  snapshot(restaurant: string): Promise<WaiterSnapshot>;
  command(restaurant: string, command: WaiterCommand): Promise<WaiterSnapshot>;
}
interface FeedState {
  data: WaiterSnapshot | null;
  online: boolean;
  busy: boolean;
  loading: boolean;
  error: string;
}
function denied(error: unknown) {
  const value = error as { code?: string; message?: string; status?: number } | null;
  return ['PGRST301', 'PGRST302', 'PGRST303', '42501'].includes(value?.code ?? '')
    || value?.status === 401 || value?.status === 403
    || (value?.code === 'P0001' && /yetki|aktif değil/.test(value.message ?? ''));
}

// All network responses are scoped to a profile/connectivity generation.
export class WaiterFeed {
  private state: FeedState = { data: null, online: false, busy: false, loading: false, error: '' };
  private listeners = new Set<() => void>();
  private generation = 0;
  private restaurant: string | null = null;
  private connected = true;
  private readingGeneration: number | null = null;

  constructor(private api: FeedApi) {}
  getState = () => this.state;
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private update(patch: Partial<FeedState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach(listener => listener());
  }
  selectProfile(restaurant: string | null) {
    this.generation++;
    this.restaurant = restaurant;
    this.update({ data: null, online: false, busy: false, loading: !!restaurant, error: '' });
  }
  setConnected(connected: boolean) {
    if (this.connected === connected) return;
    this.connected = connected;
    this.generation++;
    this.update({ online: false, busy: false, loading: false, error: connected ? '' : 'Bağlantı bekleniyor. İşlemler durduruldu.' });
  }
  async refresh() {
    const restaurant = this.restaurant;
    const version = this.generation;
    if (!restaurant || !this.connected || this.state.busy || this.readingGeneration === version) return;
    this.readingGeneration = version;
    try {
      const data = await this.api.snapshot(restaurant);
      if (version === this.generation) this.update({ data, online: true, loading: false, error: '' });
    } catch (error) {
      if (version === this.generation) this.update({
        data: denied(error) ? null : this.state.data,
        online: false,
        loading: false,
        error: denied(error) ? 'Garson erişiminiz yok veya hesabınız aktif değil.' : 'Sunucuya ulaşılamıyor. Bağlantı yeniden kontrol ediliyor.',
      });
    } finally {
      if (this.readingGeneration === version) this.readingGeneration = null;
    }
  }
  async command(command: WaiterCommand) {
    if (!this.restaurant || !this.connected || !this.state.online || this.state.busy) throw new Error('İşlem için bağlantıyı bekleyin.');
    const version = ++this.generation;
    this.update({ busy: true, error: '' });
    try {
      const data = await this.api.command(this.restaurant, command);
      if (version === this.generation) this.update({ data, online: true });
    } catch (error) {
      if (version === this.generation) {
        this.update({ online: false, busy: false, data: denied(error) ? null : this.state.data,
          error: 'İşlemin sonucu yeniden kontrol ediliyor.' });
        await this.refresh();
      }
      throw error;
    } finally {
      if (version === this.generation) this.update({ busy: false });
    }
  }
}
