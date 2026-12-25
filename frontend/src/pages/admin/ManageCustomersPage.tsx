import React, { useState, useEffect } from "react";
import {
  Users,
  Search,
  Wallet,
  Award,
  CreditCard,
  Shield,
  Phone,
  Mail,
  Calendar,
  ArrowUpRight,
  ArrowDownLeft,
  Sparkles,
  UserPlus,
  PlusCircle,
  UserCircle2,
  SlidersHorizontal,
} from "lucide-react";
import api from "../../services/api";
import { User } from "../../types";
import { Button, Input, Modal, DataTable, EmptyState } from "../../components/ui";
import { QuickCustomerModal } from "../../components/admin/QuickCustomerModal";
import { NewBookingWizardModal } from "../../components/admin/NewBookingWizardModal";
import { useToast } from "../../context/ToastContext";
import { normalizeList } from "../../utils/helpers";

export const ManageCustomersPage: React.FC = () => {
  const toast = useToast();
  const [customers, setCustomers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Quick Action Modals
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false);
  const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);
  const [bookingCustomerId, setBookingCustomerId] = useState<string | number | undefined>();

  // Wallet Adjust Modal state
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [adjustModal, setAdjustModal] = useState(false);
  const [adjustType, setAdjustType] = useState<"CREDIT" | "DEBIT">("CREDIT");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState(
    "Admin compensation / bonus"
  );
  const [adjusting, setAdjusting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState("");

  // Customer 360 Profile CRM Modal
  const [crmCustomer, setCrmCustomer] = useState<any | null>(null);
  const [crmLoading, setCrmLoading] = useState(false);
  const [newNoteText, setNewNoteText] = useState("");
  const [noteSubmitting, setNoteSubmitting] = useState(false);
  const [crmModal, setCrmModal] = useState(false);

  const fetchCustomers = () => {
    setLoading(true);
    api
      .get("/auth/customers/")
      .then((res) => {
        setCustomers(normalizeList<User>(res.data));
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  const openCrmProfile = async (user: User) => {
    setCrmLoading(true);
    setCrmCustomer(null);
    try {
      const res = await api.get(`/auth/customers/${user.id}/crm/`);
      setCrmCustomer(res.data);
    } catch (err) {
      console.error("Failed to load customer CRM profile:", err);
      toast.error("Failed to load CRM profile.");
    } finally {
      setCrmLoading(false);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!crmCustomer || !newNoteText.trim()) return;

    setNoteSubmitting(true);
    try {
      const res = await api.post(`/auth/customers/${crmCustomer.customer.id}/notes/`, {
        note: newNoteText.trim(),
      });
      setCrmCustomer((prev: any) => ({
        ...prev,
        notes: [res.data, ...(prev?.notes || [])],
      }));
      setNewNoteText("");
      toast.success("Customer note saved.");
    } catch (err) {
      toast.error("Failed to save customer note.");
    } finally {
      setNoteSubmitting(false);
    }
  };

  const handleDeleteNote = async (noteId: number) => {
    if (!crmCustomer) return;
    try {
      await api.delete(`/auth/customers/${crmCustomer.customer.id}/notes/${noteId}/`);
      setCrmCustomer((prev: any) => ({
        ...prev,
        notes: prev.notes.filter((n: any) => n.id !== noteId),
      }));
      toast.success("Note removed.");
    } catch (err) {
      toast.error("Failed to delete note.");
    }
  };

  const handleOpenAdjust = (customer: User) => {
    setSelectedUser(customer);
    setAdjustAmount("");
    setFeedbackMsg("");
    setAdjustModal(true);
  };

  const handleAdjustWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser || !adjustAmount || parseFloat(adjustAmount) <= 0) return;

    setAdjusting(true);
    setFeedbackMsg("");

    try {
      await api.post("/wallet/admin/adjust/", {
        user_id: selectedUser.id,
        amount: parseFloat(adjustAmount),
        type: adjustType,
        reason: adjustReason,
      });

      setFeedbackMsg(
        `Successfully ${adjustType === "CREDIT" ? "credited" : "debited"} ₹${adjustAmount}!`
      );
      setTimeout(() => {
        setAdjustModal(false);
        fetchCustomers();
      }, 1000);
    } catch (err: any) {
      setFeedbackMsg(
        err.response?.data?.error || "Failed to adjust customer wallet."
      );
    } finally {
      setAdjusting(false);
    }
  };

  const columns = [
    {
      key: "customer",
      header: "Customer",
      className: "min-w-[160px] max-w-[200px]",
      render: (user: User) => {
        const displayName = user.full_name || (user.phone ? `Player (${user.phone.slice(-4)})` : user.email.split("@")[0]);
        const isSynthetic = user.email.includes("@friendsturf.local");
        return (
          <button
            type="button"
            onClick={() => openCrmProfile(user)}
            className="w-full min-h-[44px] md:min-h-0 flex items-center gap-2.5 cursor-pointer group text-left"
          >
            <div className="w-8 h-8 shrink-0 rounded-xl bg-emerald-50 border border-emerald-200 text-[#047857] flex items-center justify-center font-bold text-xs uppercase shadow-2xs group-hover:scale-105 transition-transform" aria-hidden="true">
              {displayName[0]?.toUpperCase() || "P"}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-slate-900 text-xs sm:text-sm group-hover:text-[#047857] transition-colors truncate" title={displayName}>
                {displayName}
              </div>
              <div className="text-[11px] text-slate-600 truncate" title={user.email}>
                {isSynthetic ? "Walk-in Guest" : user.email}
              </div>
            </div>
          </button>
        );
      },
    },
    {
      key: "contact",
      header: "Contact Info",
      className: "min-w-[140px] max-w-[190px]",
      render: (user: User) => {
        const isSynthetic = user.email.includes("@friendsturf.local");
        return (
          <div className="text-xs space-y-0.5">
            {!isSynthetic && (
              <div className="flex items-center gap-1 text-slate-700 truncate" title={user.email}>
                <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">{user.email}</span>
              </div>
            )}
            {user.phone && (
              <div className="flex items-center gap-1 font-mono text-[11px] text-slate-600">
                <Phone className="w-3 h-3 text-[#059669] shrink-0" />
                <a
                  href={`tel:${user.phone.replace(/[^0-9+]/g, "")}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-[#059669] hover:underline hover:text-[#047857] font-bold"
                  title="Click to dial customer"
                >
                  {user.phone}
                </a>
              </div>
            )}
            {isSynthetic && !user.phone && (
              <span className="text-slate-400 text-[11px] italic">Counter Walk-in</span>
            )}
          </div>
        );
      },
    },
    {
      key: "tier",
      header: "Tier",
      className: "whitespace-nowrap",
      render: (user: User) => {
        const prof = user.customer_profile;
        const tier = prof?.membership_tier || "REGULAR";
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Award className="w-3 h-3 text-[#059669]" />
            <span>{tier}</span>
          </span>
        );
      },
    },
    {
      key: "wallet",
      header: "Wallet",
      className: "whitespace-nowrap",
      render: (user: User) => {
        const prof = user.customer_profile;
        const bal = parseFloat(String(prof?.wallet_balance || "0"));
        return (
          <div className={`font-mono font-bold text-xs ${bal > 0 ? "text-[#059669] font-black" : "text-slate-500"}`}>
            ₹{bal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
        );
      },
    },
    {
      key: "spend",
      header: "Activity",
      className: "whitespace-nowrap",
      render: (user: User) => {
        const prof = user.customer_profile;
        return (
          <div className="text-xs">
            <div className="font-bold text-slate-900">
              {prof?.total_bookings || 0} matches
            </div>
            <div className="text-[10px] text-slate-400 font-medium">
              ₹{parseFloat(String(prof?.total_spending || "0")).toLocaleString("en-IN")}
            </div>
          </div>
        );
      },
    },
    {
      key: "joined",
      header: "Joined",
      className: "whitespace-nowrap",
      render: (user: User) => (
        <div className="text-slate-500 text-xs flex items-center gap-1">
          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
          <span>{new Date(user.date_joined).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "2-digit" })}</span>
        </div>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right" as const,
      className: "whitespace-nowrap min-w-[170px]",
      render: (user: User) => (
        <div className="flex items-center justify-end gap-1">
          {/* Book Match */}
          <button
            type="button"
            onClick={() => {
              setBookingCustomerId(user.id);
              setIsNewBookingOpen(true);
            }}
            title="Book a match for this customer"
            className="min-h-[44px] md:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-emerald-200 bg-emerald-50/50 text-[#047857] hover:bg-[#047857] hover:text-white text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer shadow-2xs"
          >
            <PlusCircle className="w-3 h-3" aria-hidden="true" />
            <span>Book</span>
          </button>
          {/* CRM Profile */}
          <button
            type="button"
            onClick={() => openCrmProfile(user)}
            title="Open 360 CRM profile"
            className="min-h-[44px] md:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer shadow-2xs"
          >
            <UserCircle2 className="w-3 h-3 text-slate-600" aria-hidden="true" />
            <span>CRM</span>
          </button>
          {/* Adjust Wallet */}
          <button
            type="button"
            onClick={() => handleOpenAdjust(user)}
            title="Adjust wallet balance"
            className="min-h-[44px] md:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 text-[11px] font-bold transition-all whitespace-nowrap cursor-pointer shadow-2xs"
          >
            <SlidersHorizontal className="w-3 h-3 text-slate-600" aria-hidden="true" />
            <span>Adjust</span>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-[#059669]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Customer Relationship Management</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Customer Directory & CRM
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Registered players, booking frequency, match volume, and customer wallet credits
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => setIsAddCustomerOpen(true)}
          leftIcon={<UserPlus className="w-4 h-4" />}
        >
          + Add Customer
        </Button>
      </div>

      {/* Customers DataTable */}
      <DataTable
        columns={columns}
        data={customers}
        keyExtractor={(item) => item.id}
        isLoading={loading}
        searchPlaceholder="Search customer name, email, phone..."
        searchableKey={(u) => `${u.full_name} ${u.email} ${u.phone}`}
        emptyTitle="No registered customers yet"
        emptyDescription="Customer records will automatically populate when players register or book pitch slots."
      />

      {/* Adjust Wallet Modal */}
      {adjustModal && selectedUser && (
        <Modal
          isOpen={adjustModal}
          onClose={() => setAdjustModal(false)}
          title="Adjust Player Wallet Balance"
          description={`Customer: ${selectedUser.full_name || selectedUser.email}`}
          maxWidth="sm"
        >
          <div className="space-y-4 text-xs">
            {feedbackMsg && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-[#059669] text-xs font-bold text-center">
                {feedbackMsg}
              </div>
            )}

            <div className="bg-[#F8FAFC] p-3 rounded-xl border border-slate-200 text-xs">
              <div className="text-slate-500">
                Current Balance:{" "}
                <strong className="text-[#059669] font-mono text-sm">
                  ₹{parseFloat(String(selectedUser.customer_profile?.wallet_balance || "0")).toFixed(2)}
                </strong>
              </div>
            </div>

            <form onSubmit={handleAdjustWallet} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Adjustment Action
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustType("CREDIT")}
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold border transition cursor-pointer ${
                      adjustType === "CREDIT"
                        ? "bg-emerald-50 text-[#059669] border-[#059669] ring-2 ring-emerald-500/20"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <ArrowDownLeft className="w-4 h-4 text-[#059669]" />
                    <span>Credit (+ Cash)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustType("DEBIT")}
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl font-bold border transition cursor-pointer ${
                      adjustType === "DEBIT"
                        ? "bg-rose-50 text-rose-600 border-rose-500 ring-2 ring-rose-500/20"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4 text-rose-500" />
                    <span>Debit (- Cash)</span>
                  </button>
                </div>
              </div>

              <Input
                label="Amount (₹)"
                isRequired
                type="number"
                step="0.01"
                placeholder="e.g. 500"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
              />

              <Input
                label="Adjustment Note / Reason"
                isRequired
                placeholder="e.g. Compensation for rainout, tournament prize"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
              />

              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAdjustModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={adjusting}
                >
                  Apply Balance
                </Button>
              </div>
            </form>
          </div>
        </Modal>
      )}

      {/* 360 Customer CRM Profile Modal */}
      {crmCustomer && (
        <Modal
          isOpen={!!crmCustomer}
          onClose={() => setCrmCustomer(null)}
          title={`Player 360 Profile: ${crmCustomer.customer.full_name || crmCustomer.customer.email}`}
          description={`Customer UID: ${crmCustomer.customer.id} • Registered ${new Date(crmCustomer.customer.date_joined).toLocaleDateString()}`}
          maxWidth="lg"
        >
          <div className="space-y-6 text-xs max-h-[75vh] overflow-y-auto pr-1">
            {/* Lifetime KPI Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] font-bold uppercase text-slate-500">Account Status</span>
                <div className="text-sm font-black text-[#059669] mt-1 uppercase flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-[#059669]" />
                  ACTIVE
                </div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] font-bold uppercase text-slate-500">Total Spent</span>
                <div className="text-sm font-black text-slate-900 mt-1 font-mono">
                  ₹{parseFloat(String(crmCustomer.metrics?.total_spent || 0)).toLocaleString("en-IN")}
                </div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] font-bold uppercase text-slate-500">Bookings Count</span>
                <div className="text-sm font-black text-slate-900 mt-1">
                  {crmCustomer.metrics?.total_bookings || 0} matches
                </div>
              </div>
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <span className="text-[10px] font-bold uppercase text-[#059669]">Wallet Balance</span>
                <div className="text-sm font-black text-[#059669] mt-1 font-mono">
                  ₹{parseFloat(String(crmCustomer.metrics?.wallet_balance || 0)).toFixed(2)}
                </div>
              </div>
            </div>

            {/* Contact & Membership Meta */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <div className="font-bold text-slate-900 text-xs flex items-center justify-between">
                <span>Account & Contact</span>
                <span className="font-mono text-[11px] text-slate-500">
                  Player ID: <strong className="text-slate-800">#{String(crmCustomer.customer.id || "").slice(0, 8)}</strong>
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{crmCustomer.customer.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#059669]" />
                  {crmCustomer.customer.phone ? (
                    <a
                      href={`tel:${crmCustomer.customer.phone.replace(/[^0-9+]/g, "")}`}
                      onClick={(e) => e.stopPropagation()}
                      className="text-[#059669] hover:underline hover:text-[#047857] font-bold"
                      title="Click to dial customer"
                    >
                      {crmCustomer.customer.phone}
                    </a>
                  ) : (
                    <span>No phone listed</span>
                  )}
                </div>
              </div>
            </div>

            {/* Internal Staff Notes Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                  Internal Staff &amp; Admin Notes ({crmCustomer.notes?.length || 0})
                </h3>
              </div>

              {/* Add Note Form */}
              <form onSubmit={handleAddNote} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  aria-label="Confidential customer note"
                  placeholder="Add confidential customer note (e.g. VIP player, prefer pitch 1 evening)..."
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  className="flex-1 min-h-[44px] md:min-h-0 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 focus:ring-2 focus:ring-[#047857]"
                />
                <Button type="submit" variant="primary" size="sm" isLoading={noteSubmitting}>
                  Add Note
                </Button>
              </form>

              {/* Notes List */}
              <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                {crmCustomer.notes && crmCustomer.notes.length > 0 ? (
                  crmCustomer.notes.map((n: any) => (
                    <div
                      key={n.id}
                      className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl flex items-start justify-between gap-2"
                    >
                      <div>
                        <p className="text-xs text-slate-800 font-medium">{n.note}</p>
                        <div className="text-[10px] text-slate-600 mt-1">
                          By <strong className="text-slate-700">{n.created_by_name || "Staff"}</strong> •{" "}
                          {new Date(n.created_at).toLocaleString()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteNote(n.id)}
                        className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 flex items-center justify-center text-slate-500 hover:text-rose-700 transition-colors p-1 cursor-pointer"
                        title="Delete note"
                        aria-label="Delete note"
                      >
                        ✕
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="text-slate-600 italic text-center py-2 bg-slate-50 rounded-xl">
                    No confidential notes recorded for this customer yet.
                  </div>
                )}
              </div>
            </div>

            {/* Recent Match Bookings */}
            <div className="space-y-2">
              <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider">
                Recent Bookings History ({crmCustomer.recent_bookings?.length || 0})
              </h3>
              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[480px]">
                  <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="p-2.5">Booking Ref</th>
                      <th className="p-2.5">Pitch</th>
                      <th className="p-2.5">Slot Date</th>
                      <th className="p-2.5">Amount</th>
                      <th className="p-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {crmCustomer.recent_bookings && crmCustomer.recent_bookings.length > 0 ? (
                      crmCustomer.recent_bookings.map((b: any) => (
                        <tr key={b.id} className="hover:bg-slate-50/50">
                          <td className="p-2.5 font-mono font-bold text-slate-800 whitespace-nowrap">
                            #{b.booking_id || b.id}
                          </td>
                          <td className="p-2.5 font-medium text-slate-700">
                            {b.turf_details?.name || "Turf Arena"}
                          </td>
                          <td className="p-2.5 text-slate-600 whitespace-nowrap">
                            {b.date} • {b.start_time?.slice(0, 5)}
                          </td>
                          <td className="p-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                            ₹{parseFloat(b.total_amount || 0).toLocaleString("en-IN")}
                          </td>
                          <td className="p-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                b.status === "CONFIRMED"
                                  ? "bg-emerald-50 text-[#047857]"
                                  : b.status === "CANCELLED"
                                  ? "bg-rose-50 text-rose-700"
                                  : "bg-amber-50 text-amber-800"
                              }`}
                            >
                              {b.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="p-4 text-center text-slate-600">
                          No booking history found for this account.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Quick Customer Registration Modal */}
      <QuickCustomerModal
        isOpen={isAddCustomerOpen}
        onClose={() => setIsAddCustomerOpen(false)}
        onCustomerCreated={fetchCustomers}
      />

      {/* Quick Match Booking Wizard */}
      <NewBookingWizardModal
        isOpen={isNewBookingOpen}
        onClose={() => {
          setIsNewBookingOpen(false);
          setBookingCustomerId(undefined);
        }}
        preselectedCustomerId={bookingCustomerId}
        onBookingCreated={fetchCustomers}
      />
    </div>
  );
};
