import { useEffect, useState } from "react";
import api, { formatBRL } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, CreditCard } from "lucide-react";
import { toast } from "sonner";

export default function Cards() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState({ name: "", limit: "", closing_day: "", due_day: "" });
  const [confirmDelete, setConfirmDelete] = useState(null);

  const load = async () => {
    const { data } = await api.get("/cards");
    setItems(data);
  };
  useEffect(() => { load(); }, []);

  const openNew = () => { setEdit(null); setForm({ name: "", limit: "", closing_day: "", due_day: "" }); setOpen(true); };
  const openEdit = (c) => { setEdit(c); setForm({ name: c.name, limit: c.limit, closing_day: c.closing_day, due_day: c.due_day }); setOpen(true); };

  const save = async (e) => {
    e.preventDefault();
    const payload = {
      name: form.name,
      limit: parseFloat(form.limit),
      closing_day: parseInt(form.closing_day),
      due_day: parseInt(form.due_day),
    };
    try {
      if (edit) {
        await api.put(`/cards/${edit.card_id}`, payload);
        toast.success("Cartão atualizado");
      } else {
        await api.post("/cards", payload);
        toast.success("Cartão criado");
      }
      setOpen(false); load();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Erro");
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/cards/${confirmDelete.card_id}`);
      toast.success("Cartão excluído");
      setConfirmDelete(null); load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Erro");
    }
  };

  return (
    <div className="space-y-5" data-testid="cards-page">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-3xl md:text-4xl font-semibold">Cartões</h1>
        <Button onClick={openNew} className="rounded-full bg-[#1C1917]" data-testid="new-card-button">
          <Plus size={16} className="mr-1" /> Novo
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-stone-100 text-stone-500" data-testid="empty-cards">
          <CreditCard className="mx-auto mb-2 text-stone-300" size={28} />
          Nenhum cartão cadastrado.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {items.map((c) => (
            <div key={c.card_id} className="bg-gradient-to-br from-stone-900 to-stone-700 text-white rounded-2xl p-5 shadow-sm relative overflow-hidden" data-testid={`card-${c.card_id}`}>
              <div className="flex items-start justify-between">
                <CreditCard size={22} />
                <div className="flex gap-1">
                  <button onClick={() => openEdit(c)} className="p-1.5 rounded-full hover:bg-white/10" data-testid={`edit-card-${c.card_id}`}>
                    <Pencil size={13} />
                  </button>
                  <button onClick={() => setConfirmDelete(c)} className="p-1.5 rounded-full hover:bg-white/10" data-testid={`delete-card-${c.card_id}`}>
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <div className="mt-8">
                <div className="text-xs uppercase tracking-[0.2em] text-white/60">Limite</div>
                <div className="font-heading text-2xl font-semibold">{formatBRL(c.limit)}</div>
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-white/70">
                <div>
                  <div className="uppercase tracking-wider text-white/50 text-[10px]">Fechamento</div>
                  <div>dia {c.closing_day}</div>
                </div>
                <div>
                  <div className="uppercase tracking-wider text-white/50 text-[10px]">Vencimento</div>
                  <div>dia {c.due_day}</div>
                </div>
                <div className="font-heading">{c.name}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-3xl max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">{edit ? "Editar cartão" : "Novo cartão"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div>
              <Label>Nome</Label>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Nubank" className="rounded-xl" data-testid="card-name-input" />
            </div>
            <div>
              <Label>Limite</Label>
              <Input required type="number" step="0.01" value={form.limit} onChange={(e) => setForm({ ...form, limit: e.target.value })} className="rounded-xl" data-testid="card-limit-input" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Dia do fechamento</Label>
                <Input required type="number" min="1" max="31" value={form.closing_day} onChange={(e) => setForm({ ...form, closing_day: e.target.value })} className="rounded-xl" data-testid="card-closing-input" />
              </div>
              <div>
                <Label>Dia do vencimento</Label>
                <Input required type="number" min="1" max="31" value={form.due_day} onChange={(e) => setForm({ ...form, due_day: e.target.value })} className="rounded-xl" data-testid="card-due-input" />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-full">Cancelar</Button>
              <Button type="submit" className="rounded-full bg-[#1C1917]" data-testid="card-save-button">Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir cartão?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="rounded-full bg-[#D95A46]" data-testid="confirm-delete-card">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
