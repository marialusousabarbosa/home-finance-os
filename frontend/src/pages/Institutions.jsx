import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Building2, X } from "lucide-react";
import { toast } from "sonner";

export default function Institutions() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [name, setName] = useState("");
  const [participants, setParticipants] = useState([]);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const load = async () => {
    const { data } = await api.get("/institutions");
    setItems(data);
  };
  useEffect(() => { load(); }, []);

  const openNew = () => { setEdit(null); setName(""); setParticipants([]); setOpen(true); };
  const openEdit = (i) => { setEdit(i); setName(i.name); setParticipants(i.participants.map(p => ({ ...p }))); setOpen(true); };

  const addParticipant = () => setParticipants((p) => [...p, { name: "", email: "", percentage: 0 }]);
  const updateP = (idx, field, value) => setParticipants((arr) => arr.map((p, i) => i === idx ? { ...p, [field]: value } : p));
  const removeP = (idx) => setParticipants((arr) => arr.filter((_, i) => i !== idx));

  const totalPct = participants.reduce((s, p) => s + (parseFloat(p.percentage) || 0), 0);

  const save = async (e) => {
    e.preventDefault();
    if (participants.length > 0 && Math.abs(totalPct - 100) > 0.01) {
      toast.error("A soma das porcentagens deve ser 100%");
      return;
    }
    const payload = {
      name,
      participants: participants.map((p) => ({
        name: p.name, email: p.email || null,
        percentage: parseFloat(p.percentage) || 0
      })),
    };
    try {
      if (edit) {
        await api.put(`/institutions/${edit.institution_id}`, payload);
        toast.success("Instituição atualizada");
      } else {
        await api.post("/institutions", payload);
        toast.success("Instituição criada");
      }
      setOpen(false); load();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Erro");
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/institutions/${confirmDelete.institution_id}`);
      toast.success("Instituição excluída");
      setConfirmDelete(null); load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Erro");
    }
  };

  return (
    <div className="space-y-5" data-testid="institutions-page">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-3xl md:text-4xl font-semibold">Instituições</h1>
        <Button onClick={openNew} className="rounded-full bg-[#1C1917]" data-testid="new-institution-button">
          <Plus size={16} className="mr-1" /> Nova
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-stone-100 text-stone-500" data-testid="empty-institutions">
          <Building2 className="mx-auto mb-2 text-stone-300" size={28} />
          Nenhuma instituição. Crie "Casa", "Carro" ou outra para dividir despesas em grupo.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {items.map((i) => (
            <div key={i.institution_id} className="bg-white rounded-2xl p-4 border border-stone-100 shadow-sm" data-testid={`institution-${i.institution_id}`}>
              <div className="flex items-start justify-between mb-3">
                <Link to={`/institutions/${i.institution_id}`} className="flex items-center gap-3 hover:opacity-80">
                  <div className="w-10 h-10 rounded-xl bg-[#38BDF8]/10 text-[#0EA5E9] flex items-center justify-center">
                    <Building2 size={18} />
                  </div>
                  <div>
                    <div className="font-medium">{i.name}</div>
                    <div className="text-xs text-stone-500">{i.participants.length} pessoa(s)</div>
                  </div>
                </Link>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(i)} className="p-2 rounded-full hover:bg-stone-100" data-testid={`edit-inst-${i.institution_id}`}>
                    <Pencil size={14} className="text-stone-500" />
                  </button>
                  <button onClick={() => setConfirmDelete(i)} className="p-2 rounded-full hover:bg-[#D95A46]/10" data-testid={`delete-inst-${i.institution_id}`}>
                    <Trash2 size={14} className="text-[#D95A46]" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {i.participants.map((p, idx) => (
                  <span key={idx} className="text-xs bg-stone-100 rounded-full px-2.5 py-1">
                    {p.name} · {p.percentage}%
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-3xl max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading">{edit ? "Editar instituição" : "Nova instituição"}</DialogTitle>
            <DialogDescription>Defina o nome e os participantes com sua porcentagem.</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div>
              <Label>Nome</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Casa" className="rounded-xl" data-testid="institution-name-input" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <Label>Participantes</Label>
                <button type="button" onClick={addParticipant} className="text-xs font-medium text-stone-700 flex items-center gap-1 hover:underline" data-testid="add-participant-button">
                  <Plus size={12} /> adicionar
                </button>
              </div>
              <div className="space-y-2">
                {participants.map((p, idx) => (
                  <div key={idx} className="flex gap-2 items-center" data-testid={`participant-row-${idx}`}>
                    <Input
                      required
                      placeholder="Nome"
                      value={p.name}
                      onChange={(e) => updateP(idx, "name", e.target.value)}
                      className="rounded-xl flex-1"
                      data-testid={`participant-name-${idx}`}
                    />
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="%"
                      value={p.percentage}
                      onChange={(e) => updateP(idx, "percentage", e.target.value)}
                      className="rounded-xl w-20"
                      data-testid={`participant-pct-${idx}`}
                    />
                    <button type="button" onClick={() => removeP(idx)} className="p-2 rounded-full hover:bg-stone-100">
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
              {participants.length > 0 && (
                <div className={`text-xs mt-2 ${Math.abs(totalPct - 100) < 0.01 ? "text-[#2D6A4F]" : "text-[#D95A46]"}`} data-testid="total-percentage">
                  Total: {totalPct.toFixed(2)}% {Math.abs(totalPct - 100) > 0.01 && "(precisa somar 100%)"}
                </div>
              )}
            </div>

            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-full">Cancelar</Button>
              <Button type="submit" className="rounded-full bg-[#1C1917]" data-testid="institution-save-button">Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir instituição?</AlertDialogTitle>
            <AlertDialogDescription>
              As transações vinculadas serão desassociadas (mas não excluídas).
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="rounded-full bg-[#D95A46]" data-testid="confirm-delete-inst">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
