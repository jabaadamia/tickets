"use client";

import React, { FormEvent, useState } from "react";
import { Lock, Pencil, Plus, Trash2, Ticket, X } from "lucide-react";
import { toast } from "sonner";
import { TicketTypeRequest, TicketTypeResponse } from "@/types";
import {
  addTicketType,
  deleteEventTicketType,
  updateEventTicketType,
} from "@/lib/api/events";
import { getErrorMessage } from "@/lib/api/client";
import {
  apiDateTimeToInputDateTime,
  formatCurrency,
  formatShortDate,
  inputDateTimeToApiLocalDateTime,
} from "@/lib/formatters";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface TicketTierFormState {
  name: string;
  description: string;
  price: string;
  quantityTotal: string;
  maxPurchase: string;
  saleStartTime: string;
  saleEndTime: string;
}

function buildDefaultForm(eventDate: string): TicketTierFormState {
  const now = new Date();
  now.setMinutes(now.getMinutes() + 5);
  const pad = (n: number) => String(n).padStart(2, "0");
  const startLocal = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )}T${pad(now.getHours())}:${pad(now.getMinutes())}`;

  return {
    name: "",
    description: "",
    price: "",
    quantityTotal: "100",
    maxPurchase: "4",
    saleStartTime: startLocal,
    saleEndTime: apiDateTimeToInputDateTime(eventDate),
  };
}

function toFormState(tt: TicketTypeResponse): TicketTierFormState {
  return {
    name: tt.name,
    description: tt.description ?? "",
    price: String(tt.price),
    quantityTotal: String(tt.quantityTotal),
    maxPurchase: String(tt.maxPurchase),
    saleStartTime: apiDateTimeToInputDateTime(tt.saleStartTime),
    saleEndTime: apiDateTimeToInputDateTime(tt.saleEndTime),
  };
}

function validateAndBuildPayload(
  form: TicketTierFormState
): { payload?: TicketTypeRequest; error?: string } {
  const price = Number(form.price);
  const quantityTotal = Number(form.quantityTotal);
  const maxPurchase = Number(form.maxPurchase);

  if (!form.name.trim()) return { error: "Tier name is required." };
  if (!Number.isFinite(price) || price <= 0) {
    return { error: "Price must be greater than 0." };
  }
  if (!Number.isInteger(quantityTotal) || quantityTotal < 1) {
    return { error: "Total quantity must be at least 1." };
  }
  if (!Number.isInteger(maxPurchase) || maxPurchase < 1) {
    return { error: "Max per order must be at least 1." };
  }
  if (maxPurchase > quantityTotal) {
    return { error: "Max per order cannot exceed total quantity." };
  }
  if (!form.saleStartTime || !form.saleEndTime) {
    return { error: "Sale start and end times are required." };
  }
  if (form.saleStartTime >= form.saleEndTime) {
    return { error: "Sale start time must be before sale end time." };
  }

  return {
    payload: {
      name: form.name.trim(),
      description: form.description.trim(),
      price,
      quantityTotal,
      maxPurchase,
      saleStartTime: inputDateTimeToApiLocalDateTime(form.saleStartTime),
      saleEndTime: inputDateTimeToApiLocalDateTime(form.saleEndTime),
    },
  };
}

interface TicketTypesManagerProps {
  eventId: string;
  eventDate: string;
  ticketTypes: TicketTypeResponse[];
  onChanged: () => Promise<void>;
}

export function TicketTypesManager({
  eventId,
  eventDate,
  ticketTypes,
  onChanged,
}: TicketTypesManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState<TicketTierFormState>(() =>
    buildDefaultForm(eventDate)
  );
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<TicketTierFormState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TicketTypeResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const sortedTiers = [...ticketTypes].sort((a, b) => a.price - b.price);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const { payload, error } = validateAndBuildPayload(addForm);
    if (error || !payload) {
      setFormError(error ?? "Invalid ticket tier data.");
      return;
    }

    setSubmitting(true);
    try {
      await addTicketType(eventId, payload);
      await onChanged();
      setShowAddForm(false);
      setAddForm(buildDefaultForm(eventDate));
      toast.success(`Added ticket tier "${payload.name}"`);
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to create ticket tier."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (editingId === null || !editForm) return;
    setFormError(null);
    const { payload, error } = validateAndBuildPayload(editForm);
    if (error || !payload) {
      setFormError(error ?? "Invalid ticket tier data.");
      return;
    }

    setSubmitting(true);
    try {
      await updateEventTicketType(eventId, editingId, payload);
      await onChanged();
      setEditingId(null);
      setEditForm(null);
      toast.success("Ticket tier updated");
    } catch (err) {
      setFormError(getErrorMessage(err, "Failed to update ticket tier."));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await deleteEventTicketType(eventId, deleteTarget.id);
      await onChanged();
      toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete ticket tier."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Ticket Tiers</h2>
          <p className="text-xs text-muted-foreground">
            Tiers can be edited or deleted anytime before their sale window opens.
          </p>
        </div>
        <Button
          variant={showAddForm ? "outline" : "primary"}
          size="sm"
          onClick={() => {
            setFormError(null);
            setEditingId(null);
            setShowAddForm((prev) => !prev);
          }}
        >
          {showAddForm ? (
            <>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Close</span>
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Ticket Tier</span>
            </>
          )}
        </Button>
      </div>

      {/* Add Tier Form */}
      {showAddForm && (
        <form onSubmit={handleAdd} className="riso-card p-5 space-y-4">
          <h3 className="text-sm font-bold">New Ticket Tier</h3>

          {formError && (
            <div
              role="alert"
              className="p-3 rounded-[var(--radius)] border border-destructive/30 bg-destructive/5 text-xs font-medium text-destructive"
            >
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Tier Name"
              placeholder="e.g. Early Bird, VIP Lounge"
              value={addForm.name}
              onChange={(e) => setAddForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
            <Input
              label="Price (GEL)"
              type="number"
              step="0.01"
              min="0.01"
              placeholder="45.00"
              value={addForm.price}
              onChange={(e) => setAddForm((p) => ({ ...p, price: e.target.value }))}
              required
            />
          </div>

          <Textarea
            label="Description"
            rows={2}
            placeholder="Perks, seating section, or entry instructions..."
            value={addForm.description}
            onChange={(e) =>
              setAddForm((p) => ({ ...p, description: e.target.value }))
            }
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Total Quantity"
              type="number"
              min="1"
              step="1"
              value={addForm.quantityTotal}
              onChange={(e) =>
                setAddForm((p) => ({ ...p, quantityTotal: e.target.value }))
              }
              required
            />
            <Input
              label="Max Per Order"
              type="number"
              min="1"
              step="1"
              value={addForm.maxPurchase}
              onChange={(e) =>
                setAddForm((p) => ({ ...p, maxPurchase: e.target.value }))
              }
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Sale Start Time"
              type="datetime-local"
              value={addForm.saleStartTime}
              onChange={(e) =>
                setAddForm((p) => ({ ...p, saleStartTime: e.target.value }))
              }
              required
            />
            <Input
              label="Sale End Time"
              type="datetime-local"
              value={addForm.saleEndTime}
              onChange={(e) =>
                setAddForm((p) => ({ ...p, saleEndTime: e.target.value }))
              }
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAddForm(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              isLoading={submitting}
              loadingText="Adding..."
            >
              Create Tier
            </Button>
          </div>
        </form>
      )}

      {/* Existing Tiers List */}
      {sortedTiers.length === 0 ? (
        <div className="riso-card p-8 text-center space-y-2">
          <Ticket className="h-6 w-6 text-muted-foreground mx-auto" aria-hidden="true" />
          <p className="font-semibold text-sm">No ticket tiers yet</p>
          <p className="text-xs text-muted-foreground">
            Add at least one tier so attendees can purchase passes for this event.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedTiers.map((tt) => {
            const saleStarted = new Date(tt.saleStartTime).getTime() <= Date.now();
            const soldPct =
              tt.quantityTotal > 0
                ? Math.min(100, Math.round((tt.quantitySold / tt.quantityTotal) * 100))
                : 0;
            const isEditing = editingId === tt.id && editForm !== null;

            return (
              <div key={tt.id} className="riso-card p-5 space-y-4">
                {isEditing ? (
                  <form onSubmit={handleUpdate} className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold">Edit “{tt.name}”</h3>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditForm(null);
                          setFormError(null);
                        }}
                        className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>

                    {formError && (
                      <div
                        role="alert"
                        className="p-3 rounded-[var(--radius)] border border-destructive/30 bg-destructive/5 text-xs font-medium text-destructive"
                      >
                        {formError}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Tier Name"
                        value={editForm.name}
                        onChange={(e) =>
                          setEditForm((p) => (p ? { ...p, name: e.target.value } : p))
                        }
                        required
                      />
                      <Input
                        label="Price (GEL)"
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={editForm.price}
                        onChange={(e) =>
                          setEditForm((p) => (p ? { ...p, price: e.target.value } : p))
                        }
                        required
                      />
                    </div>

                    <Textarea
                      label="Description"
                      rows={2}
                      value={editForm.description}
                      onChange={(e) =>
                        setEditForm((p) =>
                          p ? { ...p, description: e.target.value } : p
                        )
                      }
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Total Quantity"
                        type="number"
                        min="1"
                        step="1"
                        value={editForm.quantityTotal}
                        onChange={(e) =>
                          setEditForm((p) =>
                            p ? { ...p, quantityTotal: e.target.value } : p
                          )
                        }
                        required
                      />
                      <Input
                        label="Max Per Order"
                        type="number"
                        min="1"
                        step="1"
                        value={editForm.maxPurchase}
                        onChange={(e) =>
                          setEditForm((p) =>
                            p ? { ...p, maxPurchase: e.target.value } : p
                          )
                        }
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input
                        label="Sale Start Time"
                        type="datetime-local"
                        value={editForm.saleStartTime}
                        onChange={(e) =>
                          setEditForm((p) =>
                            p ? { ...p, saleStartTime: e.target.value } : p
                          )
                        }
                        required
                      />
                      <Input
                        label="Sale End Time"
                        type="datetime-local"
                        value={editForm.saleEndTime}
                        onChange={(e) =>
                          setEditForm((p) =>
                            p ? { ...p, saleEndTime: e.target.value } : p
                          )
                        }
                        required
                      />
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        isLoading={submitting}
                        loadingText="Saving..."
                      >
                        Save Tier
                      </Button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-base">{tt.name}</h3>
                          <span className="font-mono text-sm font-bold text-foreground tabular-nums">
                            {formatCurrency(tt.price)}
                          </span>
                          {tt.availableQuantity === 0 ? (
                            <Badge variant="muted">Sold out</Badge>
                          ) : saleStarted ? (
                            <Badge variant="secondary">On Sale</Badge>
                          ) : (
                            <Badge variant="default">Scheduled</Badge>
                          )}
                        </div>
                        {tt.description && (
                          <p className="text-xs text-muted-foreground">
                            {tt.description}
                          </p>
                        )}
                        <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                          Window: {formatShortDate(tt.saleStartTime)} →{" "}
                          {formatShortDate(tt.saleEndTime)} · Max {tt.maxPurchase}/order
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {saleStarted ? (
                          <span
                            title="Ticket tiers are locked once sales begin"
                            className="inline-flex items-center gap-1 text-xs text-muted-foreground px-2.5 py-1 rounded-[var(--radius)] bg-popover border border-border"
                          >
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            <span>Locked</span>
                          </span>
                        ) : (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setShowAddForm(false);
                                setFormError(null);
                                setEditingId(tt.id);
                                setEditForm(toFormState(tt));
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Delete ${tt.name}`}
                              onClick={() => setDeleteTarget(tt)}
                              className="text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Inventory progress bar */}
                    <div className="space-y-1.5">
                      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all duration-300"
                          style={{ width: `${soldPct}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground tabular-nums">
                        <span>
                          Sold: <strong className="text-foreground">{tt.quantitySold}</strong> /{" "}
                          {tt.quantityTotal} ({soldPct}%)
                        </span>
                        <span>
                          Reserved: {tt.quantityReserved} · Available:{" "}
                          <strong className="text-foreground">{tt.availableQuantity}</strong>
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name}"?`}
        description="This ticket tier will be permanently removed from your event."
        confirmLabel="Delete Tier"
        destructive
        isLoading={submitting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
