export const F4T_PARENT_ORIGIN = 'https://www.free4talk.com';

export interface F4TUser {
  id: string;
  role?: 'OWNER' | 'GUEST' | string;
}

export type F4TDisplayMode = 'NORMAL' | 'MINIMIZED';

class Free4TalkSDK {
  private readySent = false;
  private initialized = false;
  private listener?: (event: MessageEvent) => void;

  public inFree4Talk = false;
  public hasParticipantList = false;
  public displayMode: F4TDisplayMode = 'NORMAL';
  public me: F4TUser | null = null;
  public participants: F4TUser[] = [];

  public init(
    onUpdate: () => void,
    onMessage: (fromId: string, payload: unknown) => void,
    onParticipants?: (participants: F4TUser[]) => void
  ): () => void {
    if (this.initialized && this.listener) {
      window.removeEventListener('message', this.listener);
    }

    const handler = (event: MessageEvent) => {
      if (event.origin !== F4T_PARENT_ORIGIN && event.source !== window.parent) {
        return;
      }
      const data = event.data;
      if (!data || typeof data !== 'object') return;

      const msg = data as Record<string, unknown>;
      const cmd = msg.cmd;

      if (cmd === 'ME' && msg.data && typeof msg.data === 'object') {
        const u = msg.data as Record<string, unknown>;
        if (u.id) {
          this.inFree4Talk = true;
          this.me = {
            id: String(u.id),
            role: typeof u.role === 'string' ? u.role : undefined,
          };
          onUpdate();
        }
      } else if (cmd === 'PARTICIPANT_LIST' && Array.isArray(msg.data)) {
        this.inFree4Talk = true;
        this.hasParticipantList = true;
        this.participants = msg.data
          .filter((u): u is Record<string, unknown> => Boolean(u && typeof u === 'object' && 'id' in u))
          .map((u) => ({
            id: String(u.id),
            role: typeof u.role === 'string' ? u.role : undefined,
          }));
        onUpdate();
        if (onParticipants) onParticipants(this.participants);
      } else if (cmd === 'DISPLAY_MODE') {
        const mode = msg.data === 'MINIMIZED' ? 'MINIMIZED' : 'NORMAL';
        this.displayMode = mode;
        onUpdate();
      } else if (cmd === 'MESSAGE' && msg.data) {
        const envelope = msg.data as Record<string, unknown>;
        const fromId = String(
          msg.from ?? msg.fromId ?? msg.sender ?? envelope.from ?? ''
        );
        const payload = envelope.payload !== undefined ? envelope.payload : envelope;
        if (payload && typeof payload === 'object' && 'type' in payload) {
          onMessage(fromId, payload);
        }
      }
    };

    this.listener = handler;
    this.initialized = true;
    window.addEventListener('message', handler);

    if (!this.readySent && typeof window !== 'undefined' && window.parent && window.parent !== window) {
      this.readySent = true;
      window.parent.postMessage({ cmd: 'READY' }, F4T_PARENT_ORIGIN);
    }

    return () => {
      if (this.listener === handler) {
        window.removeEventListener('message', handler);
        this.listener = undefined;
        this.initialized = false;
      }
    };
  }

  /**
   * Returns the authoritative Room Owner ID.
   * Before PARTICIPANT_LIST arrives, only explicit role === 'OWNER' is trusted
   * so Guests never flash Owner controls during initial load.
   */
  public getOwnerId(): string | null {
    if (!this.inFree4Talk) return null;

    const all = new Map<string, F4TUser>();
    for (const p of this.participants) all.set(p.id, p);
    if (this.me) all.set(this.me.id, this.me);

    const list = Array.from(all.values());
    const explicitOwner = list.find((u) => u.role === 'OWNER');
    if (explicitOwner) return explicitOwner.id;

    // Wait for PARTICIPANT_LIST before falling back to lowest userId
    if (!this.hasParticipantList) return null;
    if (list.length === 0) return this.me?.id ?? null;

    list.sort((a, b) => a.id.localeCompare(b.id));
    return list[0].id;
  }

  public isMeOwner(): boolean {
    if (!this.inFree4Talk) return true;
    if (!this.me) return false;
    if (this.me.role === 'OWNER') return true;
    if (!this.hasParticipantList) return false;
    return this.getOwnerId() === this.me.id;
  }

  public sendTo(targetId: string, payload: unknown, protocol: 'TCP' | 'UDP' = 'TCP') {
    if (!this.inFree4Talk || !this.me) return;
    if (!targetId || targetId === this.me.id) return;
    if (window.parent && window.parent !== window) {
      window.parent.postMessage(
        { cmd: 'MESSAGE', protocol, to: targetId, data: payload },
        F4T_PARENT_ORIGIN
      );
    }
  }

  public broadcast(payload: unknown, protocol: 'TCP' | 'UDP' = 'TCP') {
    if (!this.inFree4Talk || !this.me) return;
    for (const p of this.participants) {
      if (p.id !== this.me.id) {
        this.sendTo(p.id, payload, protocol);
      }
    }
  }

  public getAvatarUrl(userId: string): string {
    const params = new URLSearchParams({
      id: userId,
      type: 'avatar',
      width: '100%',
      height: '100%',
    });
    return `${F4T_PARENT_ORIGIN}/external-app-client.html?${params.toString()}`;
  }

  public getNameUrl(userId: string, opts: Record<string, string> = {}): string {
    const params = new URLSearchParams({
      id: userId,
      type: 'name',
      width: '100%',
      height: '100%',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif",
      fontSize: '13px',
      fontWeight: '700',
      lineHeight: '18px',
      color: '#f5f2ff',
      ...opts,
    });
    return `${F4T_PARENT_ORIGIN}/external-app-client.html?${params.toString()}`;
  }
}

export const f4tSdk = new Free4TalkSDK();
