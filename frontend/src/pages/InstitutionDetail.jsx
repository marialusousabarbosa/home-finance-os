import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import api, { formatBRL } from "@/lib/api";
import MonthPicker from "@/components/MonthPicker";
import { ArrowLeft, Building2, ArrowDownRight, ArrowUpRight } from "lucide-react";

const today = new Date();

export default function InstitutionDetail() {
  const { id } = useParams();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [inst, setInst] = useState(null);
  const [summary, setSummary] = useState(null);
  const [txs, setTxs] = useState([]);
  const [categories, setCategories] = useState([]);

  const load = useCallback(async () => {
    const [i, s, t, c] = await Promise.all([
      api.get(`/institutions/${id}`),
      api.get(`/dashboard/summary?year=${year}&month=${month}&institution_id=${id}`),
      api.get(`/transactions?year=${year}&month=${month}&institution_id=${id}`),
      api.get("/categories"),
    ]);
    setInst(i.data); setSummary(s.data); setTxs(t.data); setCategories(c.data);
  }, [id, year, month]);

  useEffect(() => { load(); }, [load]);

  const catName = (cid) => categories.find((c) => c.category_id === cid)?.name || "—";

  return (
    <div className="space-y-5" data-testid="institution-detail-page">
      <Link to="/institutions" className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-stone-900" data-testid="back-to-institutions">
        <ArrowLeft size={14} /> Voltar para instituições
      </Link>

      {inst && (
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#38BDF8]/10 text-[#0EA5E9] flex items-center justify-center">
            <Building2 size={22} />
          </div>
          <div>
            <h1 className="font-heading text-3xl font-semibold">{inst.name}</h1>
            <div className="text-sm text-stone-500">{inst.participants.length} participante(s)</div>
          </div>
        </div>
      )}

      <MonthPicker year={year} month={month} onChange={(y, m) => { setYear(y); setMonth(m); }} />

      <div className="grid grid-cols-2 gap-3">
        <div className="kpi-card">
          <div className="text-xs text-stone-500 mb-1">Despesas do mês</div>
          <div className="font-heading text-xl font-semibold" data-testid="inst-total-despesas">{formatBRL(summary?.total_despesas)}</div>
        </div>
        <div className="kpi-card">
          <div className="text-xs text-stone-500 mb-1">Entradas</div>
          <div className="font-heading text-xl font-semibold text-[#2D6A4F]" data-testid="inst-total-entradas">{formatBRL(summary?.total_entradas)}</div>
        </div>
      </div>

      {summary?.institution_breakdown && (
        <section>
          <h2 className="font-heading text-lg font-medium mb-2">Quanto cada um transfere este mês</h2>
          <div className="space-y-2.5">
            {summary.institution_breakdown.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-stone-100 shadow-sm" data-testid={`breakdown-${idx}`}>
                <div>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-xs text-stone-500">{p.percentage}%</div>
                </div>
                <div className="font-heading font-semibold">{formatBRL(p.amount)}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="font-heading text-lg font-medium mb-2">Transações</h2>
        {txs.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-stone-100 text-stone-500">
            Sem transações vinculadas a esta instituição este mês.
          </div>
        ) : (
          <div className="space-y-2.5">
            {txs.map((t) => (
              <div key={t.transaction_id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-stone-100 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${t.type === "entrada" ? "bg-[#2D6A4F]/10 text-[#2D6A4F]" : "bg-stone-100 text-stone-600"}`}>
                    {t.type === "entrada" ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                  </div>
                  <div>
                    <div className="font-medium text-sm">{t.name}</div>
                    <div className="text-xs text-stone-500">{catName(t.category_id)} · {t.due_date}</div>
                  </div>
                </div>
                <div className="font-heading font-semibold text-sm">
                  {t.type === "entrada" ? "+" : ""}{formatBRL(t.amount_to_pay)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
