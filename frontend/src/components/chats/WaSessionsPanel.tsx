'use client';
import { useState, useEffect } from 'react';
import { whatsappApi } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useSocket } from '@/lib/socket';
import { X, Plus, Wifi, WifiOff, Trash2, RefreshCw, QrCode } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function WaSessionsPanel({ sessions, onClose, onRefresh }: {
  sessions: any[];
  onClose: () => void;
  onRefresh: () => void;
}) {
  const { user } = useAuth();
  const tenantId = user?.tenantId || user?.id || '';
  const { on } = useSocket(tenantId);
  const [qrData, setQrData] = useState<Record<string, string>>({});
  const [creating, setCreating] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [localSessions, setLocalSessions] = useState(sessions);

  useEffect(() => { setLocalSessions(sessions); }, [sessions]);

  // Listen for WA status updates (QR, connected, disconnected)
  useEffect(() => {
    const off = on('whatsapp_status', (data: any) => {
      if (data.status === 'qr' && data.qr) {
        setQrData((prev) => ({ ...prev, [data.sessionId]: data.qr }));
      }
      if (data.status === 'connected') {
        setQrData((prev) => { const n = { ...prev }; delete n[data.sessionId]; return n; });
        onRefresh();
      }
      if (data.status === 'disconnected') {
        onRefresh();
      }
      setLocalSessions((prev) =>
        prev.map((s) => s.sessionId === data.sessionId ? { ...s, connected: data.status === 'connected', phone: data.phone || s.phone } : s),
      );
    });
    return off;
  }, [on, onRefresh]);

  async function createSession() {
    if (!newLabel.trim()) return;
    setCreating(true);
    try {
      const res = await whatsappApi.createSession(newLabel.trim());
      setNewLabel('');
      // Session created, QR will come via WebSocket
    } catch (e: any) {
      alert(e.message);
    } finally {
      setCreating(false);
      onRefresh();
    }
  }

  async function deleteSession(sessionId: string) {
    if (!confirm('¿Desconectar esta sesión?')) return;
    await whatsappApi.deleteSession(sessionId, true);
    onRefresh();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end p-4 bg-black/30" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-sm h-[90vh] flex flex-col animate-slide-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h2 className="text-sm font-semibold">Sesiones WhatsApp</h2>
            <p className="text-[11px] text-muted-foreground">{localSessions.filter(s => s.connected).length} activas</p>
          </div>
          <button onClick={onClose} className="h-8 w-8 rounded-lg hover:bg-muted grid place-items-center transition">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Create new */}
        <div className="p-3 border-b flex gap-2">
          <input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Nombre de la sesión..."
            className="flex-1 h-9 px-3 rounded-lg border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            onKeyDown={(e) => e.key === 'Enter' && createSession()}
          />
          <button
            onClick={createSession}
            disabled={creating || !newLabel.trim()}
            className="h-9 px-3 bg-[#25D366] text-white rounded-lg text-sm font-medium hover:opacity-90 transition disabled:opacity-50 flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" />
            {creating ? '...' : 'Crear'}
          </button>
        </div>

        {/* Sessions list */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {localSessions.length === 0 && (
            <div className="text-center py-8 text-sm text-muted-foreground space-y-2">
              <QrCode className="h-10 w-10 mx-auto text-muted-foreground/50" />
              <p>No hay sesiones configuradas</p>
              <p className="text-xs">Crea una sesión y escanea el QR con tu WhatsApp</p>
            </div>
          )}

          {localSessions.map((session) => (
            <div key={session.sessionId} className="border rounded-xl overflow-hidden">
              <div className="flex items-center gap-3 p-3">
                <div className={cn('h-2.5 w-2.5 rounded-full shrink-0', session.connected ? 'bg-green-500 animate-pulse-dot' : 'bg-slate-300')} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">{session.sessionId}</div>
                  <div className="text-[11px] text-muted-foreground">
                    {session.connected ? (session.phone ? `+${session.phone}` : 'Conectado') : 'Desconectado'}
                  </div>
                </div>
                <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium',
                  session.connected ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600')}>
                  {session.connected ? 'Activo' : 'Inactivo'}
                </span>
                <button
                  onClick={() => deleteSession(session.sessionId)}
                  className="h-7 w-7 rounded-lg hover:bg-destructive/10 hover:text-destructive grid place-items-center transition text-muted-foreground"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* QR Code display */}
              {qrData[session.sessionId] && (
                <div className="border-t p-3 bg-slate-50 text-center space-y-2">
                  <p className="text-xs text-muted-foreground font-medium">Escanea con WhatsApp</p>
                  <img
                    src={qrData[session.sessionId]}
                    alt="QR Code"
                    className="w-40 h-40 mx-auto rounded-lg border"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Abre WhatsApp → Dispositivos vinculados → Vincular dispositivo
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="p-3 border-t">
          <button
            onClick={onRefresh}
            className="w-full h-9 flex items-center justify-center gap-2 rounded-lg border text-sm text-muted-foreground hover:bg-muted transition"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar estado
          </button>
        </div>
      </div>
    </div>
  );
}
