import React, { useState, useEffect } from 'react';
import {
  X,
  Users,
  ShieldCheck,
  BookOpen,
  UserPlus,
  Pencil,
  Power,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Lock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { erpService, formatUserRoleLabel } from '../services/erpStore';
import { StaffPermissionPolicy, UserAccount, UserRole } from '../types/erp';

interface UserAccessModalProps {
  isOpen: boolean;
  initialTab?: 'USERS' | 'PERMISSIONS' | 'GUIDE';
  onClose: () => void;
  onDataChanged: () => void;
}

export const UserAccessModal: React.FC<UserAccessModalProps> = ({
  isOpen,
  initialTab = 'USERS',
  onClose,
  onDataChanged,
}) => {
  const { language, currentUser, refreshAuth } = useApp();
  const [activeTab, setActiveTab] = useState<'USERS' | 'PERMISSIONS' | 'GUIDE'>(initialTab);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [policy, setPolicy] = useState<StaffPermissionPolicy>(() => erpService.getStaffPermissions());
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Add/Edit user form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('STAFF');
  const [jobTitle, setJobTitle] = useState('Kasir & Jasa Cuci');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setUsers(erpService.getUsers());
      setPolicy(erpService.getStaffPermissions());
      setFeedback(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const isOwner = currentUser?.role === 'OWNER';

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setUsername('');
    setPassword('');
    setRole('STAFF');
    setJobTitle('Kasir & Jasa Cuci');
  };

  const handleStartEdit = (u: UserAccount) => {
    setEditingId(u.id);
    setName(u.name);
    setUsername(u.username);
    setPassword('');
    setRole(u.role);
    setJobTitle(u.jobTitle);
    setFeedback(null);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      if (editingId) {
        const existing = users.find((u) => u.id === editingId);
        erpService.updateUser({
          id: editingId,
          name,
          username,
          password,
          role,
          jobTitle,
          isActive: existing ? existing.isActive : true,
        });
        setFeedback({
          type: 'success',
          text:
            language === 'id'
              ? `Akun "${name}" berhasil diperbarui.`
              : `Account "${name}" updated.`,
        });
      } else {
        erpService.createUser({
          name,
          username,
          password,
          role,
          jobTitle,
        });
        setFeedback({
          type: 'success',
          text:
            language === 'id'
              ? `Akun baru "${name}" berhasil ditambahkan dan siap dipakai login.`
              : `New account "${name}" created and ready to sign in.`,
        });
      }
      resetForm();
      setUsers(erpService.getUsers());
      refreshAuth();
      onDataChanged();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan pengguna.',
      });
    }
  };

  const handleToggleActive = (userId: string) => {
    setFeedback(null);
    try {
      const updated = erpService.toggleUserActive(userId);
      setUsers(erpService.getUsers());
      refreshAuth();
      onDataChanged();
      setFeedback({
        type: 'success',
        text:
          language === 'id'
            ? `Status "${updated.name}" diubah menjadi ${updated.isActive ? 'Aktif' : 'Nonaktif'}.`
            : `"${updated.name}" status changed to ${updated.isActive ? 'Active' : 'Inactive'}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengubah status pengguna.',
      });
    }
  };

  const handleDeleteUser = (userId: string) => {
    setFeedback(null);
    try {
      erpService.deleteUser(userId);
      if (editingId === userId) resetForm();
      setUsers(erpService.getUsers());
      refreshAuth();
      onDataChanged();
      setFeedback({
        type: 'success',
        text: language === 'id' ? 'Akun pengguna berhasil dihapus.' : 'User account deleted.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menghapus pengguna.',
      });
    }
  };

  const handleTogglePolicy = (key: keyof StaffPermissionPolicy) => {
    setFeedback(null);
    try {
      const updated = erpService.updateStaffPermissions({
        [key]: !policy[key],
      });
      setPolicy(updated);
      refreshAuth();
      onDataChanged();
      setFeedback({
        type: 'success',
        text:
          language === 'id'
            ? 'Pengaturan hak akses Karyawan berhasil diperbarui.'
            : 'Staff permission policy updated.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal memperbarui hak akses.',
      });
    }
  };

  const permissionItems: {
    key: keyof StaffPermissionPolicy;
    title: string;
    desc: string;
  }[] = [
    {
      key: 'allowStaffViewReports',
      title: language === 'id' ? 'Lihat Form Laporan Keuangan (Laba Rugi & Neraca)' : 'View Financial Reports (Income Statement & Balance Sheet)',
      desc:
        language === 'id'
          ? 'Jika nonaktif, tab Laporan Keuangan & analisis laba bersih hanya dapat dibuka Pemilik.'
          : 'When off, Financial Statements and net profit reports are restricted to Owner.',
    },
    {
      key: 'allowStaffExportExcel',
      title: language === 'id' ? 'Akses Fitur Extract ke Excel / CSV' : 'Access Extract to Excel / CSV Export',
      desc:
        language === 'id'
          ? 'Mengizinkan Karyawan mengekspor Buku Besar, Kartu Persediaan FIFO & rekap diskon ke Excel.'
          : 'Allows Staff to export General Ledger, FIFO Inventory cards & discount summaries.',
    },
    {
      key: 'allowStaffViewCOAReadOnly',
      title: language === 'id' ? 'Lihat Daftar Bagan Akun / COA (Mode Baca Saja)' : 'View Chart of Accounts / COA (Read-Only)',
      desc:
        language === 'id'
          ? 'Karyawan dapat melihat kode & saldo akun di COA, namun tambah/ubah/hapus akun tetap khusus Pemilik.'
          : 'Staff can view COA codes & balances; adding/editing/deleting accounts stays Owner-only.',
    },
    {
      key: 'allowStaffManageReceivableSensitive',
      title: language === 'id' ? 'Kelola CKP, Penghapusan & Pemulihan Piutang' : 'Manage Allowance (CKP), Write-offs & Recovery',
      desc:
        language === 'id'
          ? 'Penjualan kredit & pelunasan reguler selalu dibuka; izin ini khusus aksi CKP, hapus buku & analisis diskon.'
          : 'Credit sales & regular payments stay open; this controls CKP, write-offs & discount analyzer.',
    },
    {
      key: 'allowStaffManagePayablesAndBonds',
      title: language === 'id' ? 'Pelunasan Utang Pemasok & Beban Bunga/Obligasi' : 'Payable Settlement & Bonds/Interest Expenses',
      desc:
        language === 'id'
          ? 'Mengizinkan Karyawan melunasi faktur Utang Pemasok serta mencatat beban bunga/obligasi.'
          : 'Allows Staff to settle Supplier Payables and post bond/interest expenses.',
    },
    {
      key: 'allowStaffManageAssetsAndPayroll',
      title: language === 'id' ? 'Kelola Aset Tetap, Penyusutan & Beban Gaji' : 'Manage Fixed Assets, Depreciation & Payroll',
      desc:
        language === 'id'
          ? 'Membuka modul Aset Tetap & input beban Upah/Gaji Karyawan (6-1001).'
          : 'Unlocks Fixed Assets module and Payroll expense entry (6-1001).',
    },
    {
      key: 'allowStaffManageCapitalEquity',
      title: language === 'id' ? 'Kelola Modal, Saham & Pembagian Dividen' : 'Manage Capital, Shares & Dividends',
      desc:
        language === 'id'
          ? 'Membuka transaksi setoran modal pemilik, penerbitan saham, dan pencatatan dividen.'
          : 'Unlocks owner capital, share issuance, and dividend transactions.',
    },
    {
      key: 'allowStaffManualJournalAndVoid',
      title: language === 'id' ? 'Jurnal Manual, Koreksi/Void, Plafon Kas Kecil & Reset' : 'Manual Journal, Void/Adjust, Petty Cash Ceiling & Reset',
      desc:
        language === 'id'
          ? 'Membuka posting jurnal umum manual, hapus/koreksi transaksi, ubah plafon kas kecil, dan reset data.'
          : 'Unlocks manual journal posting, voiding/adjusting entries, petty cash policy & data reset.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-access-modal-title"
    >
      <div className="w-full max-w-4xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xl overflow-hidden my-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-950 text-white">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-red-400">
              {language === 'id' ? 'STEPLAB · Kontrol Akses Sistem' : 'STEPLAB · System Access Control'}
            </div>
            <h2 id="user-access-modal-title" className="font-display text-lg sm:text-xl font-black uppercase tracking-tight text-white mt-0.5">
              {language === 'id' ? 'Kelola Pengguna & Hak Akses Peran' : 'Manage Users & Role Permissions'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={language === 'id' ? 'Tutup' : 'Close'}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Sub-Navigation */}
        <div className="px-6 pt-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center gap-2 overflow-x-auto">
          {isOwner && (
            <>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('USERS');
                  setFeedback(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'USERS'
                    ? 'border-[#ED1C24] text-[#ED1C24] dark:text-red-400'
                    : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>{language === 'id' ? 'Daftar & Tambah Pengguna' : 'Users & Accounts'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('PERMISSIONS');
                  setFeedback(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'PERMISSIONS'
                    ? 'border-[#ED1C24] text-[#ED1C24] dark:text-red-400'
                    : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{language === 'id' ? 'Toggle Hak Akses Karyawan' : 'Staff Permission Toggles'}</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => {
              setActiveTab('GUIDE');
              setFeedback(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'GUIDE'
                ? 'border-[#ED1C24] text-[#ED1C24] dark:text-red-400'
                : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>{language === 'id' ? 'Panduan Pemakaian Singkat' : 'Quick Role Guide'}</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[72vh] overflow-y-auto space-y-5">
          {feedback && (
            <div
              className={`flex items-start gap-2 p-3 rounded-xl border text-xs ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {activeTab === 'USERS' && isOwner && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* User List */}
              <div className="lg:col-span-7 space-y-2.5">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {language === 'id' ? 'Akun Terdaftar di Sistem' : 'Registered Accounts'} ({users.length})
                </div>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  {users.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    return (
                      <div
                        key={u.id}
                        className="p-3.5 bg-white dark:bg-slate-900 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {u.name}
                            <span
                              className={`ml-1.5 font-semibold ${
                                u.role === 'OWNER'
                                  ? 'text-[#ED1C24] dark:text-red-400'
                                  : u.role === 'TREASURER'
                                  ? 'text-blue-700 dark:text-blue-400'
                                  : u.role === 'BUYER'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              · {formatUserRoleLabel(u.role, language)}
                            </span>
                            {isSelf && (
                              <span className="ml-1.5 text-slate-500 dark:text-slate-400 font-normal">
                                ({language === 'id' ? 'Sedang Aktif' : 'Active'})
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            {u.jobTitle} · <span className="font-mono">{u.username}</span> ·{' '}
                            <span className={u.isActive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                              {u.isActive ? (language === 'id' ? 'Aktif' : 'Active') : language === 'id' ? 'Nonaktif' : 'Inactive'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartEdit(u)}
                            title={language === 'id' ? 'Ubah Akun' : 'Edit Account'}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => handleToggleActive(u.id)}
                            title={u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          {!u.isSystemDefault && (
                            <button
                              type="button"
                              disabled={isSelf}
                              onClick={() => handleDeleteUser(u.id)}
                              title={language === 'id' ? 'Hapus Akun' : 'Delete Account'}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Add / Edit Form */}
              <form
                onSubmit={handleSaveUser}
                className="lg:col-span-5 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                    <UserPlus className="w-4 h-4 text-[#ED1C24] dark:text-red-400" />
                    <span>
                      {editingId
                        ? language === 'id'
                          ? 'Ubah Akun Pengguna'
                          : 'Edit User Account'
                        : language === 'id'
                        ? 'Tambah Akun Baru'
                        : 'Add New Account'}
                    </span>
                  </div>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetForm}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {language === 'id' ? 'Batal Edit' : 'Cancel'}
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {language === 'id' ? 'Nama Lengkap' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="cth. Budi Santoso"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Username / Email
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="budi@steplab.id"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      Password / PIN
                    </label>
                    <input
                      type="password"
                      required={!editingId}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        editingId
                          ? language === 'id'
                            ? 'Kosongkan jika tetap'
                            : 'Leave blank to keep'
                          : 'min. 4 karakter'
                      }
                      className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                      {language === 'id' ? 'Peran' : 'Role'}
                    </label>
                    <select
                      value={role}
                      onChange={(e) => {
                        const nextRole = e.target.value as UserRole;
                        setRole(nextRole);
                        if (!editingId) {
                          setJobTitle(
                            nextRole === 'BUYER'
                              ? 'Pembeli Eksternal'
                              : nextRole === 'TREASURER'
                              ? 'Bendahara Keuangan'
                              : nextRole === 'OWNER'
                              ? 'Pemilik Usaha'
                              : 'Kasir & Jasa Cuci'
                          );
                        }
                      }}
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      <option value="STAFF">{language === 'id' ? 'Karyawan / Kasir' : 'Staff / Cashier'}</option>
                      <option value="TREASURER">{language === 'id' ? 'Bendahara' : 'Treasurer'}</option>
                      <option value="OWNER">{language === 'id' ? 'Pemilik' : 'Owner'}</option>
                      <option value="BUYER">{language === 'id' ? 'Pembeli Eksternal' : 'External Buyer'}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    {language === 'id' ? 'Jabatan / Bagian' : 'Job Title'}
                  </label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="Kasir & Workshop Cuci"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2 text-xs font-bold text-white bg-[#ED1C24] hover:bg-[#C81018] rounded-lg transition-colors cursor-pointer"
                >
                  {editingId
                    ? language === 'id'
                      ? 'Simpan Perubahan Akun'
                      : 'Save Account Changes'
                    : language === 'id'
                    ? 'Tambah Pengguna Baru'
                    : 'Create User Account'}
                </button>
              </form>
            </div>
          )}

          {activeTab === 'PERMISSIONS' && isOwner && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <span>
                  {language === 'id'
                    ? 'Secara bawaan, Karyawan hanya dapat melakukan transaksi POS, Jasa Cuci, Restock FIFO, Pelunasan Piutang reguler, dan Voucher Kas Kecil rutin. Pengelolaan struktur Bagan Akun (COA) dan Kelola Pengguna selalu eksklusif untuk Pemilik.'
                    : 'By default, Staff can operate POS, Shoe Care, FIFO Restock, regular AR collections, and routine Petty Cash. COA structure edits and User Management always remain exclusive to Owner.'}
                </span>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {permissionItems.map((item) => {
                  const enabled = policy[item.key];
                  return (
                    <div
                      key={item.key}
                      className="p-4 bg-white dark:bg-slate-900 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                          {item.desc}
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        onClick={() => handleTogglePolicy(item.key)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                          enabled ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                            enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'GUIDE' && (
            currentUser?.role === 'BUYER' ? (
              <div className="space-y-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white">
                    1. {language === 'id' ? 'Jelajahi Katalog & Asisten Toko AI' : 'Browse Catalog & AI Store Assistant'}
                  </div>
                  <p>
                    {language === 'id'
                      ? 'Gunakan menu Katalog & Belanja untuk melihat sepatu, suku cadang outsole, dan layanan perawatan sepatu beserta ketersediaan stok secara langsung. Anda juga dapat bertanya kepada Asisten Toko AI untuk rekomendasi ukuran atau layanan cuci yang tepat.'
                      : 'Use the Catalog & Shop tab to browse sneakers, outsole parts, and shoe care services with live stock availability. You can also ask the AI Store Assistant for sizing or treatment recommendations.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white">
                    2. {language === 'id' ? 'Keranjang Belanja & Checkout Instan' : 'Shopping Cart & Instant Checkout'}
                  </div>
                  <p>
                    {language === 'id'
                      ? 'Tambahkan produk atau jasa ke Keranjang, sesuaikan jumlah pesanan, lalu pilih metode pembayaran Transfer / QRIS atau Tunai / COD. Pesanan langsung memotong stok resmi toko dan menerbitkan Nota Pembelian Resmi.'
                      : 'Add products or services to your Cart, adjust quantities, and choose Bank Transfer / QRIS or Cash / COD. Confirmed orders update official store inventory immediately and issue an official receipt.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white">
                    3. {language === 'id' ? 'Pantau Riwayat & Nota Pesanan Saya' : 'Track My Order History & Receipts'}
                  </div>
                  <p>
                    {language === 'id'
                      ? 'Buka tab Riwayat Pesanan Saya kapan saja untuk meninjau seluruh transaksi yang terhubung dengan akun Anda, memfilter nomor pesanan, serta mencetak ulang nota pembelian.'
                      : 'Open My Orders anytime to review transactions linked to your account, search order numbers, and print purchase receipts.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white">
                    1. {language === 'id' ? 'Pembagian Tanggung Jawab Peran' : 'Role Boundaries & External Buyers'}
                  </div>
                  <p>
                    {language === 'id'
                      ? 'Pembeli Eksternal (daftar mandiri atau dibuat Pemilik) hanya mengakses Katalog, Asisten AI, Checkout, dan Riwayat Pesanan pribadinya. Karyawan / Kasir melayani POS, jasa cuci, restock FIFO, dan kas kecil rutin. Bendahara menyetujui pengisian kas kecil dan mengelola laporan keuangan. Pemilik memegang kendali penuh atas COA, Ekuitas/Dividen, dan Kelola Pengguna.'
                      : 'External Buyers only access the Catalog, AI Assistant, Checkout, and their own Order History. Staff/Cashiers handle POS, shoe care, FIFO restock, and routine petty cash. Treasurers approve petty cash requests and manage reports. Owners hold full control over COA, Equity/Dividends, and User Management.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white">
                    2. {language === 'id' ? 'Jejak Penginput di Form Konfirmasi, Jurnal & Excel' : 'Creator Audit Trail in Forms, Journals & Excel'}
                  </div>
                  <p>
                    {language === 'id'
                      ? 'Setiap Form Konfirmasi Pra-Posting menampilkan identitas "Penginput / Pembuat Transaksi" (Nama & Peran) sebelum jurnal diposting. Pesanan dari Pembeli Eksternal juga otomatis tercatat pada Sales Order, stok FIFO, dan Jurnal Umum dengan peran Pembeli.'
                      : 'Every Pre-Posting Confirmation Form displays the active Creator (Name & Role) prior to posting. External Buyer checkouts automatically post to Sales Orders, FIFO inventory, and the General Journal with the Buyer role.'}
                  </p>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
                  <div className="font-bold text-slate-900 dark:text-white">
                    3. {language === 'id' ? 'Fleksibilitas Toggle Izin oleh Pemilik' : 'Flexible Owner Permission Toggles'}
                  </div>
                  <p>
                    {language === 'id'
                      ? 'Jika suatu saat karyawan senior dipercaya melihat Laporan Keuangan atau melakukan Extract Excel / Pelunasan Utang Pemasok, Pemilik cukup mengaktifkan toggle pada tab "Toggle Hak Akses Karyawan" tanpa perlu mengubah kode.'
                      : 'Whenever a senior staff member needs access to Reports, Excel Export, or Supplier Payables, the Owner can enable the corresponding toggle under Staff Permission Toggles immediately.'}
                  </p>
                </div>
              </div>
            )
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-neutral-200 dark:border-neutral-800 bg-[#F5F5F7] dark:bg-neutral-800/40 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-white bg-neutral-950 hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200 rounded-lg transition-colors cursor-pointer"
          >
            {language === 'id' ? 'Selesai & Tutup' : 'Done & Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
