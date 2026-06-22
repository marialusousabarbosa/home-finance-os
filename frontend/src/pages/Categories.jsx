import { useEffect, useState } from "react";
import api from "@/lib/api";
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
import { Plus, Pencil, Trash2, FolderTree } from "lucide-react";
import { toast } from "sonner";

export default function Categories() {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState("#78716C");
  const [confirmDelete, setConfirmDelete] = useState(null);

  const load = async () => {
    const { data } = await api.get("/categories");
    setItems(data);
  };

  useEffect(() => { load(); }, []);

  const openNew = () => { setEdit(null); setName(""); setColor("#78716C"); setOpen(true); };
  const openEdit = (c) => { setEdit(c); setName(c.name); setColor(c.color || "#78716C"); setOpen(true); };

  const save = async (e) => {
    e.preventDefault();
    try {
      if (edit) {
        await api.put(`/categories/${edit.category_id}`, { name, color });
        toast.success("Categoria atualizada");
      } else {
        await api.post("/categories", { name, color });
        toast.success("Categoria criada");
      }
      setOpen(false); load();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Erro");
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/categories/${confirmDelete.category_id}`);
      toast.success("Categoria excluída");
      setConfirmDelete(null); load();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Erro");
      setConfirmDelete(null);
    }
  };

  const COLORS = ["#78716C", "#D95A46", "#2D6A4F", "#0EA5E9", "#F59E0B", "#8B5CF6", "#EC4899"];

  return (
    <div className="space-y-5" data-testid="categories-page">
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-3xl md:text-4xl font-semibold">Categorias</h1>
        <Button onClick={openNew} className="rounded-full bg-[#1C1917]" data-testid="new-category-button">
          <Plus size={16} className="mr-1" /> Nova
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl p-10 text-center border border-stone-100 text-stone-500" data-testid="empty-categories">
          <FolderTree className="mx-auto mb-2 text-stone-300" size={28} />
          Nenhuma categoria. Crie a primeira para organizar suas transações.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {items.map((c) => (
            <div key={c.category_id} className="flex items-center justify-between p-4 bg-white rounded-2xl border border-stone-100 shadow-sm" data-testid={`category-${c.category_id}`}>
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} />
                <span className="font-medium">{c.name}</span>
              </div>
              <div className="flex gap-1">
                <button onClick={() => openEdit(c)} className="p-2 rounded-full hover:bg-stone-100" data-testid={`edit-cat-${c.category_id}`}>
                  <Pencil size={14} className="text-stone-500" />
                </button>
                <button onClick={() => setConfirmDelete(c)} className="p-2 rounded-full hover:bg-[#D95A46]/10" data-testid={`delete-cat-${c.category_id}`}>
                  <Trash2 size={14} className="text-[#D95A46]" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-3xl max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">{edit ? "Editar categoria" : "Nova categoria"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <div>
              <Label>Nome</Label>
              <Input required value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl" data-testid="category-name-input" />
            </div>
            <div>
              <Label>Cor</Label>
              <div className="flex gap-2 flex-wrap mt-1">
                {COLORS.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setColor(c)}
                    className={`w-8 h-8 rounded-full border-2 transition ${color === c ? "border-stone-900 scale-110" : "border-transparent"}`}
                    style={{ backgroundColor: c }}
                    data-testid={`color-${c}`}
                  />
                ))}
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-full">Cancelar</Button>
              <Button type="submit" className="rounded-full bg-[#1C1917]" data-testid="category-save-button">Salvar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir categoria?</AlertDialogTitle>
            <AlertDialogDescription>
              Categorias vinculadas a transações não podem ser excluídas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="rounded-full bg-[#D95A46]" data-testid="confirm-delete-cat">Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
