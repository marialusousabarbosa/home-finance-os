import { useEffect, useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { toast } from "sonner";
import api from "@/lib/api";
import { Plus } from "lucide-react";

const PAYMENT_METHODS = [
  { value: "pix", label: "Pix" },
  { value: "credito", label: "Crédito" },
  { value: "debito", label: "Débito" },
  { value: "dinheiro", label: "Dinheiro" },
];

export default function TransactionDialog({ open, onOpenChange, onSaved, editTx, categories, institutions, reloadCategories }) {
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);
  const [newCat, setNewCat] = useState("");
  const [showNewCat, setShowNewCat] = useState(false);

  function emptyForm() {
    return {
      type: "saida",
      name: "",
      category_id: "",
      amount_to_pay: "",
      due_date: new Date().toISOString().slice(0, 10),
      is_recurring: false,
      payment_method: "",
      paid_date: "",
      amount_paid: "",
      status: "nao_pago",
      payer_name: "",
      notes: "",
      institution_id: "",
    };
  }

  useEffect(() => {
    if (editTx) {
      setForm({
        ...emptyForm(),
        ...editTx,
        amount_to_pay: editTx.amount_to_pay ?? "",
        amount_paid: editTx.amount_paid ?? "",
        institution_id: editTx.institution_id || "",
        payment_method: editTx.payment_method || "",
        paid_date: editTx.paid_date || "",
        payer_name: editTx.payer_name || "",
        notes: editTx.notes || "",
      });
    } else {
      setForm(emptyForm());
    }
    setShowNewCat(false);
    setNewCat("");
  }, [editTx, open]);

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleCreateCategory = async () => {
    if (!newCat.trim()) return;
    try {
      const { data } = await api.post("/categories", { name: newCat.trim() });
      toast.success("Categoria criada");
      await reloadCategories?.();
      update("category_id", data.category_id);
      setNewCat("");
      setShowNewCat(false);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Erro ao criar categoria");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.category_id || !form.amount_to_pay || !form.due_date) {
      toast.error("Preencha nome, categoria, valor e data");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        type: form.type,
        name: form.name,
        category_id: form.category_id,
        amount_to_pay: parseFloat(form.amount_to_pay),
        due_date: form.due_date,
        is_recurring: !!form.is_recurring,
        payment_method: form.payment_method || null,
        paid_date: form.paid_date || null,
        amount_paid: form.amount_paid ? parseFloat(form.amount_paid) : null,
        status: form.status,
        payer_name: form.payer_name || null,
        notes: form.notes || null,
        institution_id: form.institution_id || null,
      };
      if (editTx) {
        await api.put(`/transactions/${editTx.transaction_id}`, payload);
        toast.success("Transação atualizada");
      } else {
        await api.post("/transactions", payload);
        toast.success("Transação criada");
      }
      onSaved?.();
      onOpenChange(false);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl max-w-md max-h-[90vh] overflow-y-auto" data-testid="transaction-dialog">
        <DialogHeader>
          <DialogTitle className="font-heading text-2xl">
            {editTx ? "Editar transação" : "Nova transação"}
          </DialogTitle>
          <DialogDescription className="text-stone-500">
            Apenas nome, categoria, valor, data e recorrência são obrigatórios.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => update("type", "saida")}
              className={`py-2.5 rounded-full text-sm font-medium border transition-all ${
                form.type === "saida"
                  ? "bg-[#D95A46]/10 border-[#D95A46]/30 text-[#D95A46]"
                  : "bg-white border-stone-200 text-stone-500"
              }`}
              data-testid="type-saida-button"
            >
              Saída
            </button>
            <button
              type="button"
              onClick={() => update("type", "entrada")}
              className={`py-2.5 rounded-full text-sm font-medium border transition-all ${
                form.type === "entrada"
                  ? "bg-[#2D6A4F]/10 border-[#2D6A4F]/30 text-[#2D6A4F]"
                  : "bg-white border-stone-200 text-stone-500"
              }`}
              data-testid="type-entrada-button"
            >
              Entrada
            </button>
          </div>

          <div>
            <Label>Nome *</Label>
            <Input
              required
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="Ex.: Aluguel"
              className="rounded-xl"
              data-testid="tx-name-input"
            />
          </div>

          <div>
            <Label>Categoria *</Label>
            {!showNewCat ? (
              <div className="flex gap-2">
                <Select value={form.category_id} onValueChange={(v) => update("category_id", v)}>
                  <SelectTrigger className="rounded-xl" data-testid="tx-category-select">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.category_id} value={c.category_id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowNewCat(true)}
                  className="rounded-xl px-3"
                  data-testid="new-category-toggle"
                >
                  <Plus size={16} />
                </Button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  placeholder="Nome da nova categoria"
                  className="rounded-xl"
                  data-testid="inline-new-category-input"
                />
                <Button type="button" onClick={handleCreateCategory} className="rounded-xl bg-[#1C1917]" data-testid="inline-new-category-save">
                  Criar
                </Button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Valor a pagar *</Label>
              <Input
                required
                type="number"
                step="0.01"
                min="0"
                value={form.amount_to_pay}
                onChange={(e) => update("amount_to_pay", e.target.value)}
                placeholder="0,00"
                className="rounded-xl"
                data-testid="tx-amount-input"
              />
            </div>
            <div>
              <Label>Vencimento *</Label>
              <Input
                required
                type="date"
                value={form.due_date}
                onChange={(e) => update("due_date", e.target.value)}
                className="rounded-xl"
                data-testid="tx-duedate-input"
              />
            </div>
          </div>

          <div className="flex items-center justify-between bg-stone-50 rounded-xl px-4 py-3">
            <div>
              <div className="text-sm font-medium">Recorrente</div>
              <div className="text-xs text-stone-500">Aparece todo mês automaticamente</div>
            </div>
            <Switch
              checked={form.is_recurring}
              onCheckedChange={(v) => update("is_recurring", v)}
              data-testid="tx-recurring-switch"
            />
          </div>

          <details className="rounded-xl bg-stone-50 px-4 py-2">
            <summary className="cursor-pointer text-sm font-medium py-1">Mais detalhes (opcional)</summary>
            <div className="space-y-3 pt-3">
              <div>
                <Label>Forma de pagamento</Label>
                <Select value={form.payment_method} onValueChange={(v) => update("payment_method", v)}>
                  <SelectTrigger className="rounded-xl bg-white" data-testid="tx-paymethod-select">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={(v) => update("status", v)}>
                    <SelectTrigger className="rounded-xl bg-white" data-testid="tx-status-select">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nao_pago">Não pago</SelectItem>
                      <SelectItem value="pago">Pago</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Valor pago</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={form.amount_paid}
                    onChange={(e) => update("amount_paid", e.target.value)}
                    className="rounded-xl bg-white"
                    data-testid="tx-amountpaid-input"
                  />
                </div>
              </div>

              <div>
                <Label>Data do pagamento</Label>
                <Input
                  type="date"
                  value={form.paid_date}
                  onChange={(e) => update("paid_date", e.target.value)}
                  className="rounded-xl bg-white"
                  data-testid="tx-paiddate-input"
                />
              </div>

              <div>
                <Label>Quem pagou</Label>
                <Input
                  value={form.payer_name}
                  onChange={(e) => update("payer_name", e.target.value)}
                  placeholder="Nome"
                  className="rounded-xl bg-white"
                  data-testid="tx-payer-input"
                />
              </div>

              <div>
                <Label>Instituição</Label>
                <Select value={form.institution_id || "_none"} onValueChange={(v) => update("institution_id", v === "_none" ? "" : v)}>
                  <SelectTrigger className="rounded-xl bg-white" data-testid="tx-institution-select">
                    <SelectValue placeholder="Nenhuma" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_none">Nenhuma (pessoal)</SelectItem>
                    {institutions.map((i) => (
                      <SelectItem key={i.institution_id} value={i.institution_id}>{i.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Observações</Label>
                <Textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => update("notes", e.target.value)}
                  className="rounded-xl bg-white"
                  data-testid="tx-notes-input"
                />
              </div>
            </div>
          </details>

          <DialogFooter className="pt-3 gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} className="rounded-full" data-testid="tx-cancel-button">
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="rounded-full bg-[#1C1917] hover:bg-[#292524]" data-testid="tx-save-button">
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
