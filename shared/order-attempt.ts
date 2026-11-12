type StoragePort = Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export type Selection = {productId:string;quantity:number}[];
export type Attempt = {id:string;items:Selection};
export class OrderAttempt {
  pending: Attempt | null;
  private key: string;
  constructor(private storage:StoragePort, token:string) {
    this.key = `dekas.pending.${token}`;
    const raw = storage.getItem(this.key);
    this.pending = raw ? JSON.parse(raw) : null;
    if (this.pending && (!/^[a-f\d-]{36}$/i.test(this.pending.id) || !Array.isArray(this.pending.items) || !this.pending.items.length || this.pending.items.some(i=>typeof i.productId!=='string'||!Number.isInteger(i.quantity)||i.quantity<1||i.quantity>99))) throw new Error('Bekleyen sipariş kaydı okunamadı. Restoran personeline danışın.');
  }
  begin(items:Selection):Attempt {
    if (this.pending) return this.pending;
    // getRandomValues also works on HTTP LAN previews; randomUUID requires a secure context.
    const bytes=crypto.getRandomValues(new Uint8Array(16));
    bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
    const hex=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
    const id=`${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
    const request = {id,items:structuredClone(items)};
    this.storage.setItem(this.key,JSON.stringify(request));
    this.pending = request;
    return request;
  }
  confirm() { this.storage.removeItem(this.key); this.pending = null; }
}
