import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatDateTime } from "@/lib/format"
import type { User } from "@/types"

interface UserDetailDialogProps {
  user: User | null
  onOpenChange: (open: boolean) => void
  onEdit: (user: User) => void
}

function situation(user: User) {
  if (user.deletedAt) return { label: "Excluído", variant: "destructive" as const }
  if (user.deactivatedAt) return { label: "Inativo", variant: "outline" as const }
  return { label: "Ativo", variant: "secondary" as const }
}

export function UserDetailDialog({ user, onOpenChange, onEdit }: UserDetailDialogProps) {
  const state = user ? situation(user) : null

  return (
    <Dialog open={Boolean(user)} onOpenChange={onOpenChange}>
      <DialogContent>
        {user && state ? (
          <>
            <DialogHeader>
              <DialogTitle>{user.user}</DialogTitle>
              <DialogDescription>{user.email}</DialogDescription>
            </DialogHeader>

            <dl className="grid gap-0 overflow-hidden rounded-lg border-2 border-border">
              <Row label="Cargo">
                <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                  {user.role === "admin" ? "Administrador" : "Usuário"}
                </Badge>
              </Row>
              <Row label="Situação">
                <Badge variant={state.variant}>{state.label}</Badge>
              </Row>
              <Row label="Criado em">{formatDateTime(user.createdAt)}</Row>
              <Row label="Última alteração">{formatDateTime(user.updatedAt)}</Row>
              <Row label="Senha trocada em">{formatDateTime(user.passwordChangedAt)}</Row>
              <Row label="Inativado em">{formatDateTime(user.deactivatedAt)}</Row>
              <Row label="Excluído em">{formatDateTime(user.deletedAt)}</Row>
              <Row label="Identificador">
                <code className="text-sm break-all">{user.id}</code>
              </Row>
            </dl>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Fechar
              </Button>
              <Button
                onClick={() => {
                  onOpenChange(false)
                  onEdit(user)
                }}
              >
                Editar usuário
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-3 last:border-b-0 even:bg-paper">
      <dt className="text-base text-muted-foreground">{label}</dt>
      <dd className="text-right font-semibold">{children}</dd>
    </div>
  )
}
