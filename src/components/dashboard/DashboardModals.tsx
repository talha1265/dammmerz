"use client";

import React from "react";
import {
  Bot,
  HardHat,
  HelpCircle,
  KeyRound,
  LayoutDashboard,
  Lock,
  Plus,
  Printer,
  ShieldAlert,
  ShoppingBag,
  Smartphone,
  Store,
  Warehouse,
  X,
} from "lucide-react";
import {
  BusinessAccountType,
  BusinessProfile,
  MockState,
  UserAccount,
  UserRole,
  defaultOwnerAccount,
} from "@/lib/data/mock-db";
import { CustomSelect, ModernSelect } from "@/components/ui/select";

export type DashboardModalKey =
  | "none"
  | "site"
  | "warehouse"
  | "shop"
  | "pos_bill"
  | "customer_order"
  | "inventory"
  | "sale"
  | "purchase"
  | "staff"
  | "vendor"
  | "tender"
  | "dpr"
  | "transfer"
  | "grn"
  | "issue"
  | "voucher"
  | "user_login"
  | "business_profile"
  | "edit_approval"
  | "help_guide";

export type DashboardViewKey =
  | "overview"
  | "sites"
  | "shops"
  | "inventory"
  | "staff"
  | "sales"
  | "purchases"
  | "vendors"
  | "tenders"
  | "dpr"
  | "approvals"
  | "ai_chat"
  | "whatsapp"
  | "ai_agents"
  | "reports"
  | "team_logins";

export interface DashboardModalsProps {
  modalOpen: DashboardModalKey;
  setModalOpen: React.Dispatch<React.SetStateAction<DashboardModalKey>>;
  data: MockState;
  workspaceId: string;
  userRole: UserRole;
  currentUser: UserAccount | null;
  activeView: DashboardViewKey;
  setActiveView: React.Dispatch<React.SetStateAction<DashboardViewKey>>;
  isSimpleMode: boolean;
  pendingApprovalsCount: number;
  siteForm: {
    name: string;
    code: string;
    clientName: string;
    location: string;
    city: string;
    state: string;
    budget: string;
    managerName: string;
  };
  setSiteForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["siteForm"]>>;
  handleCreateSite: (e: React.FormEvent) => void;
  warehouseForm: {
    name: string;
    code: string;
    type: "central_hub" | "site_store";
    location: string;
    city: string;
    managerName: string;
    contactPhone: string;
    capacitySqft: string;
  };
  setWarehouseForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["warehouseForm"]>>;
  handleCreateWarehouse: (e: React.FormEvent) => void;
  inventoryForm: {
    siteId: string;
    name: string;
    category: string;
    unit: string;
    currentStock: string;
    minThreshold: string;
    unitCost: string;
  };
  setInventoryForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["inventoryForm"]>>;
  handleCreateInventory: (e: React.FormEvent) => void;
  saleForm: {
    siteId: string;
    invoiceNumber: string;
    clientName: string;
    amount: string;
    paymentStatus: "paid" | "partial" | "unpaid";
    dueDate: string;
  };
  setSaleForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["saleForm"]>>;
  handleCreateSale: (e: React.FormEvent) => void;
  purchaseForm: {
    siteId: string;
    poNumber: string;
    vendorName: string;
    vendorGstin: string;
    itemsSummary: string;
    totalAmount: string;
    paymentStatus: "paid" | "pending" | "advance_paid";
    deliveryStatus: "ordered" | "in_transit" | "delivered";
  };
  setPurchaseForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["purchaseForm"]>>;
  handleCreatePurchase: (e: React.FormEvent) => void;
  staffForm: {
    siteId: string;
    name: string;
    roleType: "monthly_staff" | "daily_labor" | "contractor_team";
    trade: string;
    phone: string;
    dailyWage: string;
    monthlySalary: string;
  };
  setStaffForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["staffForm"]>>;
  handleCreateStaff: (e: React.FormEvent) => void;
  vendorForm: {
    name: string;
    contactPerson: string;
    phone: string;
    email: string;
    gstin: string;
    category: string;
    city: string;
    rating: string;
  };
  setVendorForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["vendorForm"]>>;
  handleCreateVendor: (e: React.FormEvent) => void;
  tenderForm: {
    title: string;
    tenderNumber: string;
    authority: string;
    estimatedValue: string;
    emdAmount: string;
    deadline: string;
    status: "draft" | "submitted" | "technical_eval" | "awarded" | "rejected";
  };
  setTenderForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["tenderForm"]>>;
  handleCreateTender: (e: React.FormEvent) => void;
  dprForm: {
    siteId: string;
    date: string;
    weather: string;
    laborCount: string;
    machineryActive: string;
    workCompleted: string;
    blockers: string;
    engineerName: string;
  };
  setDprForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["dprForm"]>>;
  handleCreateDpr: (e: React.FormEvent) => void;
  shopForm: {
    name: string;
    code: string;
    location: string;
    city: string;
    managerName: string;
    phone: string;
    monthlyTurnover: string;
  };
  setShopForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["shopForm"]>>;
  handleCreateShop: (e: React.FormEvent) => void;
  posForm: {
    shopId: string;
    customerName: string;
    customerPhone: string;
    inventoryItemId: string;
    quantity: string;
    itemsSummary: string;
    paymentMode: "UPI" | "CASH" | "CARD" | "CREDIT";
    totalAmount: string;
  };
  setPosForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["posForm"]>>;
  handleCreateShopSale: (e: React.FormEvent) => void;
  orderForm: {
    shopId: string;
    customerName: string;
    customerPhone: string;
    deliveryAddress: string;
    inventoryItemId: string;
    quantity: string;
    itemsSummary: string;
    totalAmount: string;
    paymentStatus: "paid" | "unpaid" | "cod";
    channel: "Walk-In" | "WhatsApp" | "Phone Call" | "Counter";
    deliveryDate: string;
    deductStock: boolean;
  };
  setOrderForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["orderForm"]>>;
  handleCreateCustomerOrder: (e: React.FormEvent) => void;
  transferForm: {
    fromLocation: string;
    toLocation: string;
    itemName: string;
    quantity: string;
    unit: string;
    vehicleNo: string;
    challanNo: string;
  };
  setTransferForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["transferForm"]>>;
  handleCreateTransfer: (e: React.FormEvent) => void;
  grnForm: {
    poNumber: string;
    vendorName: string;
    destination: string;
    itemName: string;
    quantity: string;
    unit: string;
    invoiceNo: string;
    qcStatus: "passed" | "rejected" | "conditional";
  };
  setGrnForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["grnForm"]>>;
  handleCreateGRN: (e: React.FormEvent) => void;
  issueForm: {
    location: string;
    contractorOrGang: string;
    workPackage: string;
    itemName: string;
    quantity: string;
    unit: string;
  };
  setIssueForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["issueForm"]>>;
  handleCreateIssue: (e: React.FormEvent) => void;
  selectedShopBillForPrint: MockState["shopSales"][0] | null;
  setSelectedShopBillForPrint: React.Dispatch<React.SetStateAction<MockState["shopSales"][0] | null>>;
  userForm: {
    name: string;
    username: string;
    password: string;
    role: UserRole;
    assignedSite: string;
    phone: string;
  };
  setUserForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["userForm"]>>;
  handleCreateUser: (e: React.FormEvent) => void;
  profileDraft: BusinessProfile;
  setProfileDraft: React.Dispatch<React.SetStateAction<BusinessProfile>>;
  profileConfirmPassword: string;
  setProfileConfirmPassword: React.Dispatch<React.SetStateAction<string>>;
  profileConfirmError: string;
  setProfileConfirmError: React.Dispatch<React.SetStateAction<string>>;
  updateStateAndPersist: (updater: (prev: MockState) => MockState, overrideWorkspaceId?: string) => void;
  showToast: (msg: string) => void;
  triggerMotionConfirm: (type: "approved" | "declined" | "saved" | "ai", title: string, subtitle: string) => void;
  editingApprovalId: number | null;
  approvalEditForm: {
    summary: string;
    siteName: string;
    item: string;
    quantity: string;
    totalAmount: string;
    partyName: string;
  };
  setApprovalEditForm: React.Dispatch<React.SetStateAction<DashboardModalsProps["approvalEditForm"]>>;
  approvalEditError: string;
  handleSaveApprovalEdit: (andApprove?: boolean) => Promise<void>;
}

