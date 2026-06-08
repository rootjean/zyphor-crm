'use client';
import { useEffect, useState, useCallback } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import { leadsApi } from '@/lib/api';
import { CHANNEL_META, STATUS_META, initials, cn } from '@/lib/utils';
import ChannelIcon from '@/components/ui/ChannelIcon';
import { Plus, Search, Filter, MoreHorizontal, Phone, Mail, Trash2, Edit3, ChevronLeft, ChevronRight } from 'lucide-react';
import CreateLeadModal from '@/components/leads/CreateLeadModal';
import EditLeadModal from '@/components/leads/EditLeadModal';

const CHANNELS = ['', 'whatsapp', 'facebook', 'instagram', 'tiktok', 'form', 'organic', 'call'];
const STATUSES = ['', 'new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];

export default function LeadsPage() {
  const [leads, setLeads] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterChannel, setFilterChannel] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [editLead, setEditLead] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await leadsApi.getAll({
        search: search || undefined,
        status: filterStatus || undefined,
        channel: filterChannel || undefined,
        page,
        limit: 20,
      });
      setLeads(res.data);
      setTotal(res.total);
      setPages(res.pages);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [search, filterStatus, filterChannel, page]);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);
  useEffect(() => {
    leadsApi.stats().then(setStats).catch(() => {});
  }, [leads.length]);

  async function deleteLead(id: string) {
    if (!confirm('¿Eliminar este lead?')) return;
    await leadsApi.delete(id);
    fetchLeads();
  }

  return (
    <AppLayout>
      <div className="h-full flex flex-col">
        {/* Header */}
        <div className="border-b bg-white px-6 py-4 flex items-center gap-4 flex-wrap">
          <div>
            <h1 className="text-lg font-bold">Leads</h1>
            <p className="text-xs text-muted-foreground">{total} contactos en total</p>
          </div>

          {/* Stats pills */}
          {stats && (
            <div className="flex items-center gap-2 flex-wrap ml-2">
              {stats.byStatus?.slice(0, 4).map((s: any) => {
                const meta = STATUS_META[s.status] || {};
                return (
                  <span key={s.status} className={cn('status-badge border text-xs', meta.bg, meta.color)}>
                    {meta.label} · {s.count}
                  </span>
                );
              })}
            </div>
          )}

          <div className="ml-auto flex items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Buscar..."
                className="h-9 pl-8 pr-3 rounded-lg border bg-background text-sm w-52 focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>

            {/* Filters */}
            <select
              value={filterStatus}
              onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
              className="h-9 px-3 rounded-lg border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Todos los estados</option>
              {STATUSES.filter(Boolean).map((s) => (
                <option key={s} value={s}>{STATUS_META[s]?.label}</option>
              ))}
            </select>

            <select
              value={filterChannel}
              onChange={(e) => { setFilterChannel(e.target.value); setPage(1); }}
              className="h-9 px-3 rounded-lg border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">Todos los canales</option>
              {CHANNELS.filter(Boolean).map((c) => (
                <option key={c} value={c}>{CHANNEL_META[c]?.label}</option>
              ))}
            </select>

            <button
              onClick={() => setShowCreate(true)}
              className="h-9 px-4 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition flex items-center gap-2"
            >
              <Plus className="h-4 w-4" /> Nuevo Lead
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-sm">
            <thead className="sticky top-0 bg-white border-b z-10">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Lead</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Contacto</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Canal</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">Campaña</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Estado</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden lg:table-cell">Asesor</th>
                <th className="w-10 px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-muted rounded animate-pulse w-24" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center text-muted-foreground text-sm">
                    No se encontraron leads
                  </td>
                </tr>
              ) : leads.map((lead) => {
                const ch = CHANNEL_META[lead.channel] || {};
                const st = STATUS_META[lead.status] || {};
                return (
                  <tr key={lead.id} className="hover:bg-muted/40 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary/20 to-blue-500/20 grid place-items-center text-[11px] font-semibold shrink-0">
                          {initials(lead.name)}
                        </div>
                        <div>
                          <div className="font-medium text-sm">{lead.name}</div>
                          <div className="text-[11px] text-muted-foreground">{lead.id.slice(-8)}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <div className="space-y-0.5">
                        {lead.phone && <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Phone className="h-3 w-3" />{lead.phone}</div>}
                        {lead.email && <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Mail className="h-3 w-3" />{lead.email}</div>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className={cn('inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-xs font-medium', ch.color, ch.textColor)}>
                        <ChannelIcon channel={lead.channel} className="h-3 w-3" />
                        {ch.label}
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-xs text-muted-foreground">
                      {lead.campaign || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn('status-badge border', st.bg, st.color)}>{st.label}</span>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-xs text-muted-foreground">
                      {lead.assignedToName || lead.assignedTo || '—'}
                    </td>
                    <td className="px-4 py-3 relative">
                      <button
                        onClick={() => setMenuOpen(menuOpen === lead.id ? null : lead.id)}
                        className="h-7 w-7 rounded-md hover:bg-muted grid place-items-center text-muted-foreground hover:text-foreground transition"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                      {menuOpen === lead.id && (
                        <div className="absolute right-4 top-10 z-20 bg-white border rounded-xl shadow-lg py-1 w-40">
                          <button
                            onClick={() => { setEditLead(lead); setMenuOpen(null); }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted transition text-left"
                          >
                            <Edit3 className="h-3.5 w-3.5" /> Editar
                          </button>
                          <a
                            href={`/chats?leadId=${lead.id}`}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted transition"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>
                            Ver chat
                          </a>
                          <button
                            onClick={() => { deleteLead(lead.id); setMenuOpen(null); }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-destructive/10 text-destructive transition text-left"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Eliminar
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="border-t bg-white px-6 py-3 flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Página {page} de {pages} · {total} leads</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="h-8 w-8 rounded-lg border grid place-items-center hover:bg-muted disabled:opacity-40 transition"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(pages, p + 1))}
                disabled={page === pages}
                className="h-8 w-8 rounded-lg border grid place-items-center hover:bg-muted disabled:opacity-40 transition"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {showCreate && <CreateLeadModal onClose={() => setShowCreate(false)} onCreated={fetchLeads} />}
      {editLead && <EditLeadModal lead={editLead} onClose={() => setEditLead(null)} onUpdated={fetchLeads} />}

      {/* Close menu on outside click */}
      {menuOpen && <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(null)} />}
    </AppLayout>
  );
}
