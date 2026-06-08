'use client';
import { useEffect, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { adminApi, authApi } from '@/lib/api';
import { Users, TrendingUp, MessageSquare, Award, Edit3, CheckCircle, XCircle } from 'lucide-react';
import { CHANNEL_META, STATUS_META, cn } from '@/lib/utils';

export default function AdminPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editUser, setEditUser] = useState<any>(null);
  const [editForm, setEditForm] = useState({ name: '', role: '', isActive: true });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    adminApi.dashboard()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function openEdit(user: any) {
    setEditUser(user);
    setEditForm({ name: user.name, role: user.role, isActive: user.isActive });
  }

  async function saveUser() {
    if (!editUser) return;
    setSaving(true);
    try {
      await authApi.updateUser(editUser.id, editForm);
      const res = await adminApi.dashboard();
      setData(res);
      setEditUser(null);
    } catch (e: any) { alert(e.message); }
    finally { setSaving(false); }
  }

  const stats = data?.stats;

  return (
    <AppLayout>
      <div className="h-full overflow-y-auto">
        <div className="max-w-6xl mx-auto p-6 space-y-8">
          {/* Header */}
          <div>
            <h1 className="text-2xl font-bold">Panel de Administración</h1>
            <p className="text-sm text-muted-foreground mt-1">Gestión de usuarios, estadísticas y configuración del tenant</p>
          </div>

          {/* Stats cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Leads"
              value={loading ? '—' : stats?.total ?? 0}
              icon={<Users className="h-5 w-5" />}
              color="text-blue-600 bg-blue-50"
            />
            <StatCard
              label="Ganados"
              value={loading ? '—' : stats?.byStatus?.find((s: any) => s.status === 'won')?.count ?? 0}
              icon={<Award className="h-5 w-5" />}
              color="text-emerald-600 bg-emerald-50"
            />
            <StatCard
              label="En Proceso"
              value={loading ? '—' : (
                (stats?.byStatus?.find((s: any) => s.status === 'contacted')?.count ?? 0) +
                (stats?.byStatus?.find((s: any) => s.status === 'qualified')?.count ?? 0) +
                (stats?.byStatus?.find((s: any) => s.status === 'proposal')?.count ?? 0)
              )}
              icon={<TrendingUp className="h-5 w-5" />}
              color="text-amber-600 bg-amber-50"
            />
            <StatCard
              label="Usuarios Activos"
              value={loading ? '—' : data?.users?.filter((u: any) => u.isActive).length ?? 0}
              icon={<MessageSquare className="h-5 w-5" />}
              color="text-violet-600 bg-violet-50"
            />
          </div>

          {/* Charts row */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* By status */}
            <div className="bg-white border rounded-2xl p-5">
              <h3 className="text-sm font-semibold mb-4">Leads por Estado</h3>
              {loading ? (
                <div className="space-y-2">{Array.from({length: 5}).map((_,i) => <div key={i} className="h-8 bg-muted rounded animate-pulse" />)}</div>
              ) : (
                <div className="space-y-2.5">
                  {stats?.byStatus?.map((s: any) => {
                    const meta = STATUS_META[s.status] || {};
                    const pct = stats.total ? Math.round((s.count / stats.total) * 100) : 0;
                    return (
                      <div key={s.status}>
                        <div className="flex items-center justify-between mb-1">
                          <span className={cn('text-xs font-medium', meta.color)}>{meta.label}</span>
                          <span className="text-xs text-muted-foreground">{s.count} · {pct}%</span>
                        </div>
                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* By channel */}
            <div className="bg-white border rounded-2xl p-5">
              <h3 className="text-sm font-semibold mb-4">Leads por Canal</h3>
              {loading ? (
                <div className="space-y-2">{Array.from({length: 5}).map((_,i) => <div key={i} className="h-8 bg-muted rounded animate-pulse" />)}</div>
              ) : (
                <div className="space-y-2.5">
                  {stats?.byChannel?.map((c: any) => {
                    const meta = CHANNEL_META[c.channel] || {};
                    const pct = stats.total ? Math.round((c.count / stats.total) * 100) : 0;
                    return (
                      <div key={c.channel}>
                        <div className="flex items-center justify-between mb-1">
                          <span className={cn('text-xs font-medium', meta.textColor)}>{meta.label}</span>
                          <span className="text-xs text-muted-foreground">{c.count} · {pct}%</span>
                        </div>
                        <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                          <div className={cn('h-full rounded-full transition-all', meta.dot.replace('bg-[', 'bg-[').replace('bg-', 'bg-'))}
                            style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Users table */}
          <div className="bg-white border rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="text-sm font-semibold">Usuarios</h3>
              <span className="text-xs text-muted-foreground">{data?.users?.length ?? 0} usuarios</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/40 border-b">
                  <tr>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Usuario</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Rol</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Estado</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Desde</th>
                    <th className="w-10 px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {loading ? (
                    Array.from({length: 3}).map((_,i) => (
                      <tr key={i}>
                        {Array.from({length:5}).map((_,j) => (
                          <td key={j} className="px-5 py-4"><div className="h-4 bg-muted rounded animate-pulse w-20" /></td>
                        ))}
                      </tr>
                    ))
                  ) : data?.users?.map((u: any) => (
                    <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-5 py-3.5">
                        <div className="font-medium">{u.name}</div>
                        <div className="text-xs text-muted-foreground">{u.email}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="text-xs px-2 py-1 bg-secondary rounded-md capitalize">
                          {u.role?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        {u.isActive ? (
                          <span className="flex items-center gap-1.5 text-xs text-emerald-700">
                            <CheckCircle className="h-3.5 w-3.5" /> Activo
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-xs text-rose-700">
                            <XCircle className="h-3.5 w-3.5" /> Inactivo
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 hidden md:table-cell text-xs text-muted-foreground">
                        {new Date(u.createdAt).toLocaleDateString('es-PE')}
                      </td>
                      <td className="px-5 py-3.5">
                        <button
                          onClick={() => openEdit(u)}
                          className="h-7 w-7 rounded-lg hover:bg-muted grid place-items-center transition text-muted-foreground hover:text-foreground"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Edit user modal */}
      {editUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6 space-y-4 animate-fade-up">
            <h2 className="text-base font-semibold">Editar Usuario</h2>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Nombre</label>
                <input value={editForm.name} onChange={(e) => setEditForm(f => ({...f, name: e.target.value}))}
                  className="w-full h-9 px-3 rounded-lg border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Rol</label>
                <select value={editForm.role} onChange={(e) => setEditForm(f => ({...f, role: e.target.value}))}
                  className="w-full h-9 px-3 rounded-lg border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                  <option value="agent">Asesor</option>
                  <option value="tenant_admin">Admin</option>
                  <option value="super_admin">Super Admin</option>
                </select>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={editForm.isActive} onChange={(e) => setEditForm(f => ({...f, isActive: e.target.checked}))}
                  className="h-4 w-4 rounded" />
                <span className="text-sm">Usuario activo</span>
              </label>
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => setEditUser(null)} className="flex-1 h-9 rounded-lg border text-sm hover:bg-muted transition">Cancelar</button>
              <button onClick={saveUser} disabled={saving}
                className="flex-1 h-9 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition disabled:opacity-60">
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

function StatCard({ label, value, icon, color }: { label: string; value: any; icon: React.ReactNode; color: string }) {
  return (
    <div className="bg-white border rounded-2xl p-4 flex items-center gap-4">
      <div className={cn('h-10 w-10 rounded-xl grid place-items-center shrink-0', color)}>
        {icon}
      </div>
      <div>
        <div className="text-2xl font-bold leading-none">{value}</div>
        <div className="text-xs text-muted-foreground mt-1">{label}</div>
      </div>
    </div>
  );
}