export const DashboardModals: React.FC<DashboardModalsProps> = ({
  modalOpen,
  setModalOpen,
  data,
  workspaceId,
  userRole,
  currentUser,
  activeView,
  setActiveView,
  isSimpleMode,
  pendingApprovalsCount,
  siteForm,
  setSiteForm,
  handleCreateSite,
  warehouseForm,
  setWarehouseForm,
  handleCreateWarehouse,
  inventoryForm,
  setInventoryForm,
  handleCreateInventory,
  saleForm,
  setSaleForm,
  handleCreateSale,
  purchaseForm,
  setPurchaseForm,
  handleCreatePurchase,
  staffForm,
  setStaffForm,
  handleCreateStaff,
  vendorForm,
  setVendorForm,
  handleCreateVendor,
  tenderForm,
  setTenderForm,
  handleCreateTender,
  dprForm,
  setDprForm,
  handleCreateDpr,
  shopForm,
  setShopForm,
  handleCreateShop,
  posForm,
  setPosForm,
  handleCreateShopSale,
  orderForm,
  setOrderForm,
  handleCreateCustomerOrder,
  transferForm,
  setTransferForm,
  handleCreateTransfer,
  grnForm,
  setGrnForm,
  handleCreateGRN,
  issueForm,
  setIssueForm,
  handleCreateIssue,
  selectedShopBillForPrint,
  setSelectedShopBillForPrint,
  userForm,
  setUserForm,
  handleCreateUser,
  profileDraft,
  setProfileDraft,
  profileConfirmPassword,
  setProfileConfirmPassword,
  profileConfirmError,
  setProfileConfirmError,
  updateStateAndPersist,
  showToast,
  triggerMotionConfirm,
  editingApprovalId,
  approvalEditForm,
  setApprovalEditForm,
  approvalEditError,
  handleSaveApprovalEdit,
}) => {
  return (
    <>
      {/* Add Site Modal */}
      {modalOpen === "site" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Add New Construction Site / Project</h3>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSite} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Project Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. DLF CyberCity Tower C"
                    value={siteForm.name}
                    onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Site Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SITE-DEL-02"
                    value={siteForm.code}
                    onChange={(e) => setSiteForm({ ...siteForm, code: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Client Name</label>
                  <input
                    type="text"
                    placeholder="e.g. DLF Commercial Ltd"
                    value={siteForm.clientName}
                    onChange={(e) => setSiteForm({ ...siteForm, clientName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Project Manager</label>
                  <input
                    type="text"
                    placeholder="e.g. Vikram Malhotra"
                    value={siteForm.managerName}
                    onChange={(e) => setSiteForm({ ...siteForm, managerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    placeholder="Gurugram"
                    value={siteForm.city}
                    onChange={(e) => setSiteForm({ ...siteForm, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    placeholder="Haryana"
                    value={siteForm.state}
                    onChange={(e) => setSiteForm({ ...siteForm, state: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Budget (INR)</label>
                  <input
                    type="number"
                    placeholder="15000000"
                    value={siteForm.budget}
                    onChange={(e) => setSiteForm({ ...siteForm, budget: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Site Street Location</label>
                <input
                  type="text"
                  placeholder="e.g. Golf Course Extension Road, Sector 65"
                  value={siteForm.location}
                  onChange={(e) => setSiteForm({ ...siteForm, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Create Site
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Shared Datalist of Warehouses, Shops & Sites for Transfers / GRN / Issue */}
      <datalist id="dammerz-locations-datalist">
        {(data.warehouses || []).map((wh) => (
          <option key={`dl-wh-${wh.id}`} value={wh.name}>
            {wh.code} • Warehouse
          </option>
        ))}
        {(data.shops || []).map((sh) => (
          <option key={`dl-sh-${sh.id}`} value={sh.name}>
            {sh.code} • Shop
          </option>
        ))}
        {data.sites.map((st) => (
          <option key={`dl-st-${st.id}`} value={st.name}>
            {st.code} • Site
          </option>
        ))}
      </datalist>

      {/* Add Warehouse / Godown Modal */}
      {modalOpen === "warehouse" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center">
                  <Warehouse className="w-4 h-4 text-amber-700" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-950 text-base">
                    {isSimpleMode ? "Add New Godown / Warehouse" : "Add Central Warehouse / Site Store"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Store stock separately from sites/shops &amp; track transfers
                  </p>
                </div>
              </div>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateWarehouse} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isSimpleMode ? "Godown / Warehouse Name *" : "Warehouse / Yard Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={isSimpleMode ? "e.g. Back Road Cement Godown" : "e.g. Central Stockyard - Manesar"}
                    value={warehouseForm.name}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Warehouse Code (Optional)</label>
                  <input
                    type="text"
                    placeholder="Auto-generated if blank (WH-01)"
                    value={warehouseForm.code}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, code: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Warehouse Type</label>
                <ModernSelect
                  value={warehouseForm.type}
                  onChange={(e) =>
                    setWarehouseForm({ ...warehouseForm, type: e.target.value as "central_hub" | "site_store" })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 font-medium"
                >
                  <option value="central_hub">Central Warehouse / Main Godown (Hub)</option>
                  <option value="site_store">Site Store / Branch Godown (Spoke)</option>
                </ModernSelect>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Address / Sector Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Plot 88, Sector 8 IMT"
                    value={warehouseForm.location}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, location: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Gurugram"
                    value={warehouseForm.city}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Storekeeper / In-Charge</label>
                  <input
                    type="text"
                    placeholder="e.g. Suresh Nair"
                    value={warehouseForm.managerName}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, managerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    placeholder="+91 98101 22334"
                    value={warehouseForm.contactPhone}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, contactPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Capacity (Sq.Ft)</label>
                  <input
                    type="number"
                    placeholder="10000"
                    value={warehouseForm.capacitySqft}
                    onChange={(e) => setWarehouseForm({ ...warehouseForm, capacitySqft: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  {isSimpleMode ? "Save Godown" : "Create Warehouse"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Inventory Modal */}
      {modalOpen === "inventory" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Add Material / Inventory Stock</h3>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateInventory} className="mt-4 space-y-3.5 text-xs">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block font-semibold text-slate-700 tracking-tight">
                    {data.businessProfile?.accountType === "product_based"
                      ? "Assign to Warehouse / Godown / Shop *"
                      : "Assign to Warehouse / Site *"}
                  </label>
                  <button
                    type="button"
                    onClick={() => setModalOpen("warehouse")}
                    className="text-[11px] font-bold text-amber-700 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New Warehouse</span>
                  </button>
                </div>
                <ModernSelect
                  value={inventoryForm.siteId}
                  onChange={(e) => setInventoryForm({ ...inventoryForm, siteId: e.target.value })}
                  className="bg-white px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 shadow-xs hover:border-slate-300"
                >
                  <option value="">Auto-select Default Location</option>
                  {(data.warehouses || []).length > 0 && (
                    <optgroup label="Warehouses & Godowns">
                      {(data.warehouses || []).map((wh) => (
                        <option key={`wh-${wh.id}`} value={`wh:${wh.id}`}>
                          {wh.name} ({wh.code})
                        </option>
                      ))}
                    </optgroup>
                  )}
                  {data.businessProfile?.accountType === "product_based" ? (
                    <optgroup label="Retail Shops & Counters">
                      {(data.shops || []).length === 0 ? (
                        <option value="loc:1">Main Shop / Counter</option>
                      ) : (
                        (data.shops || []).map((s) => (
                          <option key={`loc-${s.id}`} value={`loc:${s.id}`}>
                            {s.name} ({s.code})
                          </option>
                        ))
                      )}
                    </optgroup>
                  ) : (
                    <optgroup label="Projects & Construction Sites">
                      {data.sites.length === 0 ? (
                        <option value="loc:1">Main Default Site</option>
                      ) : (
                        data.sites.map((s) => (
                          <option key={`loc-${s.id}`} value={`loc:${s.id}`}>
                            {s.name} ({s.code})
                          </option>
                        ))
                      )}
                    </optgroup>
                  )}
                </ModernSelect>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isSimpleMode ? "Item Name *" : "Material Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. UltraTech Super Cement 53"
                    value={inventoryForm.name}
                    onChange={(e) => setInventoryForm({ ...inventoryForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <CustomSelect
                  label="Category"
                  value={inventoryForm.category}
                  onChange={(e) => setInventoryForm({ ...inventoryForm, category: e.target.value })}
                  options={[
                    { value: "Cement", label: "Cement" },
                    { value: "Steel", label: "Steel / TMT" },
                    { value: "Aggregates", label: "Aggregates / Sand" },
                    { value: "Bricks", label: "Bricks & Blocks" },
                    { value: "Electrical", label: "Electrical Cables" },
                    { value: "Plumbing", label: "Plumbing & Pipes" },
                    { value: "Equipment", label: "Heavy Equipment" },
                  ]}
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Unit</label>
                  <input
                    type="text"
                    placeholder="Bags, Tons, Brass"
                    value={inventoryForm.unit}
                    onChange={(e) => setInventoryForm({ ...inventoryForm, unit: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Current Stock *</label>
                  <input
                    type="number"
                    required
                    placeholder="500"
                    value={inventoryForm.currentStock}
                    onChange={(e) => setInventoryForm({ ...inventoryForm, currentStock: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Min Alert Level</label>
                  <input
                    type="number"
                    placeholder="100"
                    value={inventoryForm.minThreshold}
                    onChange={(e) => setInventoryForm({ ...inventoryForm, minThreshold: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Unit Cost (INR)</label>
                <input
                  type="number"
                  placeholder="e.g. 385"
                  value={inventoryForm.unitCost}
                  onChange={(e) => setInventoryForm({ ...inventoryForm, unitCost: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Save Material
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Sale Invoice Modal */}
      {modalOpen === "sale" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Generate Client GST Sale Invoice</h3>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateSale} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isSimpleMode ? "Bill # (Auto if blank)" : "Invoice #"}
                  </label>
                  <input
                    type="text"
                    placeholder="Auto: INV-1001"
                    value={saleForm.invoiceNumber}
                    onChange={(e) => setSaleForm({ ...saleForm, invoiceNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <CustomSelect
                  label={data.businessProfile?.accountType === "product_based" ? "Shop / Counter" : "Assign to Site"}
                  value={saleForm.siteId}
                  onChange={(e) => setSaleForm({ ...saleForm, siteId: e.target.value })}
                  options={
                    data.businessProfile?.accountType === "product_based"
                      ? [
                        ...((data.shops || []).length === 0 ? [{ value: "1", label: "Main Shop" }] : []),
                        ...(data.shops || []).map((s) => ({ value: s.id, label: s.name })),
                      ]
                      : [
                        ...(data.sites.length === 0 ? [{ value: "1", label: "Main Site" }] : []),
                        ...data.sites.map((s) => ({ value: s.id, label: s.name })),
                      ]
                  }
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">
                  {isSimpleMode ? "Customer Name (Leave blank for Walk-In)" : "Client Name *"}
                </label>
                <input
                  type="text"
                  required={!isSimpleMode}
                  placeholder={isSimpleMode ? "Walk-In Customer (or enter name)" : "e.g. Apex Infratech Group"}
                  value={saleForm.clientName}
                  onChange={(e) => setSaleForm({ ...saleForm, clientName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">
                    {isSimpleMode ? "Sale Amount (₹) *" : "Base Amount (INR) *"}
                  </label>
                  <input
                    type="number"
                    required
                    placeholder={isSimpleMode ? "e.g. 2500" : "e.g. 1000000"}
                    value={saleForm.amount}
                    onChange={(e) => setSaleForm({ ...saleForm, amount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {saleForm.amount && !isSimpleMode && (
                    <span className="text-[10px] text-slate-500 mt-1 block">
                      + 18% GST (₹{Math.round(Number(saleForm.amount) * 0.18).toLocaleString("en-IN")}) ={" "}
                      <b>₹{Math.round(Number(saleForm.amount) * 1.18).toLocaleString("en-IN")}</b>
                    </span>
                  )}
                </div>
                <CustomSelect
                  label="Payment Status"
                  value={saleForm.paymentStatus}
                  onChange={(e) => setSaleForm({ ...saleForm, paymentStatus: e.target.value as "paid" | "partial" | "unpaid" })}
                  options={[
                    { value: "unpaid", label: isSimpleMode ? "Udhar (Unpaid)" : "Unpaid" },
                    { value: "partial", label: "Partial Payment" },
                    { value: "paid", label: isSimpleMode ? "Jama (Paid)" : "Paid" },
                  ]}
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Due Date</label>
                <input
                  type="date"
                  value={saleForm.dueDate}
                  onChange={(e) => setSaleForm({ ...saleForm, dueDate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 shadow-sm"
                >
                  Create Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Purchase Order Modal */}
      {modalOpen === "purchase" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Create Purchase Order (PO)</h3>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreatePurchase} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">PO Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="PO-2026-081"
                    value={purchaseForm.poNumber}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, poNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <CustomSelect
                  label={
                    data.businessProfile?.accountType === "product_based"
                      ? "Receiving Shop / Warehouse"
                      : "Assign to Site"
                  }
                  value={purchaseForm.siteId}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, siteId: e.target.value })}
                  options={
                    data.businessProfile?.accountType === "product_based"
                      ? [
                          ...((data.shops || []).length === 0 && (data.warehouses || []).length === 0
                            ? [{ value: "1", label: "Main Shop / Godown" }]
                            : []),
                          ...(data.shops || []).map((s) => ({ value: s.id, label: `Shop: ${s.name}` })),
                          ...(data.warehouses || []).map((w) => ({ value: w.id, label: `Warehouse: ${w.name}` })),
                        ]
                      : [
                          ...(data.sites.length === 0 ? [{ value: "1", label: "Main Site" }] : []),
                          ...data.sites.map((s) => ({ value: s.id, label: s.name })),
                        ]
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Vendor Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Shree Ji Steel Corp"
                    value={purchaseForm.vendorName}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, vendorName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Vendor GSTIN</label>
                  <input
                    type="text"
                    placeholder="07AAACS1234F1Z5"
                    value={purchaseForm.vendorGstin}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, vendorGstin: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Items / Materials Summary *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 25 Tons Fe550D TMT Steel 16mm"
                  value={purchaseForm.itemsSummary}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, itemsSummary: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Total Amount (INR) *</label>
                  <input
                    type="number"
                    required
                    placeholder="1650000"
                    value={purchaseForm.totalAmount}
                    onChange={(e) => setPurchaseForm({ ...purchaseForm, totalAmount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <CustomSelect
                  label="Delivery Status"
                  value={purchaseForm.deliveryStatus}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, deliveryStatus: e.target.value as "ordered" | "in_transit" | "delivered" })}
                  options={[
                    { value: "ordered", label: "Ordered" },
                    { value: "in_transit", label: "In Transit" },
                    { value: "delivered", label: "Delivered to Site" },
                  ]}
                />
                <CustomSelect
                  label="Payment Status"
                  value={purchaseForm.paymentStatus}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, paymentStatus: e.target.value as "paid" | "pending" | "advance_paid" })}
                  options={[
                    { value: "pending", label: "Pending" },
                    { value: "advance_paid", label: "Advance Paid" },
                    { value: "paid", label: "Paid" },
                  ]}
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Issue PO
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Staff / Worker Modal */}
      {modalOpen === "staff" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Add Staff Member / Labor Team</h3>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateStaff} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Full Name / Gang Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rameshwar Masons Gang (8 workers)"
                    value={staffForm.name}
                    onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <CustomSelect
                  label="Assigned Site"
                  value={staffForm.siteId}
                  onChange={(e) => setStaffForm({ ...staffForm, siteId: e.target.value })}
                  options={[
                    ...(data.sites.length === 0 ? [{ value: "1", label: "Main Site" }] : []),
                    ...data.sites.map((s) => ({ value: s.id, label: s.name })),
                  ]}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <CustomSelect
                  label="Category"
                  value={staffForm.roleType}
                  onChange={(e) => setStaffForm({ ...staffForm, roleType: e.target.value as "monthly_staff" | "daily_labor" | "contractor_team" })}
                  options={[
                    { value: "daily_labor", label: "Daily Wage Labor" },
                    { value: "monthly_staff", label: "Monthly Engineer / Staff" },
                    { value: "contractor_team", label: "Subcontractor Gang" },
                  ]}
                />
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Trade / Designation</label>
                  <input
                    type="text"
                    placeholder="Mason, Carpenter, Bar-bender, Site Engineer"
                    value={staffForm.trade}
                    onChange={(e) => setStaffForm({ ...staffForm, trade: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Daily Wage (INR)</label>
                  <input
                    type="number"
                    placeholder="e.g. 750"
                    value={staffForm.dailyWage}
                    onChange={(e) => setStaffForm({ ...staffForm, dailyWage: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Monthly Salary (INR)</label>
                  <input
                    type="number"
                    placeholder="e.g. 65000"
                    value={staffForm.monthlySalary}
                    onChange={(e) => setStaffForm({ ...staffForm, monthlySalary: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Phone Number</label>
                <input
                  type="text"
                  placeholder="+91 98110 00000"
                  value={staffForm.phone}
                  onChange={(e) => setStaffForm({ ...staffForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Register Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Vendor Modal */}
      {modalOpen === "vendor" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Add Material Vendor / Supplier</h3>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateVendor} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Company / Firm Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. ACC ReadyMix Concrete Hub"
                    value={vendorForm.name}
                    onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Contact Person</label>
                  <input
                    type="text"
                    placeholder="e.g. Sandeep Tyagi"
                    value={vendorForm.contactPerson}
                    onChange={(e) => setVendorForm({ ...vendorForm, contactPerson: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Phone *</label>
                  <input
                    type="text"
                    required
                    placeholder="+91 98188 00000"
                    value={vendorForm.phone}
                    onChange={(e) => setVendorForm({ ...vendorForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">GSTIN</label>
                  <input
                    type="text"
                    placeholder="09BBBCK8765L1Z8"
                    value={vendorForm.gstin}
                    onChange={(e) => setVendorForm({ ...vendorForm, gstin: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <CustomSelect
                  label="Category"
                  value={vendorForm.category}
                  onChange={(e) => setVendorForm({ ...vendorForm, category: e.target.value })}
                  options={[
                    { value: "TMT Steel & Iron", label: "TMT Steel & Iron" },
                    { value: "Cement & Clinker", label: "Cement & Clinker" },
                    { value: "Ready Mix Concrete (RMC)", label: "Ready Mix Concrete (RMC)" },
                    { value: "Aggregates, Sand & Stone", label: "Aggregates, Sand & Stone" },
                    { value: "Scaffolding & Shuttering", label: "Scaffolding & Shuttering" },
                    { value: "Heavy Machinery & Cranes", label: "Heavy Machinery & Cranes" },
                  ]}
                />
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">City / Region</label>
                  <input
                    type="text"
                    placeholder="e.g. Noida / Ghaziabad"
                    value={vendorForm.city}
                    onChange={(e) => setVendorForm({ ...vendorForm, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Save Vendor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Tender Modal */}
      {modalOpen === "tender" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Track New Infrastructure Tender</h3>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTender} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Tender Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Civil Construction of Elevated Flyover & Drainage"
                  value={tenderForm.title}
                  onChange={(e) => setTenderForm({ ...tenderForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Tender Reference # *</label>
                  <input
                    type="text"
                    required
                    placeholder="NHAI/DEL/2026/09"
                    value={tenderForm.tenderNumber}
                    onChange={(e) => setTenderForm({ ...tenderForm, tenderNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase font-mono focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Issuing Authority</label>
                  <input
                    type="text"
                    placeholder="NHAI, CPWD, PWD, Municipal Corp"
                    value={tenderForm.authority}
                    onChange={(e) => setTenderForm({ ...tenderForm, authority: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Estimated Value (INR) *</label>
                  <input
                    type="number"
                    required
                    placeholder="45000000"
                    value={tenderForm.estimatedValue}
                    onChange={(e) => setTenderForm({ ...tenderForm, estimatedValue: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">EMD Amount (INR)</label>
                  <input
                    type="number"
                    placeholder="900000"
                    value={tenderForm.emdAmount}
                    onChange={(e) => setTenderForm({ ...tenderForm, emdAmount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Submission Deadline</label>
                  <input
                    type="date"
                    value={tenderForm.deadline}
                    onChange={(e) => setTenderForm({ ...tenderForm, deadline: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <CustomSelect
                  label="Status"
                  value={tenderForm.status}
                  onChange={(e) => setTenderForm({ ...tenderForm, status: e.target.value as "draft" | "submitted" | "technical_eval" | "awarded" | "rejected" })}
                  options={[
                    { value: "draft", label: "Draft" },
                    { value: "submitted", label: "Submitted" },
                    { value: "technical_eval", label: "Technical Evaluation" },
                    { value: "awarded", label: "Awarded" },
                    { value: "rejected", label: "Rejected" },
                  ]}
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Track Tender
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Daily Progress Report (DPR) Modal */}
      {modalOpen === "dpr" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Submit Daily Progress Report (DPR)</h3>
              <button onClick={() => setModalOpen("none")} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateDpr} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <CustomSelect
                  label="Site *"
                  value={dprForm.siteId}
                  onChange={(e) => setDprForm({ ...dprForm, siteId: e.target.value })}
                  options={[
                    ...(data.sites.length === 0 ? [{ value: "1", label: "Main Site" }] : []),
                    ...data.sites.map((s) => ({ value: s.id, label: s.name })),
                  ]}
                />
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Date</label>
                  <input
                    type="date"
                    value={dprForm.date}
                    onChange={(e) => setDprForm({ ...dprForm, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Active Labor Count</label>
                  <input
                    type="number"
                    placeholder="e.g. 45"
                    value={dprForm.laborCount}
                    onChange={(e) => setDprForm({ ...dprForm, laborCount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Active Machinery</label>
                  <input
                    type="text"
                    placeholder="e.g. 1 JCB, 2 Concrete Mixers"
                    value={dprForm.machineryActive}
                    onChange={(e) => setDprForm({ ...dprForm, machineryActive: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Work Completed Today *</label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. 4th floor column shuttering finished, ready for concrete pour tomorrow morning."
                  value={dprForm.workCompleted}
                  onChange={(e) => setDprForm({ ...dprForm, workCompleted: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Blockers / Delays (if any)</label>
                <input
                  type="text"
                  placeholder="e.g. Minor waterlogging near Gate 2, resolved by 11 AM"
                  value={dprForm.blockers}
                  onChange={(e) => setDprForm({ ...dprForm, blockers: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Save DPR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD RETAIL SHOP / DEPOT */}
      {modalOpen === "shop" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Register Retail Shop / Material Depot</h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateShop} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Shop / Depot Name *</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Dammerz Hardware & Cement Hub"
                    value={shopForm.name}
                    onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Outlet Code</label>
                  <input
                    type="text"
                    placeholder="e.g. SHP-GUR-01"
                    value={shopForm.code}
                    onChange={(e) => setShopForm({ ...shopForm, code: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Market / Road Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Sohna Road Main Market"
                    value={shopForm.location}
                    onChange={(e) => setShopForm({ ...shopForm, location: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Gurugram"
                    value={shopForm.city}
                    onChange={(e) => setShopForm({ ...shopForm, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Counter Manager</label>
                  <input
                    type="text"
                    placeholder="e.g. Rajesh Verma"
                    value={shopForm.managerName}
                    onChange={(e) => setShopForm({ ...shopForm, managerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98110 22334"
                    value={shopForm.phone}
                    onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Monthly Target Turnover (INR)</label>
                <input
                  type="number"
                  placeholder="2500000"
                  value={shopForm.monthlyTurnover}
                  onChange={(e) => setShopForm({ ...shopForm, monthlyTurnover: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen("none")} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm">
                  Register Outlet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NEW CUSTOMER ORDER (DELIVERY & FULFILLMENT) */}
      {modalOpen === "customer_order" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4 text-indigo-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-950 text-base">
                    {isSimpleMode ? "New Customer Order" : "Create Customer Sales Order"}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Track order from New → Packed → Dispatched → Delivered
                  </p>
                </div>
              </div>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateCustomerOrder} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Fulfilling Shop / Warehouse</label>
                  <ModernSelect
                    value={
                      orderForm.shopId ||
                      (data.shops?.[0]?.id
                        ? String(data.shops[0].id)
                        : data.warehouses?.[0]?.id
                        ? String(data.warehouses[0].id)
                        : "")
                    }
                    onChange={(e) => setOrderForm({ ...orderForm, shopId: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    {(data.shops || []).map((s) => (
                      <option key={`ord-sh-${s.id}`} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                    {(data.warehouses || []).map((w) => (
                      <option key={`ord-wh-${w.id}`} value={w.id}>
                        {w.name} ({w.code})
                      </option>
                    ))}
                    {(data.shops || []).length === 0 && (data.warehouses || []).length === 0 && (
                      <option value="1">Main Store / Warehouse</option>
                    )}
                  </ModernSelect>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Order Source</label>
                  <ModernSelect
                    value={orderForm.channel}
                    onChange={(e) =>
                      setOrderForm({
                        ...orderForm,
                        channel: e.target.value as "Walk-In" | "WhatsApp" | "Phone Call" | "Counter",
                      })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="WhatsApp">WhatsApp Order</option>
                    <option value="Phone Call">Phone Call</option>
                    <option value="Counter">Counter Booking</option>
                    <option value="Walk-In">Walk-In</option>
                  </ModernSelect>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Customer Name *</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Gupta Builders"
                    value={orderForm.customerName}
                    onChange={(e) => setOrderForm({ ...orderForm, customerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98100 00000"
                    value={orderForm.customerPhone}
                    onChange={(e) => setOrderForm({ ...orderForm, customerPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Delivery Address / Site Drop</label>
                <input
                  type="text"
                  placeholder="e.g. Plot 21, Sector 45 (or Counter Pickup)"
                  value={orderForm.deliveryAddress}
                  onChange={(e) => setOrderForm({ ...orderForm, deliveryAddress: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              {data.inventory.length > 0 && (
                <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-800">
                      Quick Pick from Stock (Auto-calculates amount)
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-900 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={orderForm.deductStock}
                        onChange={(e) => setOrderForm({ ...orderForm, deductStock: e.target.checked })}
                        className="rounded border-indigo-300"
                      />
                      <span>Reserve &amp; deduct stock</span>
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <ModernSelect
                        value={orderForm.inventoryItemId}
                        onChange={(e) => {
                          const itemId = e.target.value;
                          const picked = data.inventory.find((i) => String(i.id) === itemId);
                          const q = Number(orderForm.quantity) || 1;
                          setOrderForm((prev) => ({
                            ...prev,
                            inventoryItemId: itemId,
                            quantity: picked ? String(q) : "",
                            itemsSummary: picked ? `${q} ${picked.unit} ${picked.name}` : prev.itemsSummary,
                            totalAmount: picked ? String(q * picked.unitCost) : prev.totalAmount,
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold focus:outline-none"
                      >
                        <option value="">-- Optional: Pick Stock Item --</option>
                        {data.inventory.map((item) => (
                          <option key={item.id} value={String(item.id)}>
                            {item.name} ({item.currentStock} {item.unit} • ₹{item.unitCost})
                          </option>
                        ))}
                      </ModernSelect>
                    </div>
                    <input
                      type="number"
                      min="1"
                      placeholder="Qty"
                      value={orderForm.quantity}
                      onChange={(e) => {
                        const qStr = e.target.value;
                        const q = Number(qStr) || 0;
                        const picked = data.inventory.find((i) => String(i.id) === orderForm.inventoryItemId);
                        setOrderForm((prev) => ({
                          ...prev,
                          quantity: qStr,
                          itemsSummary: picked && q > 0 ? `${q} ${picked.unit} ${picked.name}` : prev.itemsSummary,
                          totalAmount: picked && q > 0 ? String(q * picked.unitCost) : prev.totalAmount,
                        }));
                      }}
                      className="px-3 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-bold focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Order Items Summary *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. 50 Bags Cement + 10L White Paint"
                  value={orderForm.itemsSummary}
                  onChange={(e) => setOrderForm({ ...orderForm, itemsSummary: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Total (₹) *</label>
                  <input
                    required
                    type="number"
                    placeholder="18500"
                    value={orderForm.totalAmount}
                    onChange={(e) => setOrderForm({ ...orderForm, totalAmount: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment</label>
                  <ModernSelect
                    value={orderForm.paymentStatus}
                    onChange={(e) =>
                      setOrderForm({ ...orderForm, paymentStatus: e.target.value as "paid" | "unpaid" | "cod" })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="cod">Cash on Delivery</option>
                    <option value="unpaid">Udhar (Credit)</option>
                    <option value="paid">Paid Advance</option>
                  </ModernSelect>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Delivery Date</label>
                  <input
                    type="date"
                    value={orderForm.deliveryDate}
                    onChange={(e) => setOrderForm({ ...orderForm, deliveryDate: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 shadow-sm"
                >
                  Save Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NEW COUNTER POS BILL */}
      {modalOpen === "pos_bill" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">New Counter POS Sale (GST Bill)</h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateShopSale} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Retail Outlet</label>
                <ModernSelect
                  value={posForm.shopId || (data.shops?.[0]?.id ? String(data.shops[0].id) : "")}
                  onChange={(e) => setPosForm({ ...posForm, shopId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  {(data.shops || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </option>
                  ))}
                </ModernSelect>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Customer / Contractor Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Ramesh Contractor"
                    value={posForm.customerName}
                    onChange={(e) => setPosForm({ ...posForm, customerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Customer Phone</label>
                  <input
                    type="text"
                    placeholder="+91 98100 00000"
                    value={posForm.customerPhone}
                    onChange={(e) => setPosForm({ ...posForm, customerPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              {/* Stock-Linked Auto-Price & Auto-Deduct Row */}
              {data.inventory.length > 0 && (
                <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
                    Quick Pick from Stock (Auto-calculates bill &amp; deducts stock)
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <ModernSelect
                        value={posForm.inventoryItemId}
                        onChange={(e) => {
                          const itemId = e.target.value;
                          const picked = data.inventory.find((i) => String(i.id) === itemId);
                          const q = Number(posForm.quantity) || 1;
                          setPosForm((prev) => ({
                            ...prev,
                            inventoryItemId: itemId,
                            quantity: picked ? String(q) : "",
                            itemsSummary: picked ? `${q} ${picked.unit} ${picked.name}` : prev.itemsSummary,
                            totalAmount: picked ? String(q * picked.unitCost) : prev.totalAmount,
                          }));
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-semibold focus:outline-none"
                      >
                        <option value="">-- Optional: Pick Stock Item --</option>
                        {data.inventory.map((item) => (
                          <option key={item.id} value={String(item.id)}>
                            {item.name} ({item.currentStock} {item.unit} • ₹{item.unitCost})
                          </option>
                        ))}
                      </ModernSelect>
                    </div>
                    <input
                      type="number"
                      min="1"
                      placeholder="Qty"
                      value={posForm.quantity}
                      onChange={(e) => {
                        const qStr = e.target.value;
                        const q = Number(qStr) || 0;
                        const picked = data.inventory.find((i) => String(i.id) === posForm.inventoryItemId);
                        setPosForm((prev) => ({
                          ...prev,
                          quantity: qStr,
                          itemsSummary: picked && q > 0 ? `${q} ${picked.unit} ${picked.name}` : prev.itemsSummary,
                          totalAmount: picked && q > 0 ? String(q * picked.unitCost) : prev.totalAmount,
                        }));
                      }}
                      className="px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold focus:outline-none"
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Items Summary *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. 40 Bags UltraTech Cement + 200kg Binding Wire"
                  value={posForm.itemsSummary}
                  onChange={(e) => setPosForm({ ...posForm, itemsSummary: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Mode</label>
                  <ModernSelect
                    value={posForm.paymentMode}
                    onChange={(e) => setPosForm({ ...posForm, paymentMode: e.target.value as "UPI" | "CASH" | "CARD" | "CREDIT" })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                    <option value="CASH">Cash Counter</option>
                    <option value="CARD">Card / POS Machine</option>
                    <option value="CREDIT">Khata / Credit Account</option>
                  </ModernSelect>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {isSimpleMode ? "Total Bill Amount (₹) *" : "Total Bill Amount (Incl. 18% GST) *"}
                  </label>
                  <input
                    required
                    type="number"
                    placeholder="25400"
                    value={posForm.totalAmount}
                    onChange={(e) => setPosForm({ ...posForm, totalAmount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 font-bold"
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen("none")} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 shadow-sm">
                  Generate POS Bill
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MATERIAL TRANSFER NOTE (MTN) */}
      {modalOpen === "transfer" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Create Material Transfer Note (MTN)</h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTransfer} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">From Source Hub / Store</label>
                  <input
                    required
                    type="text"
                    list="dammerz-locations-datalist"
                    value={transferForm.fromLocation}
                    onChange={(e) => setTransferForm({ ...transferForm, fromLocation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">To Destination Site / Shop</label>
                  <input
                    required
                    type="text"
                    list="dammerz-locations-datalist"
                    value={transferForm.toLocation}
                    onChange={(e) => setTransferForm({ ...transferForm, toLocation: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Material / Item Name *</label>
                <input
                  required
                  type="text"
                  value={transferForm.itemName}
                  onChange={(e) => setTransferForm({ ...transferForm, itemName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity *</label>
                  <input
                    required
                    type="number"
                    placeholder="200"
                    value={transferForm.quantity}
                    onChange={(e) => setTransferForm({ ...transferForm, quantity: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                  <input
                    type="text"
                    value={transferForm.unit}
                    onChange={(e) => setTransferForm({ ...transferForm, unit: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vehicle / Truck No</label>
                  <input
                    type="text"
                    value={transferForm.vehicleNo}
                    onChange={(e) => setTransferForm({ ...transferForm, vehicleNo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Delivery Challan (DC) No</label>
                  <input
                    type="text"
                    value={transferForm.challanNo}
                    onChange={(e) => setTransferForm({ ...transferForm, challanNo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen("none")} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm">
                  Dispatch Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: GOODS RECEIPT NOTE (GRN) */}
      {modalOpen === "grn" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Log Inward Goods Receipt Note (GRN)</h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateGRN} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">PO Number</label>
                  <input
                    type="text"
                    value={grnForm.poNumber}
                    onChange={(e) => setGrnForm({ ...grnForm, poNumber: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vendor / Supplier Name</label>
                  <input
                    required
                    type="text"
                    value={grnForm.vendorName}
                    onChange={(e) => setGrnForm({ ...grnForm, vendorName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Receiving Warehouse / Site Store</label>
                <input
                  required
                  type="text"
                  list="dammerz-locations-datalist"
                  value={grnForm.destination}
                  onChange={(e) => setGrnForm({ ...grnForm, destination: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block font-semibold text-slate-700 mb-1">Quantity *</label>
                  <input
                    required
                    type="number"
                    placeholder="50"
                    value={grnForm.quantity}
                    onChange={(e) => setGrnForm({ ...grnForm, quantity: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                  <input
                    type="text"
                    value={grnForm.unit}
                    onChange={(e) => setGrnForm({ ...grnForm, unit: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div className="col-span-1">
                  <label className="block font-semibold text-slate-700 mb-1">QC Status</label>
                  <ModernSelect
                    value={grnForm.qcStatus}
                    onChange={(e) => setGrnForm({ ...grnForm, qcStatus: e.target.value as "passed" | "rejected" | "conditional" })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                  >
                    <option value="passed">Passed</option>
                    <option value="conditional">Conditional</option>
                    <option value="rejected">Rejected</option>
                  </ModernSelect>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Material Received *</label>
                  <input
                    required
                    type="text"
                    value={grnForm.itemName}
                    onChange={(e) => setGrnForm({ ...grnForm, itemName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vendor Invoice No</label>
                  <input
                    type="text"
                    value={grnForm.invoiceNo}
                    onChange={(e) => setGrnForm({ ...grnForm, invoiceNo: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen("none")} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm">
                  Save GRN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MATERIAL ISSUE SLIP (MIS) */}
      {modalOpen === "issue" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Issue Material to Contractor / Gang (MIS)</h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateIssue} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Store / Yard Location</label>
                <input
                  required
                  type="text"
                  list="dammerz-locations-datalist"
                  value={issueForm.location}
                  onChange={(e) => setIssueForm({ ...issueForm, location: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Contractor / Mason Gang *</label>
                  <input
                    required
                    type="text"
                    value={issueForm.contractorOrGang}
                    onChange={(e) => setIssueForm({ ...issueForm, contractorOrGang: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Work Package / Floor</label>
                  <input
                    type="text"
                    value={issueForm.workPackage}
                    onChange={(e) => setIssueForm({ ...issueForm, workPackage: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Material Issued *</label>
                  <input
                    required
                    type="text"
                    value={issueForm.itemName}
                    onChange={(e) => setIssueForm({ ...issueForm, itemName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity *</label>
                  <input
                    required
                    type="number"
                    placeholder="40"
                    value={issueForm.quantity}
                    onChange={(e) => setIssueForm({ ...issueForm, quantity: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen("none")} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm">
                  Issue Slip (MIS)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PRINTABLE RETAIL POS GST BILL RECEIPT */}
      {selectedShopBillForPrint && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 print:hidden">
              <h3 className="font-bold text-slate-900 text-sm">POS Counter GST Receipt</h3>
              <button onClick={() => setSelectedShopBillForPrint(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 p-4 border border-dashed border-slate-300 rounded-xl bg-slate-50/50 font-mono text-xs text-slate-800 space-y-3">
              <div className="text-center border-b border-dashed border-slate-300 pb-3">
                <div className="font-extrabold text-sm text-slate-950 uppercase">{selectedShopBillForPrint.shopName}</div>
                <div className="text-[11px] text-slate-500">TAX INVOICE / COUNTER POS BILL</div>
                <div className="text-[10px] text-slate-500 mt-0.5">GSTIN: 07AABCU9603R1ZM</div>
              </div>
              <div className="flex justify-between text-[11px]">
                <span>Bill No: <strong>{selectedShopBillForPrint.billNumber}</strong></span>
                <span>Date: {selectedShopBillForPrint.date}</span>
              </div>
              <div className="text-[11px]">
                <div>Customer: <strong>{selectedShopBillForPrint.customerName}</strong></div>
                <div>Phone: {selectedShopBillForPrint.customerPhone}</div>
              </div>
              <div className="border-t border-b border-dashed border-slate-300 py-2.5">
                <div className="font-bold text-slate-900 mb-1">Items Description:</div>
                <div className="text-slate-700">{selectedShopBillForPrint.itemsSummary}</div>
              </div>
              <div className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span>Taxable Value:</span>
                  <span>₹{(selectedShopBillForPrint.totalAmount - selectedShopBillForPrint.taxGst).toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between">
                  <span>CGST (9%) + SGST (9%):</span>
                  <span>₹{selectedShopBillForPrint.taxGst.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-sm font-extrabold text-slate-950 border-t border-slate-300 pt-1.5 mt-1">
                  <span>NET PAYABLE:</span>
                  <span>₹{selectedShopBillForPrint.totalAmount.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex justify-between text-[11px] text-emerald-700 font-bold pt-1">
                  <span>Payment Mode:</span>
                  <span>{selectedShopBillForPrint.paymentMode} (PAID)</span>
                </div>
              </div>
              <div className="text-center text-[10px] text-slate-400 pt-2 border-t border-dashed border-slate-300">
                Thank you for doing business with Dammerz!
              </div>
            </div>
            <div className="mt-4 flex flex-wrap justify-end gap-2 print:hidden">
              <button
                onClick={() => setSelectedShopBillForPrint(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
              >
                Close
              </button>
              <a
                href={`https://wa.me/${(selectedShopBillForPrint.customerPhone || "").replace(/\D/g, "")}?text=${encodeURIComponent(
                  `*${selectedShopBillForPrint.shopName}*\nBill No: ${selectedShopBillForPrint.billNumber}\nDate: ${selectedShopBillForPrint.date}\nItems: ${selectedShopBillForPrint.itemsSummary}\nGST (18%): ₹${selectedShopBillForPrint.taxGst.toLocaleString("en-IN")}\n*Total Paid (${selectedShopBillForPrint.paymentMode}): ₹${selectedShopBillForPrint.totalAmount.toLocaleString("en-IN")}*\nThank you for your business!`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 shadow-sm"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Send on WhatsApp</span>
              </a>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREATE TEAM LOGIN (OWNER ONLY) */}
      {modalOpen === "user_login" && userRole === "owner" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Create Team Login (Owner Only)</h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="mt-4 space-y-3.5 text-xs">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium">
                Staff logins (Supervisor, Site Engineer, Project Manager, Manager) are automatically restricted from approving requests or creating new logins.
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Rajesh Yadav"
                    value={userForm.name}
                    onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Role *</label>
                  <ModernSelect
                    value={userForm.role}
                    onChange={(e) => setUserForm({ ...userForm, role: e.target.value as UserRole })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 font-semibold"
                  >
                    <option value="supervisor">Supervisor (Restricted)</option>
                    <option value="site_engineer">Site Engineer (Restricted)</option>
                    <option value="project_manager">Project Manager (Restricted)</option>
                    <option value="manager">Manager (Restricted)</option>
                    <option value="owner">Owner / Co-Admin (Full Access)</option>
                  </ModernSelect>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Login Username / Email *</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. supervisor2@dammerz.in"
                    value={userForm.username}
                    onChange={(e) => setUserForm({ ...userForm, username: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Password *</label>
                  <input
                    required
                    type="text"
                    placeholder="Set login password"
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assigned Site / Shop</label>
                  <ModernSelect
                    value={userForm.assignedSite}
                    onChange={(e) => setUserForm({ ...userForm, assignedSite: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900 font-medium"
                  >
                    <option value="">All Assigned Sites &amp; Shops</option>
                    {data.sites.length > 0 && (
                      <optgroup label="Projects &amp; Sites">
                        {data.sites.map((s) => (
                          <option key={`site-${s.id}`} value={s.name}>
                            {s.name} ({s.code})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {(data.shops || []).length > 0 && (
                      <optgroup label="Retail Shops &amp; Counters">
                        {(data.shops || []).map((sh) => (
                          <option key={`shop-${sh.id}`} value={sh.name}>
                            {sh.name} ({sh.code})
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {(data.warehouses || []).length > 0 && (
                      <optgroup label="Warehouses &amp; Hubs">
                        {(data.warehouses || []).map((wh) => (
                          <option key={`wh-${wh.id}`} value={wh.name}>
                            {wh.name} ({wh.code})
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </ModernSelect>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 98110 00000"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2">
                <button type="button" onClick={() => setModalOpen("none")} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm">
                  Create Login
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: BUSINESS PROFILE & ACCOUNT TYPE (OWNER ONLY + PASSWORD CONFIRMATION) */}
      {modalOpen === "business_profile" && userRole === "owner" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">Business Profile &amp; Account Configuration</h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setProfileConfirmError("");
                try {
                  const res = await fetch("/api/auth/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      username: currentUser?.username || defaultOwnerAccount.username,
                      password: profileConfirmPassword,
                      workspaceId,
                      fallbackUsers: data.users || [defaultOwnerAccount],
                    }),
                  });
                  const authCheck = await res.json();
                  if (!res.ok || !authCheck.success) {
                    setProfileConfirmError("Incorrect Owner password. Changes were not saved.");
                    return;
                  }
                } catch {
                  setProfileConfirmError("Unable to verify Owner password.");
                  return;
                }
                const finalized: BusinessProfile = {
                  ...profileDraft,
                  onboardingCompleted: true,
                };
                updateStateAndPersist((prev) => ({
                  ...prev,
                  businessProfile: finalized,
                }));
                try {
                  localStorage.setItem("dammerz_business_profile", JSON.stringify(finalized));
                } catch { }
                setProfileConfirmPassword("");
                setModalOpen("none");
                showToast("Business Profile updated & synced.");
                triggerMotionConfirm("saved", "BUSINESS PROFILE SAVED", `${finalized.companyName} verified & synced`);
              }}
              className="mt-4 space-y-3.5 text-xs"
            >
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Registered Business Account Type
                  </span>
                  <div className="text-sm font-extrabold text-slate-950 mt-0.5 flex items-center gap-1.5">
                    {profileDraft.accountType === "product_based" ? (
                      <>
                        <Store className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Product-Based Business (Retail, POS &amp; Warehouse)</span>
                      </>
                    ) : (
                      <>
                        <HardHat className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>Service-Based Business (Projects, Sites &amp; Labor)</span>
                      </>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {profileDraft.onboardingCompleted
                      ? "Locked to your Business Profile Type selected during onboarding."
                      : "Select your primary business model below to complete profile setup."}
                  </p>
                </div>
                <Lock className="w-4 h-4 text-slate-400 shrink-0" />
              </div>

              {!profileDraft.onboardingCompleted && (
                <div>
                  <label className="block font-semibold text-slate-700 mb-1.5">Select Business Model (One-Time Setup)</label>
                  <ModernSelect
                    value={profileDraft.accountType || "service_based"}
                    onChange={(e) => {
                      const nextType = e.target.value as BusinessAccountType;
                      setProfileDraft({
                        ...profileDraft,
                        accountType: nextType,
                        industryCategory:
                          nextType === "product_based"
                            ? "Building Material & Hardware Retail/Wholesale"
                            : "Civil Construction & Contracting",
                      });
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="service_based">Service-Based (Construction, Contractors, Agencies)</option>
                    <option value="product_based">Product-Based (Retail Shops, Material Depots, Distributors)</option>
                  </ModernSelect>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1.5">Business Size &amp; App Mode</label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setProfileDraft({ ...profileDraft, businessSize: "small_local" })}
                    className={`p-3 rounded-xl border text-left transition ${profileDraft.businessSize === "small_local"
                      ? "border-emerald-700 bg-emerald-700 text-white"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                  >
                    <div className="font-bold">Small Local (Easy Mode)</div>
                    <div className="text-[10px] opacity-85 mt-0.5">Simple labels, POS, Stock &amp; Hajri</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfileDraft({ ...profileDraft, businessSize: "mid_enterprise" })}
                    className={`p-3 rounded-xl border text-left transition ${profileDraft.businessSize !== "small_local"
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                  >
                    <div className="font-bold">Mid-Size / Enterprise</div>
                    <div className="text-[10px] opacity-85 mt-0.5">Tenders, AI Agents &amp; Full Suite</div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Company Name</label>
                  <input
                    type="text"
                    required
                    value={profileDraft.companyName || ""}
                    onChange={(e) => setProfileDraft({ ...profileDraft, companyName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={profileDraft.gstin || ""}
                    onChange={(e) => setProfileDraft({ ...profileDraft, gstin: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 uppercase"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Owner Name</label>
                  <input
                    type="text"
                    required
                    value={profileDraft.ownerName || ""}
                    onChange={(e) => setProfileDraft({ ...profileDraft, ownerName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Owner WhatsApp Number</label>
                  <input
                    type="text"
                    required
                    value={profileDraft.phone || ""}
                    onChange={(e) => setProfileDraft({ ...profileDraft, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={profileDraft.city || ""}
                    onChange={(e) => setProfileDraft({ ...profileDraft, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={profileDraft.state || ""}
                    onChange={(e) => setProfileDraft({ ...profileDraft, state: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              {/* Owner Confirmation Password */}
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <label className="flex items-center gap-1.5 font-bold text-amber-950">
                  <KeyRound className="w-3.5 h-3.5 text-amber-700" />
                  <span>Owner Confirmation Password Required *</span>
                </label>
                <input
                  type="password"
                  required
                  placeholder="Enter Owner login password to confirm changes"
                  value={profileConfirmPassword}
                  onChange={(e) => {
                    setProfileConfirmPassword(e.target.value);
                    setProfileConfirmError("");
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-amber-300 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
                {profileConfirmError && (
                  <p className="text-[11px] font-bold text-red-600">{profileConfirmError}</p>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Confirm &amp; Save Business Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT APPROVAL REQUEST (OWNER ONLY) */}
      {modalOpen === "edit_approval" && userRole === "owner" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base">
                Edit Approval Request #{editingApprovalId} (Owner Only)
              </h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Summary *</label>
                <input
                  type="text"
                  value={approvalEditForm.summary}
                  onChange={(e) => setApprovalEditForm({ ...approvalEditForm, summary: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Site / Shop Location</label>
                <input
                  type="text"
                  value={approvalEditForm.siteName}
                  onChange={(e) => setApprovalEditForm({ ...approvalEditForm, siteName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Item / Material Name</label>
                  <input
                    type="text"
                    placeholder="e.g. UltraTech Cement"
                    value={approvalEditForm.item}
                    onChange={(e) => setApprovalEditForm({ ...approvalEditForm, item: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Quantity / Present Count</label>
                  <input
                    type="number"
                    placeholder="e.g. 50"
                    value={approvalEditForm.quantity}
                    onChange={(e) => setApprovalEditForm({ ...approvalEditForm, quantity: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    placeholder="e.g. 22500"
                    value={approvalEditForm.totalAmount}
                    onChange={(e) => setApprovalEditForm({ ...approvalEditForm, totalAmount: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Party / Staff Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Sharma Builders or Rahul"
                    value={approvalEditForm.partyName}
                    onChange={(e) => setApprovalEditForm({ ...approvalEditForm, partyName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                </div>
              </div>
              {approvalEditError && (
                <p className="text-[11px] font-bold text-red-600">{approvalEditError}</p>
              )}
              <div className="pt-2 flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen("none")}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveApprovalEdit(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800 shadow-sm"
                >
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveApprovalEdit(true)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700 shadow-sm"
                >
                  Save &amp; Approve
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DETAILED HINGLISH USER GUIDE */}
      {modalOpen === "help_guide" && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-950 text-base flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-blue-600" />
                <span>Dammerz CRM — Complete Hinglish User Guide</span>
              </h3>
              <button onClick={() => setModalOpen("none")} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs text-slate-700 leading-relaxed">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <p className="font-bold text-slate-950 text-sm">1. Login aur Role Control (Owner vs. Staff)</p>
                <p className="mt-1">
                  • <b>Owner Login</b> (<span className="font-mono">owner@dammerz.in</span>): Full power hai — naye team logins banana (<b>Team Logins &amp; Access</b>), Business Profile edit karna (Owner password confirmation ke saath), aur har pending request ko <b>Edit / Approve / Decline</b> karna.<br />
                  • <b>Staff Logins</b> (Supervisor, Site Engineer, Project Manager, Manager): Ye log site updates, DPR, POS bills, aur AI chat entries bhej sakte hain, lekin <b>Approvals approve nahi kar sakte</b> aur <b>naye logins create nahi kar sakte</b>.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
                <p className="font-bold text-blue-950 text-sm">2. Service-Based vs. Product-Based Account</p>
                <p className="mt-1 text-blue-900">
                  • <b>Service-Based</b> (Contractors, Builders, Agencies): Isme <b>Projects &amp; Sites</b>, <b>Daily Progress (DPR)</b>, <b>Tenders &amp; EMD</b>, aur <b>Site Material</b> main focus hota hai.<br />
                  • <b>Product-Based</b> (Hardware Shops, Material Depots, Wholesalers): Isme <b>Shops &amp; Retail POS</b> (UPI/Cash thermal GST bill), <b>Warehouse Stock</b>, aur <b>Sales &amp; Restock POs</b> main focus hota hai.<br />
                  • Business Type onboarding ke time lock ho jata hai taaki data aur workflow hamesha clean rahe.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
                <p className="font-bold text-indigo-950 text-sm">3. Site Staff AI Chatbot &amp; Voice Note</p>
                <p className="mt-1 text-indigo-900">
                  • <b>AI Chat</b> mein aapka staff simple Hinglish ya English mein likh ya bol (<b>Voice Note</b> button) sakta hai:<br />
                  &nbsp;&nbsp;— <i>&quot;Aaj 200 bags UltraTech cement receive hua&quot;</i> (Inventory)<br />
                  &nbsp;&nbsp;— <i>&quot;Today 18 masons and 24 helpers present&quot;</i> (Attendance)<br />
                  &nbsp;&nbsp;— <i>&quot;Sold 50 bags cement to Sharma Builders for 22500&quot;</i> (Sales)<br />
                  &nbsp;&nbsp;— <i>&quot;Purchased 10 tons steel from Jindal for 620000&quot;</i> (Purchase)<br />
                  • Gemini AI isse automatically structured data bana kar <b>Owner Approval Queue</b> mein daal deta hai.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900 text-slate-200">
                <p className="font-bold text-white text-sm">4. Agentic AI Autopilot &amp; Owner Approval Queue</p>
                <p className="mt-1">
                  • Home screen par <b>Run Agentic Scan</b> dabane se AI aapke low-stock items, unpaid bills, aur site budget ko khud scan karke ready-made actions banata hai (jaise Restock PO ya Payment Follow-up).<br />
                  • <b>Owner Approval Queue</b> mein Owner kisi bhi request ko <b>Edit</b> (pencil icon) karke quantity/amount sudhaar sakta hai aur <b>Save &amp; Approve</b> kar sakta hai — approve hote hi data live database mein save ho jata hai.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <p className="font-bold text-emerald-950 text-sm">5. Staff Attendance Calendar &amp; Present-Basis Salary</p>
                <p className="mt-1 text-emerald-900">
                  • <b>Staff &amp; Labor</b> page par har worker ke saamne aaj ka <b>Present | Half | Absent</b> toggle hai.<br />
                  • Neeche <b>Monthly Attendance Calendar</b> mein kisi bhi date par click karke <b>P (Present)</b>, <b>H (Half Day = 0.5)</b>, ya <b>A (Absent)</b> mark karein.<br />
                  • Salary aur <b>Printable Payslip</b> automatically actual Present Days ke hisaab se calculate hoti hai!
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                <p className="font-bold text-amber-950 text-sm">6. Owner WhatsApp Control &amp; Multi-Device Sync</p>
                <p className="mt-1 text-amber-900">
                  • <b>WhatsApp AI Agent &amp; Setup</b> mein Owner apna WhatsApp number save karke direct WhatsApp ya Console Agent se sales, stock, aur approvals (<b>APPROVE ALL</b>, <b>APPROVE [ID]</b>) pooch aur control kar sakta hai.<br />
                  • Saara data Neon PostgreSQL se sync hota hai taaki phone aur laptop dono par live updates dikhein.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setModalOpen("none")}
                className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shadow-sm"
              >
                Samajh Aa Gaya (Close)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Floating Quick-Create Action Button (FAB) */}
      <button
        type="button"
        onClick={() =>
          setModalOpen(data.businessProfile?.accountType === "product_based" ? "pos_bill" : "sale")
        }
        title={data.businessProfile?.accountType === "product_based" ? "New POS Bill" : "New Sale"}
        className="md:hidden fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 z-40 w-12 h-12 rounded-2xl bg-slate-900 text-white shadow-xl border border-slate-700/60 flex items-center justify-center hover:bg-slate-800 active:scale-95 transition"
      >
        <Plus className="w-5 h-5" />
      </button>

      {/* Fixed Mobile App Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200/90 px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] flex items-center justify-around shadow-[0_-6px_24px_rgba(15,23,42,0.08)]">
        <button
          type="button"
          onClick={() => setActiveView("overview")}
          className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl text-[10px] font-bold transition active:scale-95 ${activeView === "overview" ? "text-white bg-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
            }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveView(data.businessProfile?.accountType === "product_based" ? "shops" : "sites")}
          className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl text-[10px] font-bold transition active:scale-95 ${activeView === "shops" || activeView === "sites" ? "text-white bg-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
            }`}
        >
          {data.businessProfile?.accountType === "product_based" ? (
            <Store className="w-4 h-4" />
          ) : (
            <HardHat className="w-4 h-4" />
          )}
          <span>{data.businessProfile?.accountType === "product_based" ? "Shops" : "Sites"}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveView("inventory")}
          className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl text-[10px] font-bold transition active:scale-95 ${activeView === "inventory" ? "text-white bg-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
            }`}
        >
          <Warehouse className="w-4 h-4" />
          <span>Stock</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveView("ai_chat")}
          className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl text-[10px] font-bold transition active:scale-95 ${activeView === "ai_chat" ? "text-white bg-indigo-600 shadow-xs" : "text-slate-500 hover:text-slate-900"
            }`}
        >
          <Bot className="w-4 h-4" />
          <span>AI Chat</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveView("approvals")}
          className={`relative flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-2xl text-[10px] font-bold transition active:scale-95 ${activeView === "approvals" ? "text-white bg-amber-600 shadow-xs" : "text-slate-500 hover:text-slate-900"
            }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Approvals</span>
          {pendingApprovalsCount > 0 && (
            <span className={`absolute top-0.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full text-[9px] flex items-center justify-center font-extrabold ${activeView === "approvals" ? "bg-white text-amber-700" : "bg-amber-600 text-white"
              }`}>
              {pendingApprovalsCount}
            </span>
          )}
        </button>
      </nav>
    </>
  );
};
