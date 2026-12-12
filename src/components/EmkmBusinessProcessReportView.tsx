import React from 'react';
import {
  FileText,
  Printer,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  Building2,
  ShieldCheck,
  ListChecks,
  ShoppingBag,
  ShoppingCart,
  BarChart3,
  Users,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import {
  EmkmBusinessProcessReportDataset,
  EmkmEventLedgerAccountBlock,
  EmkmProcessedEvent,
  EmkmStatementNoteLine,
  EmkmSubsystemSection,
} from '../types/erp';
import { catalogImages } from '../assets/catalogImages';
import { downloadEmkmBusinessProcessWordDoc } from '../utils/wordReportExporter';

interface EmkmBusinessProcessReportViewProps {
  dataset: EmkmBusinessProcessReportDataset;
  language: 'id' | 'en';
  formatCurrency: (val: number) => string;
}

const AUTHOR_PHOTO_MAP: Record<'owner' | 'treasurer' | 'cashier' | 'warehouse', string> = {
  owner: catalogImages.oxford,
  treasurer: catalogImages.court,
  cashier: catalogImages.running,
  warehouse: catalogImages.sandals,
};

export const EmkmBusinessProcessReportView: React.FC<EmkmBusinessProcessReportViewProps> = ({
  dataset,
  language,
  formatCurrency,
}) => {
  const [isExportingWord, setIsExportingWord] = React.useState(false);
  const [showPerEventLedgers, setShowPerEventLedgers] = React.useState(true);
  const [activeJumpId, setActiveJumpId] = React.useState<string>('sec-cover');
  const [feedback, setFeedback] = React.useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const jumpToSection = (sectionId: string) => {
    setActiveJumpId(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleExportWord = async () => {
    try {
      setIsExportingWord(true);
      setFeedback(null);
      const res = await downloadEmkmBusinessProcessWordDoc(dataset, language);
      setFeedback({
        type: 'success',
        text:
          language === 'id'
            ? `Dokumen Word "${res.filename}" berhasil diunduh lengkap (Sampul, Profil, Kebijakan, Bagan Akun, Seluruh Event & Buku Besar Pembelian/Penjualan/Pelaporan, Laporan Keuangan 2 Sisi, CALK, dan Profil Penyusun).`
            : `Word document "${res.filename}" downloaded with all EMKM sections.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : language === 'id'
            ? 'Gagal mengekspor dokumen Word (.doc).'
            : 'Failed to export Word (.doc) document.',
      });
    } finally {
      setIsExportingWord(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const renderLedgerBlocks = (
    title: string,
    blocks: EmkmEventLedgerAccountBlock[]
  ) => {
    if (!blocks.length) {
      return (
        <p className="text-[11px] italic text-slate-500 dark:text-slate-400">
          {language === 'id' ? 'Tidak ada mutasi akun pada sisi ini.' : 'No account mutations on this side.'}
        </p>
      );
    }

    return (
      <div className="space-y-3">
        {blocks.map((block) => (
          <div
            key={`${block.side}-${block.accountCode}`}
            className="border border-slate-200 dark:border-[#334155] rounded-lg overflow-hidden bg-white dark:bg-[#0F172A] avoid-page-break"
          >
            <div className="px-3 py-1.5 bg-slate-100 dark:bg-[#1E293B] border-b border-slate-200 dark:border-[#334155] flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-slate-800 dark:text-[#F1F5F9]">
                {title}:{' '}
                <span className="font-mono text-[#1E3A8A] dark:text-[#93C5FD]">
                  {block.accountCode}
                </span>{' '}
                &mdash; {block.accountName}
              </span>
              <span className="font-mono font-bold text-slate-900 dark:text-[#34D399]">
                {language === 'id' ? 'Saldo Akhir (RB):' : 'Ending RB:'}{' '}
                {formatCurrency(block.endingBalance)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-[#2B579A] text-white">
                    <th className="py-1.5 px-2 text-center font-semibold border-r border-blue-800">Kode</th>
                    <th className="py-1.5 px-2 text-center font-semibold border-r border-blue-800">Tanggal</th>
                    <th className="py-1.5 px-2 text-left font-semibold border-r border-blue-800">Keterangan</th>
                    <th className="py-1.5 px-2 text-right font-semibold border-r border-blue-800">DR</th>
                    <th className="py-1.5 px-2 text-right font-semibold border-r border-blue-800">CR</th>
                    <th className="py-1.5 px-2 text-right font-semibold">RB</th>
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, idx) => (
                    <tr
                      key={`${row.kode}-${idx}`}
                      className={`border-t border-slate-200 dark:border-[#334155] ${
                        row.isCurrentEvent
                          ? 'bg-amber-50/90 dark:bg-amber-950/30 font-semibold'
                          : idx % 2 === 1
                          ? 'bg-slate-50/70 dark:bg-[#111827]/70'
                          : ''
                      }`}
                    >
                      <td className="py-1.5 px-2 font-mono text-center text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {row.kode}
                      </td>
                      <td className="py-1.5 px-2 font-mono text-center text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {row.tanggal}
                      </td>
                      <td className="py-1.5 px-2 text-slate-800 dark:text-slate-200">
                        {row.memo}
                      </td>
                      <td className="py-1.5 px-2 font-mono text-right text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {row.dr ? formatCurrency(row.dr) : '-'}
                      </td>
                      <td className="py-1.5 px-2 font-mono text-right text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {row.cr ? formatCurrency(row.cr) : '-'}
                      </td>
                      <td className="py-1.5 px-2 font-mono text-right font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatCurrency(row.rb)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderProcessedEvents = (events: EmkmProcessedEvent[]) => {
    if (!events.length) {
      return (
        <div className="p-4 border border-dashed border-slate-300 dark:border-[#334155] rounded-xl text-xs text-slate-500 dark:text-slate-400">
          {language === 'id'
            ? 'Belum ada event jurnal yang tercatat pada subsistem ini.'
            : 'No posted events in this subsystem yet.'}
        </div>
      );
    }

    return (
      <div className="space-y-5">
        {events.map((ev) => {
          const totalDr = ev.journalRows.reduce((sum, r) => sum + (r.dr || 0), 0);
          const totalCr = ev.journalRows.reduce((sum, r) => sum + (r.cr || 0), 0);
          const isBalanced = Math.abs(totalDr - totalCr) < 1;

          return (
            <div
              key={ev.journalId}
              className="border border-slate-300 dark:border-[#334155] rounded-xl overflow-hidden bg-white dark:bg-[#0F172A] shadow-xs avoid-page-break"
            >
              <div className="px-4 py-2.5 bg-blue-50/80 dark:bg-[#1E293B] border-b border-blue-200 dark:border-[#334155] flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
                  Event #{ev.eventNumber} &bull;{' '}
                  <span className="font-mono">{ev.refNo}</span> &bull; {ev.title}
                </div>
                <div className="text-xs font-mono font-bold text-slate-800 dark:text-[#F1F5F9]">
                  {ev.formattedDate} &bull; {formatCurrency(ev.amount)}
                </div>
              </div>

              <div className="p-4 space-y-4">
                {ev.memo && (
                  <p className="text-xs text-slate-600 dark:text-[#CBD5E1] italic">
                    {ev.memo}
                  </p>
                )}

                <div>
                  <h5 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-[#E2E8F0] mb-1.5">
                    {language === 'id' ? 'Jurnal Pemrosesan Event' : 'Event Processing Journal'}
                  </h5>
                  <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-lg">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="bg-[#2B579A] text-white">
                          <th className="py-1.5 px-2.5 text-center font-semibold border-r border-blue-800">Kode</th>
                          <th className="py-1.5 px-2.5 text-center font-semibold border-r border-blue-800">Tanggal</th>
                          <th className="py-1.5 px-2.5 text-left font-semibold border-r border-blue-800">Account</th>
                          <th className="py-1.5 px-2.5 text-right font-semibold border-r border-blue-800">DR</th>
                          <th className="py-1.5 px-2.5 text-right font-semibold border-r border-blue-800">CR</th>
                          <th className="py-1.5 px-2.5 text-center font-semibold border-r border-blue-800">PR</th>
                          <th className="py-1.5 px-2.5 text-center font-semibold">Check</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ev.journalRows.map((jr, idx) => (
                          <tr
                            key={`${jr.kode}-${idx}`}
                            className={`border-t border-slate-200 dark:border-[#334155] ${
                              idx % 2 === 1 ? 'bg-slate-50/70 dark:bg-[#111827]/70' : ''
                            }`}
                          >
                            <td className="py-1.5 px-2.5 font-mono text-center whitespace-nowrap text-slate-700 dark:text-slate-300">
                              {jr.kode}
                            </td>
                            <td className="py-1.5 px-2.5 font-mono text-center whitespace-nowrap text-slate-700 dark:text-slate-300">
                              {jr.tanggal}
                            </td>
                            <td
                              className={`py-1.5 px-2.5 text-slate-900 dark:text-[#F1F5F9] ${
                                jr.isCredit ? 'pl-7 text-slate-700 dark:text-slate-300' : 'font-semibold'
                              }`}
                            >
                              {jr.accountName}
                            </td>
                            <td className="py-1.5 px-2.5 font-mono text-right whitespace-nowrap text-slate-900 dark:text-[#F1F5F9]">
                              {jr.dr ? formatCurrency(jr.dr) : '-'}
                            </td>
                            <td className="py-1.5 px-2.5 font-mono text-right whitespace-nowrap text-slate-900 dark:text-[#F1F5F9]">
                              {jr.cr ? formatCurrency(jr.cr) : '-'}
                            </td>
                            <td className="py-1.5 px-2.5 font-mono text-center text-slate-600 dark:text-slate-400">
                              {jr.pr}
                            </td>
                            <td className="py-1.5 px-2.5 text-center font-semibold text-emerald-700 dark:text-[#34D399]">
                              {jr.check}
                            </td>
                          </tr>
                        ))}
                        <tr className="bg-slate-100 dark:bg-[#1E293B] border-t-2 border-slate-300 dark:border-[#475569] font-bold">
                          <td colSpan={3} className="py-1.5 px-2.5 text-right text-slate-800 dark:text-white">
                            {language === 'id' ? 'Total Jurnal' : 'Journal Total'}
                          </td>
                          <td className="py-1.5 px-2.5 font-mono text-right text-slate-900 dark:text-white">
                            {formatCurrency(totalDr)}
                          </td>
                          <td className="py-1.5 px-2.5 font-mono text-right text-slate-900 dark:text-white">
                            {formatCurrency(totalCr)}
                          </td>
                          <td
                            colSpan={2}
                            className={`py-1.5 px-2.5 text-center text-[11px] ${
                              isBalanced
                                ? 'text-emerald-700 dark:text-[#34D399]'
                                : 'text-rose-700 dark:text-[#F87171]'
                            }`}
                          >
                            {isBalanced ? 'SEIMBANG' : 'SELISIH'}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {showPerEventLedgers && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
                    <div>
                      <h6 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-[#CBD5E1] mb-1.5">
                        {language === 'id' ? 'Buku Besar Debit (Saldo Berjalan)' : 'Debit General Ledger'}
                      </h6>
                      {renderLedgerBlocks(
                        language === 'id' ? 'Debit' : 'Debit',
                        ev.debitLedgers
                      )}
                    </div>
                    <div>
                      <h6 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-[#CBD5E1] mb-1.5">
                        {language === 'id' ? 'Buku Besar Kredit (Saldo Berjalan)' : 'Credit General Ledger'}
                      </h6>
                      {renderLedgerBlocks(
                        language === 'id' ? 'Kredit' : 'Credit',
                        ev.creditLedgers
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderSubsystemSection = (
    domId: string,
    chapterNo: string,
    sub: EmkmSubsystemSection,
    icon: React.ReactNode
  ) => (
    <section
      id={domId}
      className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 print-page-break"
    >
      <div className="pb-3 border-b-2 border-[#1E3A8A] dark:border-[#60A5FA] flex items-center justify-between gap-3">
        <h2 className="font-display text-xl sm:text-2xl font-black uppercase tracking-tight text-[#1E3A8A] dark:text-[#93C5FD] flex items-center gap-2.5">
          {icon}
          <span>
            {chapterNo}. {sub.title}
          </span>
        </h2>
        <span className="font-mono text-xs font-bold text-slate-500 dark:text-[#CBD5E1]">
          {sub.processedEvents.length} {language === 'id' ? 'Event Jurnal' : 'Journal Events'}
        </span>
      </div>

      {/* A. Use Case & Deskripsi Proses */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
          A. {language === 'id' ? 'Use Case & Deskripsi Proses Bisnis' : 'Use Case & Process Description'}
        </h3>
        <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-slate-700 dark:text-[#E2E8F0]">
          {sub.useCaseAndProcess.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {item}
            </li>
          ))}
        </ul>
      </div>

      {/* B. Formulir & Laporan */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
          B. {language === 'id' ? 'Formulir, Dokumen & Laporan' : 'Forms & Reports'}
        </h3>
        <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-xl">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#2B579A] text-white">
                <th className="py-2 px-3 text-center w-12">No.</th>
                <th className="py-2 px-3 text-left w-1/3">
                  {language === 'id' ? 'Nama Form / Laporan' : 'Form / Report'}
                </th>
                <th className="py-2 px-3 text-left">
                  {language === 'id' ? 'Peran Pengendalian' : 'Control Role'}
                </th>
              </tr>
            </thead>
            <tbody>
              {sub.formsAndReports.map((f, idx) => (
                <tr
                  key={f.name}
                  className={`border-t border-slate-200 dark:border-[#334155] ${
                    idx % 2 === 1 ? 'bg-slate-50 dark:bg-[#111827]/70' : ''
                  }`}
                >
                  <td className="py-2 px-3 text-center font-mono text-slate-600 dark:text-slate-400">
                    {idx + 1}
                  </td>
                  <td className="py-2 px-3 font-semibold text-slate-900 dark:text-[#F1F5F9]">
                    {f.name}
                  </td>
                  <td className="py-2 px-3 text-slate-700 dark:text-[#CBD5E1]">{f.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* C. Jurnal Standar & D. Penyimpanan Data */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
            C. {language === 'id' ? 'Jurnal Standar / Khusus' : 'Standard / Special Journals'}
          </h3>
          <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-xl">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#2B579A] text-white">
                  <th className="py-2 px-3 text-center">Kode</th>
                  <th className="py-2 px-3 text-left">Skenario</th>
                  <th className="py-2 px-3 text-left">Pola Ayat Jurnal</th>
                </tr>
              </thead>
              <tbody>
                {sub.standardJournals.map((j, idx) => (
                  <tr
                    key={j.code}
                    className={`border-t border-slate-200 dark:border-[#334155] ${
                      idx % 2 === 1 ? 'bg-slate-50 dark:bg-[#111827]/70' : ''
                    }`}
                  >
                    <td className="py-2 px-3 font-mono text-center font-bold text-[#1E3A8A] dark:text-[#93C5FD] whitespace-nowrap">
                      {j.code}
                    </td>
                    <td className="py-2 px-3 font-semibold text-slate-900 dark:text-[#F1F5F9]">
                      {j.name}
                    </td>
                    <td className="py-2 px-3 text-slate-700 dark:text-[#CBD5E1]">{j.pattern}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
            D. {language === 'id' ? 'Penyimpanan Data Sistem' : 'System Data Storage'}
          </h3>
          <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-xl">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#2B579A] text-white">
                  <th className="py-2 px-3 text-left">Entitas Data</th>
                  <th className="py-2 px-3 text-center">Record</th>
                  <th className="py-2 px-3 text-left">Fungsi</th>
                </tr>
              </thead>
              <tbody>
                {sub.dataStorage.map((st, idx) => (
                  <tr
                    key={st.storeName}
                    className={`border-t border-slate-200 dark:border-[#334155] ${
                      idx % 2 === 1 ? 'bg-slate-50 dark:bg-[#111827]/70' : ''
                    }`}
                  >
                    <td className="py-2 px-3 font-semibold text-slate-900 dark:text-[#F1F5F9]">
                      {st.storeName}
                    </td>
                    <td className="py-2 px-3 font-mono text-center font-bold text-slate-900 dark:text-[#34D399]">
                      {st.recordCount}
                    </td>
                    <td className="py-2 px-3 text-slate-700 dark:text-[#CBD5E1]">
                      {st.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* E. Tabel Event Subsistem */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
          E. {language === 'id' ? 'Tabel Daftar Event Transaksi' : 'Subsystem Transaction Events Table'}
        </h3>
        <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-xl">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#2B579A] text-white">
                <th className="py-2 px-3 text-center w-12">No.</th>
                <th className="py-2 px-3 text-center">Tanggal</th>
                <th className="py-2 px-3 text-center">No. Bukti</th>
                <th className="py-2 px-3 text-left">Event / Kejadian</th>
                <th className="py-2 px-3 text-left">Kategori</th>
                <th className="py-2 px-3 text-right">Nominal (Rp)</th>
              </tr>
            </thead>
            <tbody>
              {sub.events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-4 px-3 text-center text-slate-500 italic">
                    {language === 'id' ? 'Belum ada event transaksi.' : 'No events recorded.'}
                  </td>
                </tr>
              ) : (
                sub.events.map((ev, idx) => (
                  <tr
                    key={ev.id}
                    className={`border-t border-slate-200 dark:border-[#334155] ${
                      idx % 2 === 1 ? 'bg-slate-50 dark:bg-[#111827]/70' : ''
                    }`}
                  >
                    <td className="py-2 px-3 text-center font-mono text-slate-600 dark:text-slate-400">
                      {ev.no}
                    </td>
                    <td className="py-2 px-3 font-mono text-center whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {ev.formattedDate}
                    </td>
                    <td className="py-2 px-3 font-mono text-center whitespace-nowrap text-slate-700 dark:text-slate-300">
                      {ev.refNo}
                    </td>
                    <td className="py-2 px-3 text-slate-900 dark:text-[#F1F5F9]">
                      {ev.eventDescription}
                    </td>
                    <td className="py-2 px-3 text-slate-600 dark:text-[#CBD5E1]">
                      {ev.categoryLabel}
                    </td>
                    <td className="py-2 px-3 font-mono text-right font-bold whitespace-nowrap text-slate-900 dark:text-white">
                      {formatCurrency(ev.amount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* F. Pemrosesan Event (Jurnal + Buku Besar) */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
          F.{' '}
          {language === 'id'
            ? 'Pemrosesan Event: Jurnal & Buku Besar (Running Balance)'
            : 'Event Processing: Journals & Running-Balance General Ledger'}
        </h3>
        {renderProcessedEvents(sub.processedEvents)}
      </div>
    </section>
  );

  const renderStatementNoteTable = (
    title: string,
    lines: EmkmStatementNoteLine[]
  ) => (
    <div className="space-y-2 avoid-page-break">
      <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">{title}</h3>
      <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-xl">
        <table className="w-full text-xs border-collapse">
          <thead>
            <tr className="bg-[#2B579A] text-white">
              <th className="py-2 px-3 text-left">
                {language === 'id' ? 'Pos / Nama Akun' : 'Account Item'}
              </th>
              <th className="py-2 px-3 text-right">
                {language === 'id' ? 'Nominal (Rp)' : 'Amount'}
              </th>
              <th className="py-2 px-3 text-center w-20">Note</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((line, idx) =>
              line.isSectionHeader ? (
                <tr
                  key={`${line.label}-${idx}`}
                  className="bg-blue-50 dark:bg-[#1E293B] border-t border-slate-200 dark:border-[#334155]"
                >
                  <td
                    colSpan={3}
                    className="py-2 px-3 font-bold text-[#1E3A8A] dark:text-[#93C5FD]"
                  >
                    {line.label}
                  </td>
                </tr>
              ) : (
                <tr
                  key={`${line.label}-${idx}`}
                  className={`border-t border-slate-200 dark:border-[#334155] ${
                    line.isTotal
                      ? 'bg-slate-100 dark:bg-[#1E293B] font-bold'
                      : idx % 2 === 1
                      ? 'bg-slate-50/70 dark:bg-[#111827]/70'
                      : ''
                  }`}
                >
                  <td className="py-2 px-3 text-slate-900 dark:text-[#F1F5F9]">
                    {line.code ? (
                      <>
                        <span className="font-mono text-slate-500 dark:text-slate-400 mr-1.5">
                          {line.code}
                        </span>
                        {line.label}
                      </>
                    ) : (
                      line.label
                    )}
                  </td>
                  <td className="py-2 px-3 font-mono text-right whitespace-nowrap text-slate-900 dark:text-white">
                    {formatCurrency(line.amount)}
                  </td>
                  <td className="py-2 px-3 font-mono text-center text-[#1E3A8A] dark:text-[#93C5FD] font-semibold">
                    {line.noteRef || '-'}
                  </td>
                </tr>
              )
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const maxBalanceRows = Math.max(
    dataset.balanceLeftAssets.length,
    dataset.balanceRightLiabilitiesEquity.length
  );

  return (
    <div className="space-y-6">
      {/* Top Interactive Controls Bar (Hidden in Print) */}
      <div className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2.5">
          <label
            htmlFor="emkm-jump-select"
            className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#CBD5E1]"
          >
            {language === 'id' ? 'Navigasi Bab:' : 'Jump to Chapter:'}
          </label>
          <select
            id="emkm-jump-select"
            value={activeJumpId}
            onChange={(e) => jumpToSection(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold bg-slate-50 dark:bg-[#111827] text-slate-900 dark:text-[#F1F5F9] border border-slate-200 dark:border-[#334155] rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {dataset.toc.map((item) => (
              <option key={item.id} value={item.id}>
                {item.sectionNo} &mdash; {item.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowPerEventLedgers((v) => !v)}
            className="px-3 py-1.5 text-xs font-semibold bg-slate-100 dark:bg-[#1E293B] text-slate-700 dark:text-[#E2E8F0] border border-slate-200 dark:border-[#334155] rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            {showPerEventLedgers ? (
              <Eye className="w-3.5 h-3.5 text-blue-600 dark:text-[#93C5FD]" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
            )}
            <span>
              {showPerEventLedgers
                ? language === 'id'
                  ? 'Buku Besar per Event: Tampil'
                  : 'Event Ledgers: Shown'
                : language === 'id'
                ? 'Buku Besar per Event: Ringkas'
                : 'Event Ledgers: Collapsed'}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportWord}
            disabled={isExportingWord}
            className="px-3.5 py-1.5 text-xs font-bold bg-[#1E3A8A] hover:bg-[#172554] disabled:opacity-50 text-white rounded-lg inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>
              {isExportingWord
                ? language === 'id'
                  ? 'Menyusun Dokumen Word...'
                  : 'Generating Word...'
                : language === 'id'
                ? 'Ekspor Word (.doc)'
                : 'Export Word (.doc)'}
            </span>
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="px-3.5 py-1.5 text-xs font-bold bg-[#ED1C24] hover:bg-[#C81018] text-white rounded-lg inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{language === 'id' ? 'Cetak PDF Rapi' : 'Print Clean PDF'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 no-print ${
            feedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-[#0F172A] border-emerald-200 dark:border-[#334155] text-emerald-800 dark:text-[#34D399]'
              : 'bg-rose-50 dark:bg-[#0F172A] border-rose-200 dark:border-[#334155] text-rose-800 dark:text-[#F87171]'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 1. HALAMAN SAMPUL (COVER PAGE 1-2) */}
      <section
        id="sec-cover"
        className="bg-white dark:bg-[#0F172A] border-2 border-[#1E3A8A] dark:border-[#334155] rounded-2xl overflow-hidden shadow-sm print-page-break"
      >
        <div className="bg-[#1E3A8A] text-white px-6 py-5 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-blue-200">
            {dataset.cover.programTitle}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-black uppercase tracking-tight mt-1">
            {language === 'id'
              ? 'LAPORAN PROSES BISNIS DAN AKUNTANSI EMKM'
              : 'SME BUSINESS PROCESS AND ACCOUNTING REPORT'}
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 italic mt-1">
            {dataset.cover.tagline}
          </p>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5">
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-[#334155] aspect-[4/3] bg-slate-100 dark:bg-[#111827]">
                <img
                  src={catalogImages.sneakers}
                  alt="STEPLAB Flagship Footwear Store"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="lg:col-span-7 space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#ED1C24]">
                  {language === 'id' ? 'Entitas Pelapor' : 'Reporting Entity'}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight mt-0.5">
                  {dataset.cover.entityName}
                </h2>
              </div>

              <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-xl">
                <table className="w-full text-xs border-collapse">
                  <tbody>
                    <tr className="border-b border-slate-200 dark:border-[#334155]">
                      <td className="py-2 px-3 font-bold bg-slate-50 dark:bg-[#111827] w-1/3 text-slate-700 dark:text-[#CBD5E1]">
                        {language === 'id' ? 'Bidang Usaha' : 'Business Fields'}
                      </td>
                      <td className="py-2 px-3 text-slate-900 dark:text-[#F1F5F9]">
                        {dataset.cover.businessFields.join(' • ')}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200 dark:border-[#334155]">
                      <td className="py-2 px-3 font-bold bg-slate-50 dark:bg-[#111827] text-slate-700 dark:text-[#CBD5E1]">
                        {language === 'id' ? 'Kantor Pusat' : 'Head Office'}
                      </td>
                      <td className="py-2 px-3 text-slate-900 dark:text-[#F1F5F9]">
                        {dataset.cover.headOffice}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200 dark:border-[#334155]">
                      <td className="py-2 px-3 font-bold bg-slate-50 dark:bg-[#111827] text-slate-700 dark:text-[#CBD5E1]">
                        {language === 'id' ? 'Periode Pelaporan' : 'Period'}
                      </td>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900 dark:text-[#F1F5F9]">
                        {dataset.cover.periodLabel}
                      </td>
                    </tr>
                    <tr className="border-b border-slate-200 dark:border-[#334155]">
                      <td className="py-2 px-3 font-bold bg-slate-50 dark:bg-[#111827] text-slate-700 dark:text-[#CBD5E1]">
                        {language === 'id' ? 'Tim Konseptor' : 'Conceptual Team'}
                      </td>
                      <td className="py-2 px-3 text-slate-900 dark:text-[#F1F5F9]">
                        <ul className="space-y-0.5">
                          {dataset.cover.conceptualTeam.map((member) => (
                            <li key={member}>{member}</li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-3 font-bold bg-slate-50 dark:bg-[#111827] text-slate-700 dark:text-[#CBD5E1]">
                        {language === 'id' ? 'Disusun Tanggal' : 'Generated'}
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-700 dark:text-[#CBD5E1]">
                        {dataset.cover.generatedAt}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. DAFTAR ISI (PAGE 3) */}
      <section
        id="sec-toc"
        className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl p-6 sm:p-8 shadow-xs space-y-4 print-page-break"
      >
        <div className="pb-3 border-b-2 border-[#1E3A8A] dark:border-[#60A5FA]">
          <h2 className="font-display text-xl sm:text-2xl font-black uppercase tracking-tight text-[#1E3A8A] dark:text-[#93C5FD] flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            <span>{language === 'id' ? 'DAFTAR ISI' : 'TABLE OF CONTENTS'}</span>
          </h2>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-xl">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#2B579A] text-white">
                <th className="py-2 px-3 text-center w-20">Bab</th>
                <th className="py-2 px-3 text-left">
                  {language === 'id' ? 'Judul Seksi Laporan' : 'Report Section'}
                </th>
                <th className="py-2 px-3 text-left">
                  {language === 'id' ? 'Cakupan Data Otomatis STEPLAB' : 'Live STEPLAB Coverage'}
                </th>
              </tr>
            </thead>
            <tbody>
              {dataset.toc.map((item, idx) => (
                <tr
                  key={item.id}
                  onClick={() => jumpToSection(item.id)}
                  className={`border-t border-slate-200 dark:border-[#334155] hover:bg-blue-50/70 dark:hover:bg-[#1E293B] transition-colors cursor-pointer ${
                    idx % 2 === 1 ? 'bg-slate-50/70 dark:bg-[#111827]/70' : ''
                  }`}
                >
                  <td className="py-2 px-3 font-mono text-center font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
                    {item.sectionNo}
                  </td>
                  <td className="py-2 px-3 font-bold text-slate-900 dark:text-[#F1F5F9]">
                    {item.title}
                  </td>
                  <td className="py-2 px-3 text-slate-600 dark:text-[#CBD5E1]">
                    {item.subtitle}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. PROFIL EMKM (PAGE 4) */}
      <section
        id="sec-profile"
        className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl p-6 sm:p-8 shadow-xs space-y-5 print-page-break"
      >
        <div className="pb-3 border-b-2 border-[#1E3A8A] dark:border-[#60A5FA]">
          <h2 className="font-display text-xl sm:text-2xl font-black uppercase tracking-tight text-[#1E3A8A] dark:text-[#93C5FD] flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            <span>
              1. {language === 'id' ? 'PROFIL EMKM & DESKRIPSI SINGKAT' : 'SME PROFILE'}
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3 text-xs sm:text-sm text-slate-700 dark:text-[#E2E8F0] leading-relaxed">
            <p>{dataset.profile.summaryParagraph}</p>
            <p>{dataset.profile.shortDescription}</p>
          </div>
          <div className="lg:col-span-4">
            <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-[#334155] aspect-[4/3] bg-slate-100 dark:bg-[#111827]">
              <img
                src={catalogImages.care}
                alt="STEPLAB Pro Shoe Care Workshop"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-xl">
          <table className="w-full text-xs border-collapse">
            <tbody>
              {dataset.profile.facts.map((f, idx) => (
                <tr
                  key={f.label}
                  className={idx > 0 ? 'border-t border-slate-200 dark:border-[#334155]' : ''}
                >
                  <td className="py-2 px-3 font-bold bg-slate-50 dark:bg-[#111827] w-1/3 text-slate-700 dark:text-[#CBD5E1]">
                    {f.label}
                  </td>
                  <td className="py-2 px-3 text-slate-900 dark:text-[#F1F5F9]">{f.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {dataset.profile.highlights.map((hl) => (
            <div
              key={hl.title}
              className="p-4 rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-50/70 dark:bg-[#111827]"
            >
              <h4 className="text-xs font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
                {hl.title}
              </h4>
              <p className="text-xs text-slate-600 dark:text-[#CBD5E1] mt-1 leading-relaxed">
                {hl.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. KEBIJAKAN USAHA (PAGE 5) */}
      <section
        id="sec-policies"
        className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl p-6 sm:p-8 shadow-xs space-y-4 print-page-break"
      >
        <div className="pb-3 border-b-2 border-[#1E3A8A] dark:border-[#60A5FA]">
          <h2 className="font-display text-xl sm:text-2xl font-black uppercase tracking-tight text-[#1E3A8A] dark:text-[#93C5FD] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5" />
            <span>
              2. {language === 'id' ? 'KEBIJAKAN USAHA & AKUNTANSI' : 'BUSINESS POLICIES'}
            </span>
          </h2>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-xl">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#2B579A] text-white">
                <th className="py-2 px-3 text-center w-24">Kode</th>
                <th className="py-2 px-3 text-left w-1/4">
                  {language === 'id' ? 'Pokok Kebijakan' : 'Policy Title'}
                </th>
                <th className="py-2 px-3 text-left">
                  {language === 'id' ? 'Ketentuan Operasional & Standar Akuntansi' : 'Policy Detail'}
                </th>
              </tr>
            </thead>
            <tbody>
              {dataset.policies.map((p, idx) => (
                <tr
                  key={p.code}
                  className={`border-t border-slate-200 dark:border-[#334155] ${
                    idx % 2 === 1 ? 'bg-slate-50/70 dark:bg-[#111827]/70' : ''
                  }`}
                >
                  <td className="py-2.5 px-3 font-mono text-center font-bold text-[#1E3A8A] dark:text-[#93C5FD] whitespace-nowrap">
                    {p.code}
                  </td>
                  <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-[#F1F5F9]">
                    {p.title}
                  </td>
                  <td className="py-2.5 px-3 text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
                    {p.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. BAGAN AKUN (PAGE 6) */}
      <section
        id="sec-coa"
        className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl p-6 sm:p-8 shadow-xs space-y-4 print-page-break"
      >
        <div className="pb-3 border-b-2 border-[#1E3A8A] dark:border-[#60A5FA] flex items-center justify-between">
          <h2 className="font-display text-xl sm:text-2xl font-black uppercase tracking-tight text-[#1E3A8A] dark:text-[#93C5FD] flex items-center gap-2">
            <ListChecks className="w-5 h-5" />
            <span>3. {language === 'id' ? 'BAGAN AKUN (CHART OF ACCOUNTS)' : 'CHART OF ACCOUNTS'}</span>
          </h2>
          <span className="font-mono text-xs font-bold text-slate-500 dark:text-[#CBD5E1]">
            {dataset.coaRows.length} {language === 'id' ? 'Akun Terdaftar' : 'Accounts'}
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-xl">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#2B579A] text-white">
                <th className="py-2 px-3 text-center w-24">Kode</th>
                <th className="py-2 px-3 text-left w-1/4">Nama</th>
                <th className="py-2 px-3 text-center w-36">Kategori (Normal)</th>
                <th className="py-2 px-3 text-left">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {dataset.coaRows.map((c, idx) => (
                <tr
                  key={c.code}
                  className={`border-t border-slate-200 dark:border-[#334155] ${
                    idx % 2 === 1 ? 'bg-slate-50/70 dark:bg-[#111827]/70' : ''
                  }`}
                >
                  <td className="py-2 px-3 font-mono text-center font-bold text-[#1E3A8A] dark:text-[#93C5FD] whitespace-nowrap">
                    {c.code}
                  </td>
                  <td className="py-2 px-3 font-semibold text-slate-900 dark:text-[#F1F5F9]">
                    {c.name}
                  </td>
                  <td className="py-2 px-3 text-center font-mono text-[11px] text-slate-600 dark:text-[#CBD5E1]">
                    {c.accountType} ({c.normal})
                  </td>
                  <td className="py-2 px-3 text-slate-700 dark:text-[#CBD5E1]">
                    {c.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 6. EVENT AWAL & KRONOLOGI (PAGE 7) */}
      <section
        id="sec-initial-events"
        className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 print-page-break"
      >
        <div className="pb-3 border-b-2 border-[#1E3A8A] dark:border-[#60A5FA]">
          <h2 className="font-display text-xl sm:text-2xl font-black uppercase tracking-tight text-[#1E3A8A] dark:text-[#93C5FD]">
            4. {language === 'id' ? 'EVENT AWAL & KRONOLOGI TRANSAKSI' : 'INITIAL EVENTS & CHRONOLOGY'}
          </h2>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
            4.1 {language === 'id' ? 'Event Awal Entitas (Modal, Kas Kecil & Pengadaan Aset Awal)' : 'Initial Entity Events'}
          </h3>
          <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-xl">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#2B579A] text-white">
                  <th className="py-2 px-3 text-center w-12">No.</th>
                  <th className="py-2 px-3 text-center">Tanggal</th>
                  <th className="py-2 px-3 text-center">No. Bukti</th>
                  <th className="py-2 px-3 text-left">Event / Kejadian</th>
                  <th className="py-2 px-3 text-left">Kategori</th>
                  <th className="py-2 px-3 text-right">Nominal (Rp)</th>
                </tr>
              </thead>
              <tbody>
                {dataset.initialEvents.map((ev, idx) => (
                  <tr
                    key={ev.id}
                    className={`border-t border-slate-200 dark:border-[#334155] ${
                      idx % 2 === 1 ? 'bg-slate-50/70 dark:bg-[#111827]/70' : ''
                    }`}
                  >
                    <td className="py-2 px-3 font-mono text-center text-slate-600 dark:text-slate-400">
                      {ev.no}
                    </td>
                    <td className="py-2 px-3 font-mono text-center whitespace-nowrap">
                      {ev.formattedDate}
                    </td>
                    <td className="py-2 px-3 font-mono text-center whitespace-nowrap">
                      {ev.refNo}
                    </td>
                    <td className="py-2 px-3 text-slate-900 dark:text-[#F1F5F9]">
                      {ev.eventDescription}
                    </td>
                    <td className="py-2 px-3 text-slate-600 dark:text-[#CBD5E1]">
                      {ev.categoryLabel}
                    </td>
                    <td className="py-2 px-3 font-mono text-right font-bold whitespace-nowrap">
                      {formatCurrency(ev.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
            4.2 {language === 'id' ? 'Seluruh Event Terposting Kronologis' : 'All Chronological Events'} ({dataset.allChronologicalEvents.length})
          </h3>
          <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-xl">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#2B579A] text-white">
                  <th className="py-2 px-3 text-center w-12">No.</th>
                  <th className="py-2 px-3 text-center">Tanggal</th>
                  <th className="py-2 px-3 text-center">No. Bukti</th>
                  <th className="py-2 px-3 text-left">Event / Kejadian</th>
                  <th className="py-2 px-3 text-left">Kategori</th>
                  <th className="py-2 px-3 text-right">Nominal (Rp)</th>
                </tr>
              </thead>
              <tbody>
                {dataset.allChronologicalEvents.map((ev, idx) => (
                  <tr
                    key={ev.id}
                    className={`border-t border-slate-200 dark:border-[#334155] ${
                      idx % 2 === 1 ? 'bg-slate-50/70 dark:bg-[#111827]/70' : ''
                    }`}
                  >
                    <td className="py-2 px-3 font-mono text-center text-slate-600 dark:text-slate-400">
                      {ev.no}
                    </td>
                    <td className="py-2 px-3 font-mono text-center whitespace-nowrap">
                      {ev.formattedDate}
                    </td>
                    <td className="py-2 px-3 font-mono text-center whitespace-nowrap">
                      {ev.refNo}
                    </td>
                    <td className="py-2 px-3 text-slate-900 dark:text-[#F1F5F9]">
                      {ev.eventDescription}
                    </td>
                    <td className="py-2 px-3 text-slate-600 dark:text-[#CBD5E1]">
                      {ev.categoryLabel}
                    </td>
                    <td className="py-2 px-3 font-mono text-right font-bold whitespace-nowrap">
                      {formatCurrency(ev.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 7. SUB SISTEM PEMBELIAN (PAGE 8-9) */}
      {renderSubsystemSection(
        'sec-purchase',
        '5',
        dataset.purchaseSubsystem,
        <ShoppingBag className="w-5 h-5" />
      )}

      {/* 8. SUB SISTEM PENJUALAN (PAGE 10) */}
      {renderSubsystemSection(
        'sec-sales',
        '6',
        dataset.salesSubsystem,
        <ShoppingCart className="w-5 h-5" />
      )}

      {/* 9. SUB SISTEM PELAPORAN KEUANGAN (PAGE 11) */}
      {renderSubsystemSection(
        'sec-reporting',
        '7',
        dataset.reportingSubsystem,
        <BarChart3 className="w-5 h-5" />
      )}

      {/* 10. LAPORAN KEUANGAN & CALK (PAGE 11-12) */}
      <section
        id="sec-statements"
        className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl p-6 sm:p-8 shadow-xs space-y-6 print-page-break"
      >
        <div className="pb-3 border-b-2 border-[#1E3A8A] dark:border-[#60A5FA]">
          <h2 className="font-display text-xl sm:text-2xl font-black uppercase tracking-tight text-[#1E3A8A] dark:text-[#93C5FD]">
            8.{' '}
            {language === 'id'
              ? 'LAPORAN KEUANGAN SAK EMKM & CATATAN ATAS LAPORAN KEUANGAN (CALK)'
              : 'SAK EMKM FINANCIAL STATEMENTS & NOTES (CALK)'}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {renderStatementNoteTable(
            language === 'id' ? '8.1 Laporan Laba-Rugi' : '8.1 Income Statement',
            dataset.incomeLines
          )}
          {renderStatementNoteTable(
            language === 'id' ? '8.2 Laporan Perubahan Ekuitas' : '8.2 Statement of Equity',
            dataset.equityLines
          )}
        </div>

        {/* Two-Sided Balance Sheet (Page 12 PDF Format) */}
        <div className="space-y-2 avoid-page-break">
          <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
            8.3{' '}
            {language === 'id'
              ? 'Laporan Posisi Keuangan / Neraca (Format 2 Sisi dengan Referensi Note CALK)'
              : 'Statement of Financial Position (Two-Sided Balance Sheet)'}
          </h3>
          <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-xl">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#2B579A] text-white">
                  <th className="py-2 px-3 text-left border-r border-blue-800">Aset</th>
                  <th className="py-2 px-3 text-right border-r border-blue-800">Nominal (Rp)</th>
                  <th className="py-2 px-3 text-center border-r-2 border-blue-950 w-16">Note</th>
                  <th className="py-2 px-3 text-left border-r border-blue-800">
                    Kewajiban &amp; Ekuitas
                  </th>
                  <th className="py-2 px-3 text-right border-r border-blue-800">Nominal (Rp)</th>
                  <th className="py-2 px-3 text-center w-16">Note</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: maxBalanceRows }, (_, idx) => {
                  const left = dataset.balanceLeftAssets[idx];
                  const right = dataset.balanceRightLiabilitiesEquity[idx];
                  return (
                    <tr
                      key={idx}
                      className={`border-t border-slate-200 dark:border-[#334155] ${
                        idx % 2 === 1 ? 'bg-slate-50/50 dark:bg-[#111827]/60' : ''
                      }`}
                    >
                      {left ? (
                        left.isSectionHeader ? (
                          <td
                            colSpan={3}
                            className="py-2 px-3 font-bold bg-blue-50 dark:bg-[#1E293B] text-[#1E3A8A] dark:text-[#93C5FD] border-r-2 border-slate-300 dark:border-[#475569]"
                          >
                            {left.label}
                          </td>
                        ) : (
                          <>
                            <td
                              className={`py-2 px-3 text-slate-900 dark:text-[#F1F5F9] ${
                                left.isTotal ? 'font-bold bg-slate-100 dark:bg-[#1E293B]' : ''
                              }`}
                            >
                              {left.code ? (
                                <>
                                  <span className="font-mono text-slate-500 dark:text-slate-400 mr-1.5">
                                    {left.code}
                                  </span>
                                  {left.label}
                                </>
                              ) : (
                                left.label
                              )}
                            </td>
                            <td
                              className={`py-2 px-3 font-mono text-right whitespace-nowrap text-slate-900 dark:text-white ${
                                left.isTotal ? 'font-bold bg-slate-100 dark:bg-[#1E293B]' : ''
                              }`}
                            >
                              {formatCurrency(left.amount)}
                            </td>
                            <td
                              className={`py-2 px-3 font-mono text-center font-semibold text-[#1E3A8A] dark:text-[#93C5FD] border-r-2 border-slate-300 dark:border-[#475569] ${
                                left.isTotal ? 'bg-slate-100 dark:bg-[#1E293B]' : ''
                              }`}
                            >
                              {left.noteRef || '-'}
                            </td>
                          </>
                        )
                      ) : (
                        <td
                          colSpan={3}
                          className="border-r-2 border-slate-300 dark:border-[#475569]"
                        />
                      )}

                      {right ? (
                        right.isSectionHeader ? (
                          <td
                            colSpan={3}
                            className="py-2 px-3 font-bold bg-blue-50 dark:bg-[#1E293B] text-[#1E3A8A] dark:text-[#93C5FD]"
                          >
                            {right.label}
                          </td>
                        ) : (
                          <>
                            <td
                              className={`py-2 px-3 text-slate-900 dark:text-[#F1F5F9] ${
                                right.isTotal ? 'font-bold bg-slate-100 dark:bg-[#1E293B]' : ''
                              }`}
                            >
                              {right.code ? (
                                <>
                                  <span className="font-mono text-slate-500 dark:text-slate-400 mr-1.5">
                                    {right.code}
                                  </span>
                                  {right.label}
                                </>
                              ) : (
                                right.label
                              )}
                            </td>
                            <td
                              className={`py-2 px-3 font-mono text-right whitespace-nowrap text-slate-900 dark:text-white ${
                                right.isTotal ? 'font-bold bg-slate-100 dark:bg-[#1E293B]' : ''
                              }`}
                            >
                              {formatCurrency(right.amount)}
                            </td>
                            <td
                              className={`py-2 px-3 font-mono text-center font-semibold text-[#1E3A8A] dark:text-[#93C5FD] ${
                                right.isTotal ? 'bg-slate-100 dark:bg-[#1E293B]' : ''
                              }`}
                            >
                              {right.noteRef || '-'}
                            </td>
                          </>
                        )
                      ) : (
                        <td colSpan={3} />
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* CALK Narratives & Tables */}
        <div className="space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-[#F1F5F9]">
            8.4{' '}
            {language === 'id'
              ? 'Catatan Atas Laporan Keuangan (CALK) Lengkap'
              : 'Complete Notes to Financial Statements (CALK)'}
          </h3>
          <div className="space-y-4">
            {dataset.calkDataset.notes.map((note) => (
              <div
                key={note.key}
                className="border border-slate-200 dark:border-[#334155] rounded-xl p-4 space-y-3 bg-slate-50/50 dark:bg-[#111827]/70 avoid-page-break"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs sm:text-sm font-bold text-[#1E3A8A] dark:text-[#93C5FD]">
                    {language === 'id' ? 'Catatan' : 'Note'} {note.noteNumber}. {note.title}
                  </h4>
                  <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Note {note.noteNumber}
                  </span>
                </div>
                <p className="text-xs text-slate-700 dark:text-[#E2E8F0] leading-relaxed whitespace-pre-line">
                  {note.effectiveNarrative}
                </p>

                {note.tables.map((tbl, tIdx) => (
                  <div key={`${note.key}-tbl-${tIdx}`} className="space-y-1">
                    <p className="text-[11px] font-bold text-slate-700 dark:text-[#CBD5E1]">
                      {tbl.title}
                    </p>
                    <div className="overflow-x-auto border border-slate-200 dark:border-[#334155] rounded-lg bg-white dark:bg-[#0F172A]">
                      <table className="w-full text-[11px] border-collapse">
                        <thead>
                          <tr className="bg-[#2B579A] text-white">
                            {tbl.headers.map((h) => (
                              <th key={h} className="py-1.5 px-2.5 text-left font-semibold">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {tbl.rows.map((r, rIdx) => (
                            <tr
                              key={rIdx}
                              className={`border-t border-slate-200 dark:border-[#334155] ${
                                rIdx % 2 === 1 ? 'bg-slate-50/60 dark:bg-[#111827]/50' : ''
                              }`}
                            >
                              {r.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`py-1.5 px-2.5 ${
                                    typeof cell === 'number'
                                      ? 'font-mono text-right whitespace-nowrap'
                                      : cIdx === 0
                                      ? 'font-semibold text-slate-900 dark:text-[#F1F5F9]'
                                      : 'text-slate-700 dark:text-[#CBD5E1]'
                                  }`}
                                >
                                  {typeof cell === 'number' ? formatCurrency(cell) : cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                          {tbl.totalRow && (
                            <tr className="border-t-2 border-slate-300 dark:border-[#475569] bg-slate-100 dark:bg-[#1E293B] font-bold">
                              {tbl.totalRow.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`py-1.5 px-2.5 ${
                                    typeof cell === 'number'
                                      ? 'font-mono text-right whitespace-nowrap'
                                      : ''
                                  }`}
                                >
                                  {typeof cell === 'number' ? formatCurrency(cell) : cell}
                                </td>
                              ))}
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. PROFIL PENYUSUN / BACK COVER (PAGE 13) */}
      <section
        id="sec-authors"
        className="bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-[#334155] rounded-2xl p-6 sm:p-8 shadow-xs space-y-5"
      >
        <div className="pb-3 border-b-2 border-[#1E3A8A] dark:border-[#60A5FA]">
          <h2 className="font-display text-xl sm:text-2xl font-black uppercase tracking-tight text-[#1E3A8A] dark:text-[#93C5FD] flex items-center gap-2">
            <Users className="w-5 h-5" />
            <span>
              9. {language === 'id' ? 'PROFIL PENYUSUN (BACK COVER)' : 'AUTHOR PROFILES (BACK COVER)'}
            </span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dataset.authors.map((author) => {
            const imgSrc = AUTHOR_PHOTO_MAP[author.photoKey];
            return (
              <div
                key={author.id}
                className="flex gap-4 p-4 rounded-xl border border-slate-200 dark:border-[#334155] bg-slate-50/70 dark:bg-[#111827] avoid-page-break"
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden border border-slate-300 dark:border-[#475569] shrink-0 bg-slate-200 dark:bg-slate-800">
                  <img
                    src={imgSrc}
                    alt={author.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1 min-w-0">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    {author.name}
                  </h4>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E3A8A] dark:text-[#93C5FD]">
                    {author.roleLabel} &bull; {author.jobTitle}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-[#CBD5E1] leading-relaxed">
                    {author.bio}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-[#334155] text-center text-xs text-slate-500 dark:text-[#CBD5E1]">
          &copy; {new Date().getFullYear()} {dataset.cover.entityName} &bull;{' '}
          {dataset.cover.programTitle}
        </div>
      </section>
    </div>
  );
};
