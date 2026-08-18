import { useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Dumbbell, Pencil } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/app-client";

export function displayName(user: User | null): string {
  const meta = (user?.user_metadata ?? {}) as Record<string, unknown>;
  const name = typeof meta['name'] === "string" ? (meta['name'] as string).trim() : "";
  const fullName = typeof meta['full_name'] === "string" ? (meta['full_name'] as string).trim() : "";
  return name || fullName || user?.email || "";
}

export function UserNameBadge({ user }: { user: User }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);

  const current = displayName(user);

  function openDialog() {
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const existing =
      (typeof meta['name'] === "string" && (meta['name'] as string)) ||
      (typeof meta['full_name'] === "string" && (meta['full_name'] as string)) ||
      "";
    setValue(existing);
    setOpen(true);
  }

  async function save() {
    setSaving(true);
    try {
      const clean = value.trim();
      const { error } = await supabase.auth.updateUser({
        data: { name: clean || null, full_name: clean || null },
      });
      if (error) throw error;
      toast.success(clean ? "Nom actualitzat" : "Nom esborrat, es mostrarà el correu");
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No s'ha pogut desar el nom");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className="group flex items-center gap-2 text-sm uppercase tracking-[0.25em] text-primary transition-opacity hover:opacity-80"
        aria-label="Canviar el nom"
      >
        <Dumbbell className="h-4 w-4" />
        <span>{current}</span>
        <Pencil className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>El teu nom</DialogTitle>
            <DialogDescription>
              Aquest nom es mostra a la capçalera. Si el deixes buit, es mostrarà el teu correu.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="user-name">Nom</Label>
            <Input
              id="user-name"
              value={value}
              placeholder={user.email ?? ""}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void save();
              }}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancel·lar
            </Button>
            <Button onClick={() => void save()} disabled={saving}>
              {saving ? "Desant…" : "Desar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
