import { useEffect, useState, useCallback } from "react";
import api, { formatBRL } from "@/lib/api";
import MonthPicker from "@/components/MonthPicker";
import TransactionDialog from "@/components/TransactionDialog";
import { Button } from "@/components/ui/button";
import { Plus, Pencil, Trash2, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const today = new Date();

export default function Transactions() {
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [txs, setTxs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [openDialog, setOpenDialog] = useState(false);
  const [editTx, setEditTx] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const load = useCallback(async () => {
    const [t, c, i] = await Promise.all([
      api.get(`/transactions?year=${year}&month=${month}`),
      api.get("/categories"),
      api.get("/institutions"),
    ]);
    setTxs(t.data); setCategories(c.data); setInstitutions(i.data);
  }, [year, month]);

  useEffect(() => { load(); }, [load]);

  const reloadCategories = async () => {
    const { data } = await api.get("/categories");
    setCategories(data);
  };

  const catName = (id) => categories.find((c) => c.category_id === id)?.name || "—";

  const handleDelete = async () => {
    try {
      await api.delete(`/transactions/${confirmDelete.transaction_id}`);
      toast.success("Transação excluída");
      setConfirmDelete(null);
      load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Erro ao excluir");
    }
  };

  return (
    <div className="space-y-5" data-testid="transactions-page">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-3xl md:text-4xl font-semibold">Transações</h1>
        <Button onClick={() => { setEditTx(null); setOpenDialog(true); }} className="rounded-full bg-[#1C1917]" data-testid="new-transaction-button">
          <Plus size={16} className="mr-1" /> Nova
        </Button>
      </div>

      <MonthPicker year={year} month={month} onChange={(y, m) => { setYear(y); setMonth(m); }} />

      {txs.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-stone-100 text-stone-500" data-testid="empty-transactions">
          Nenhuma transação neste mês.
        </div>
      ) : (
        <div className="space-y-2.5">
          {txs.map((t) => (
            <div key={t.transaction_id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-stone-100 shadow-sm" data-testid={`tx-item-${t.transaction_id}`}>
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${t.type === "entrada" ? "bg-[#2D6A4F]/10 text-[#2D6A4F]" : "bg-stone-100 text-stone-600"}`}>
                  {t.type === "entrada" ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-medium truncate text-sm">{t.name}</div>
                  <div className="text-xs text-stone-500 truncate">
                    {catName(t.category_id)} · {t.due_date}{t.is_recurring ? " · Recorrente" : ""}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className={`font-heading font-semibold text-sm ${t.type === "entrada" ? "text-[#2D6A4F]" : ""}`}>
                    {t.type === "entrada" ? "+" : ""}{formatBRL(t.amount_to_pay)}
                  </div>
                  <div className={`text-[10px] uppercase tracking-wider ${t.status === "pago" ? "text-[#2D6A4F]" : "text-[#F59E0B]"}`}>
                    {t.status === "pago" ? "Pago" : "Pendente"}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => { setEditTx(t); setOpenDialog(true); }} className="p-2 rounded-full hover:bg-stone-100" data-testid={`edit-tx-${t.transaction_id}`}>
                    <Pencil size={14} className="text-stone-500" />
                  </button>
                  <button onClick={() => setConfirmDelete(t)} className="p-2 rounded-full hover:bg-[#D95A46]/10" data-testid={`delete-tx-${t.transaction_id}`}>
                    <Trash2 size={14} className="text-[#D95A46]" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <TransactionDialog
        open={openDialog}
        onOpenChange={setOpenDialog}
        onSaved={load}
        editTx={editTx}
        categories={categories}
        institutions={institutions}
        reloadCategories={reloadCategories}
      />

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir transação?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full" data-testid="confirm-delete-cancel">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="rounded-full bg-[#D95A46] hover:bg-[#c14a36]" data-testid="confirm-delete-tx">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
