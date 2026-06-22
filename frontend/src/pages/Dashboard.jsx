import { useEffect, useState, useCallback } from "react";
import api, { formatBRL } from "@/lib/api";
import MonthPicker from "@/components/MonthPicker";
import TransactionDialog from "@/components/TransactionDialog";
import { Button } from "@/components/ui/button";
import { Plus, ArrowDownRight, ArrowUpRight, CircleDollarSign, CreditCard, Wallet, Building2, AlertCircle, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";

const today = new Date();

export default function Dashboard() {
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [summary, setSummary] = useState(null);
  const [txs, setTxs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);

  const loadAll = useCallback(async () => {
    const [s, t, c, i] = await Promise.all([
      api.get(`/dashboard/summary?year=${year}&month=${month}`),
      api.get(`/transactions?year=${year}&month=${month}`),
      api.get("/categories"),
      api.get("/institutions"),
    ]);
    setSummary(s.data);
    setTxs(t.data);
    setCategories(c.data);
    setInstitutions(i.data);
  }, [year, month]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const reloadCategories = async () => {
    const { data } = await api.get("/categories");
    setCategories(data);
  };

  const catName = (id) => categories.find((c) => c.category_id === id)?.name || "—";

  const diag = summary?.diagnostico ?? 0;
  const isPositive = diag >= 0;

  return (
    <div className="space-y-6" data-testid="dashboard-page">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-heading text-3xl md:text-4xl font-semibold tracking-tight">Início</h1>
        <Button onClick={() => setOpenDialog(true)} className="rounded-full bg-[#1C1917] hover:bg-[#292524] gap-1" data-testid="new-transaction-button">
          <Plus size={16} /> Nova
        </Button>
      </div>

      <MonthPicker year={year} month={month} onChange={(y, m) => { setYear(y); setMonth(m); }} />

      {summary && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className={`rounded-3xl p-5 border ${isPositive ? "bg-[#2D6A4F]/5 border-[#2D6A4F]/20" : "bg-[#D95A46]/5 border-[#D95A46]/20"}`}
          data-testid="diagnostico-card"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.15em] text-stone-500 mb-1">Diagnóstico do mês</div>
              <div className={`font-heading text-3xl font-semibold ${isPositive ? "text-[#2D6A4F]" : "text-[#D95A46]"}`} data-testid="diagnostico-value">
                {formatBRL(diag)}
              </div>
              <div className="text-sm text-stone-600 mt-1">
                {isPositive
                  ? "Você termina o mês com saldo positivo."
                  : `Você deve cobrir ${formatBRL(Math.abs(diag))} este mês.`}
              </div>
            </div>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isPositive ? "bg-[#2D6A4F]/10 text-[#2D6A4F]" : "bg-[#D95A46]/10 text-[#D95A46]"}`}>
              {isPositive ? <CheckCircle2 size={22} /> : <AlertCircle size={22} />}
            </div>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Kpi icon={ArrowDownRight} color="#D95A46" label="Despesas" value={summary?.total_despesas} testid="kpi-despesas" />
        <Kpi icon={ArrowUpRight} color="#2D6A4F" label="Entradas" value={summary?.total_entradas} testid="kpi-entradas" />
        <Kpi icon={CheckCircle2} color="#2D6A4F" label="Pago" value={summary?.total_pago} testid="kpi-pago" />
        <Kpi icon={AlertCircle} color="#F59E0B" label="Pendente" value={summary?.total_pendente} testid="kpi-pendente" />
        <Kpi icon={Wallet} color="#78716C" label="Em dinheiro" value={summary?.total_despesas_dinheiro} testid="kpi-dinheiro" />
        <Kpi icon={CreditCard} color="#78716C" label="No crédito" value={summary?.total_despesas_credito} testid="kpi-credito" />
      </div>

      {institutions.length > 0 && (
        <section>
          <h2 className="font-heading text-lg font-medium mb-2">Suas instituições</h2>
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-5 px-5">
            {institutions.map((inst) => (
              <Link
                key={inst.institution_id}
                to={`/institutions/${inst.institution_id}`}
                className="min-w-[160px] bg-white rounded-2xl p-4 border border-stone-100 shadow-sm hover:-translate-y-0.5 transition-transform"
                data-testid={`institution-card-${inst.institution_id}`}
              >
                <div className="w-9 h-9 rounded-xl bg-[#38BDF8]/10 text-[#0EA5E9] flex items-center justify-center mb-2">
                  <Building2 size={18} />
                </div>
                <div className="font-medium text-sm truncate">{inst.name}</div>
                <div className="text-xs text-stone-500">{inst.participants.length} pessoa(s)</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-heading text-lg font-medium">Transações do mês</h2>
          <Link to="/transactions" className="text-xs text-stone-500 hover:text-stone-900" data-testid="see-all-link">Ver todas</Link>
        </div>
        {txs.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-stone-100 text-stone-500" data-testid="empty-transactions">
            <CircleDollarSign className="mx-auto mb-2 text-stone-300" size={28} />
            Nenhuma transação neste mês.
          </div>
        ) : (
          <div className="space-y-2.5">
            {txs.slice(0, 8).map((t, i) => (
              <motion.div
                key={t.transaction_id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex items-center justify-between p-4 bg-white rounded-2xl border border-stone-100 shadow-sm"
                data-testid={`tx-row-${t.transaction_id}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${t.type === "entrada" ? "bg-[#2D6A4F]/10 text-[#2D6A4F]" : "bg-stone-100 text-stone-600"}`}>
                    {t.type === "entrada" ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium truncate text-sm">{t.name}</div>
                    <div className="text-xs text-stone-500 truncate">
                      {catName(t.category_id)} · {t.due_date}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`font-heading font-semibold ${t.type === "entrada" ? "text-[#2D6A4F]" : "text-stone-900"}`}>
                    {t.type === "entrada" ? "+" : ""}{formatBRL(t.amount_to_pay)}
                  </div>
                  <div className={`text-[10px] uppercase tracking-wider ${t.status === "pago" ? "text-[#2D6A4F]" : "text-[#F59E0B]"}`}>
                    {t.status === "pago" ? "Pago" : "Pendente"}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>

      <TransactionDialog
        open={openDialog}
        onOpenChange={setOpenDialog}
        onSaved={loadAll}
        editTx={null}
        categories={categories}
        institutions={institutions}
        reloadCategories={reloadCategories}
      />
    </div>
  );
}

function Kpi({ icon: Icon, color, label, value, testid }) {
  return (
    <div className="kpi-card" data-testid={testid}>
      <div className="flex items-center gap-2 mb-2">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: `${color}1A`, color }}>
          <Icon size={16} />
        </div>
        <span className="text-xs text-stone-500">{label}</span>
      </div>
      <div className="font-heading text-xl font-semibold">{formatBRL(value)}</div>
    </div>
  );
}
