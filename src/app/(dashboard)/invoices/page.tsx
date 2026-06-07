"use client";

import { useState } from "react";
import { FileText, Receipt, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Pagination } from "@/components/ui/pagination";
import { formatCurrency } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/api";
import {
  useInvoices,
  useGenerateInvoice,
  useRequestNf,
  useUpdateInvoiceStatus,
  useDeleteInvoice,
} from "@/features/invoices/use-invoices";
import { useClients } from "@/features/clients/use-clients";
import type { InvoiceStatus, NfStatus } from "@/types/api";

const STATUS_LABEL: Record<InvoiceStatus, string> = {
  DRAFT: "Rascunho",
  SENT: "Enviada",
  PAID: "Paga",
  CANCELLED: "Cancelada",
};

const NF_LABEL: Record<NfStatus, string> = {
  NONE: "Sem NF",
  REQUESTED: "NF solicitada",
  ISSUED: "NF emitida",
};

function startOfMonth() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), 1).toISOString().slice(0, 10);
}

export default function InvoicesPage() {
  const [page, setPage] = useState(0);
  const { data, isLoading } = useInvoices(page);
  const { data: clients } = useClients();
  const generate = useGenerateInvoice();
  const requestNf = useRequestNf();
  const updateStatus = useUpdateInvoiceStatus();
  const deleteInvoice = useDeleteInvoice();

  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState("");
  const [from, setFrom] = useState(startOfMonth);
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));

  const clientName = (id: string) => clients?.content.find((c) => c.id === id)?.name ?? "—";

  function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!clientId) {
      toast.error("Selecione um cliente");
      return;
    }
    generate.mutate(
      { clientId, from, to },
      {
        onSuccess: () => {
          toast.success("Fatura gerada a partir das horas faturaveis");
          setOpen(false);
        },
        onError: (err) => toast.error(getApiErrorMessage(err)),
      },
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Faturas</h2>
          <p className="text-sm text-muted-foreground">
            Gere faturas a partir das horas faturaveis e solicite a nota fiscal.
          </p>
        </div>
        <Button onClick={() => setOpen((v) => !v)}>
          <FileText className="h-4 w-4" /> Gerar fatura
        </Button>
      </div>

      {open && (
        <Card>
          <CardHeader>
            <CardTitle>Gerar fatura por horas</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGenerate} className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="client">Cliente</Label>
                <select
                  id="client"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Selecione...</option>
                  {clients?.content.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="from">De</Label>
                <Input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="to">Ate</Label>
                <Input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
              <div className="sm:col-span-4">
                <Button type="submit" disabled={generate.isPending}>
                  {generate.isPending ? "Gerando..." : "Gerar rascunho"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Numero</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Emissao</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>NF</TableHead>
                  <TableHead className="text-right">Acoes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data?.content.length ? (
                  data.content.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium">{inv.number}</TableCell>
                      <TableCell className="text-muted-foreground">{clientName(inv.clientId)}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {new Date(inv.issueDate).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell>{formatCurrency(inv.total, inv.currency)}</TableCell>
                      <TableCell>
                        <Badge variant={inv.status === "PAID" ? "success" : inv.status === "CANCELLED" ? "secondary" : "default"}>
                          {STATUS_LABEL[inv.status]}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={inv.nfStatus === "ISSUED" ? "success" : inv.nfStatus === "REQUESTED" ? "warning" : "secondary"}>
                          {NF_LABEL[inv.nfStatus]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {inv.nfStatus === "NONE" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                requestNf.mutate(inv.id, {
                                  onSuccess: () => toast.success("Nota fiscal solicitada"),
                                  onError: (err) => toast.error(getApiErrorMessage(err)),
                                })
                              }
                            >
                              <Receipt className="h-4 w-4" /> Solicitar NF
                            </Button>
                          )}
                          {inv.status === "DRAFT" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                updateStatus.mutate(
                                  { id: inv.id, status: "SENT" },
                                  {
                                    onSuccess: () => toast.success("Fatura marcada como enviada"),
                                    onError: (err) => toast.error(getApiErrorMessage(err)),
                                  },
                                )
                              }
                            >
                              Enviar
                            </Button>
                          )}
                          {inv.status === "SENT" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                updateStatus.mutate(
                                  { id: inv.id, status: "PAID" },
                                  {
                                    onSuccess: () => toast.success("Fatura marcada como paga"),
                                    onError: (err) => toast.error(getApiErrorMessage(err)),
                                  },
                                )
                              }
                            >
                              Marcar paga
                            </Button>
                          )}
                          {inv.status !== "PAID" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                deleteInvoice.mutate(inv.id, {
                                  onSuccess: () => toast.success("Fatura removida"),
                                  onError: (err) => toast.error(getApiErrorMessage(err)),
                                })
                              }
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                      Nenhuma fatura ainda.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
          {data && (
            <div className="px-3">
              <Pagination
                page={data.page}
                totalPages={data.totalPages}
                totalElements={data.totalElements}
                size={data.size}
                onPageChange={setPage}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
