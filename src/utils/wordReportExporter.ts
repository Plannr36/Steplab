import {
  EmkmBusinessProcessReportDataset,
  EmkmEventLedgerAccountBlock,
  EmkmProcessedEvent,
  EmkmStatementNoteLine,
  EmkmSubsystemSection,
} from '../types/erp';
import { catalogImages } from '../assets/catalogImages';

function escapeHtml(value: unknown): string {
  const s = String(value ?? '');
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatRupiah(amount: number, showDashIfZero = false): string {
  const n = Number(amount) || 0;
  if (showDashIfZero && n === 0) return '-';
  const abs = Math.abs(Math.round(n));
  const formatted = abs.toLocaleString('id-ID');
  return n < 0 ? `(Rp ${formatted})` : `Rp ${formatted}`;
}

async function imageUrlToDataUri(url: string): Promise<string | null> {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    const blob = await response.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(typeof reader.result === 'string' ? reader.result : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function renderLedgerBlocksHtml(
  title: string,
  blocks: EmkmEventLedgerAccountBlock[],
  language: 'id' | 'en'
): string {
  if (!blocks.length) {
    return `<p class="muted" style="margin:4px 0;">${
      language === 'id' ? 'Tidak ada akun pada sisi ini.' : 'No accounts on this side.'
    }</p>`;
  }

  return blocks
    .map((block) => {
      const rowsHtml = block.rows
        .map(
          (r) => `
          <tr class="${r.isCurrentEvent ? 'highlight-row' : ''}">
            <td class="mono center">${escapeHtml(r.kode)}</td>
            <td class="mono center">${escapeHtml(r.tanggal)}</td>
            <td>${escapeHtml(r.memo)}</td>
            <td class="mono right">${formatRupiah(r.dr, true)}</td>
            <td class="mono right">${formatRupiah(r.cr, true)}</td>
            <td class="mono right bold">${formatRupiah(r.rb, false)}</td>
          </tr>`
        )
        .join('');

      return `
        <div class="ledger-card">
          <div class="ledger-header">
            <span>${escapeHtml(title)}: <strong>${escapeHtml(block.accountCode)} &mdash; ${escapeHtml(
              block.accountName
            )}</strong></span>
            <span class="mono">${
              language === 'id' ? 'Saldo Akhir:' : 'Ending Balance:'
            } <strong>${formatRupiah(block.endingBalance)}</strong></span>
          </div>
          <table class="data-table compact">
            <thead>
              <tr>
                <th style="width:12%;">Kode</th>
                <th style="width:13%;">Tanggal</th>
                <th style="width:30%;">Keterangan</th>
                <th style="width:15%;" class="right">DR</th>
                <th style="width:15%;" class="right">CR</th>
                <th style="width:15%;" class="right">RB (Saldo)</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>`;
    })
    .join('');
}

function renderProcessedEventsHtml(
  events: EmkmProcessedEvent[],
  language: 'id' | 'en'
): string {
  if (!events.length) {
    return `<p class="muted">${
      language === 'id'
        ? 'Belum ada event transaksi yang diposting pada subsistem ini.'
        : 'No posted transaction events in this subsystem yet.'
    }</p>`;
  }

  return events
    .map((ev) => {
      const totalDr = ev.journalRows.reduce((s, r) => s + (r.dr || 0), 0);
      const totalCr = ev.journalRows.reduce((s, r) => s + (r.cr || 0), 0);
      const journalRowsHtml = ev.journalRows
        .map(
          (jr) => `
          <tr>
            <td class="mono center">${escapeHtml(jr.kode)}</td>
            <td class="mono center">${escapeHtml(jr.tanggal)}</td>
            <td style="${jr.isCredit ? 'padding-left:22px;' : 'font-weight:bold;'}">${escapeHtml(
              jr.accountName
            )}</td>
            <td class="mono right">${formatRupiah(jr.dr, true)}</td>
            <td class="mono right">${formatRupiah(jr.cr, true)}</td>
            <td class="mono center">${escapeHtml(jr.pr)}</td>
            <td class="center">${escapeHtml(jr.check)}</td>
          </tr>`
        )
        .join('');

      return `
        <div class="event-block">
          <div class="event-banner">
            <strong>Event #${ev.eventNumber} &bull; ${escapeHtml(ev.refNo)}</strong>
            <span>${escapeHtml(ev.formattedDate)} &bull; ${escapeHtml(ev.title)} (${formatRupiah(
              ev.amount
            )})</span>
          </div>
          ${
            ev.memo
              ? `<p class="event-memo">${escapeHtml(ev.memo)}</p>`
              : ''
          }
          <h5 class="mini-title">1. ${
            language === 'id' ? 'Pemrosesan Jurnal Umum / Khusus' : 'Journal Entry Processing'
          }</h5>
          <table class="data-table compact">
            <thead>
              <tr>
                <th style="width:12%;">Kode</th>
                <th style="width:13%;">Tanggal</th>
                <th style="width:33%;">Account</th>
                <th style="width:15%;" class="right">DR</th>
                <th style="width:15%;" class="right">CR</th>
                <th style="width:6%;" class="center">PR</th>
                <th style="width:6%;" class="center">Check</th>
              </tr>
            </thead>
            <tbody>
              ${journalRowsHtml}
              <tr class="total-row">
                <td colspan="3" class="right bold">${
                  language === 'id' ? 'Total Keseluruhan Jurnal' : 'Total Journal'
                }</td>
                <td class="mono right bold">${formatRupiah(totalDr)}</td>
                <td class="mono right bold">${formatRupiah(totalCr)}</td>
                <td colspan="2" class="center bold">${
                  Math.abs(totalDr - totalCr) < 1 ? 'BALANCED' : 'CHECK'
                }</td>
              </tr>
            </tbody>
          </table>

          <h5 class="mini-title">2. ${
            language === 'id' ? 'Pemrosesan Buku Besar (Running Balance)' : 'General Ledger Posting'
          }</h5>
          <table class="two-col-layout">
            <tr>
              <td style="width:50%; vertical-align:top; padding-right:6px;">
                ${renderLedgerBlocksHtml(
                  language === 'id' ? 'Buku Besar Debit' : 'Debit Ledger',
                  ev.debitLedgers,
                  language
                )}
              </td>
              <td style="width:50%; vertical-align:top; padding-left:6px;">
                ${renderLedgerBlocksHtml(
                  language === 'id' ? 'Buku Besar Kredit' : 'Credit Ledger',
                  ev.creditLedgers,
                  language
                )}
              </td>
            </tr>
          </table>
        </div>`;
    })
    .join('');
}

function renderSubsystemHtml(
  sectionNumber: string,
  sub: EmkmSubsystemSection,
  language: 'id' | 'en'
): string {
  const useCaseItems = sub.useCaseAndProcess
    .map((line) => `<li>${escapeHtml(line)}</li>`)
    .join('');

  const formsRows = sub.formsAndReports
    .map(
      (f, idx) => `
      <tr>
        <td class="center">${idx + 1}</td>
        <td class="bold">${escapeHtml(f.name)}</td>
        <td>${escapeHtml(f.role)}</td>
      </tr>`
    )
    .join('');

  const journalRuleRows = sub.standardJournals
    .map(
      (j) => `
      <tr>
        <td class="mono center bold">${escapeHtml(j.code)}</td>
        <td class="bold">${escapeHtml(j.name)}</td>
        <td>${escapeHtml(j.pattern)}</td>
      </tr>`
    )
    .join('');

  const storageRows = sub.dataStorage
    .map(
      (st) => `
      <tr>
        <td class="bold">${escapeHtml(st.storeName)}</td>
        <td class="mono center bold">${st.recordCount}</td>
        <td>${escapeHtml(st.description)}</td>
      </tr>`
    )
    .join('');

  const eventListRows = sub.events
    .map(
      (ev) => `
      <tr>
        <td class="center">${ev.no}</td>
        <td class="mono center">${escapeHtml(ev.formattedDate)}</td>
        <td class="mono center">${escapeHtml(ev.refNo)}</td>
        <td>${escapeHtml(ev.eventDescription)}</td>
        <td>${escapeHtml(ev.categoryLabel)}</td>
        <td class="mono right bold">${formatRupiah(ev.amount)}</td>
      </tr>`
    )
    .join('');

  return `
    <div class="chapter">
      <h2 class="chapter-title">${escapeHtml(sectionNumber)}. ${escapeHtml(sub.title)}</h2>

      <h3 class="sub-title">A. ${
        language === 'id' ? 'Use Case & Deskripsi Proses Bisnis' : 'Use Case & Process Description'
      }</h3>
      <ul class="bullet-list">${useCaseItems}</ul>

      <h3 class="sub-title">B. ${
        language === 'id' ? 'Formulir, Dokumen & Laporan' : 'Forms, Documents & Reports'
      }</h3>
      <table class="data-table">
        <thead>
          <tr>
            <th style="width:7%;" class="center">No.</th>
            <th style="width:33%;">${language === 'id' ? 'Nama Form / Laporan' : 'Form / Report Name'}</th>
            <th style="width:60%;">${language === 'id' ? 'Fungsi & Peran Pengendalian' : 'Function & Role'}</th>
          </tr>
        </thead>
        <tbody>${formsRows}</tbody>
      </table>

      <h3 class="sub-title">C. ${
        language === 'id' ? 'Jurnal Standar / Jurnal Khusus' : 'Standard & Special Journals'
      }</h3>
      <table class="data-table">
        <thead>
          <tr>
            <th style="width:14%;" class="center">Kode</th>
            <th style="width:28%;">${language === 'id' ? 'Nama Jurnal / Skenario' : 'Journal Name'}</th>
            <th style="width:58%;">${language === 'id' ? 'Pola Ayat Jurnal (Debit / Kredit)' : 'Journal Pattern'}</th>
          </tr>
        </thead>
        <tbody>${journalRuleRows}</tbody>
      </table>

      <h3 class="sub-title">D. ${
        language === 'id' ? 'Penyimpanan Data (Entitas Tabel)' : 'Data Storage Tables'
      }</h3>
      <table class="data-table">
        <thead>
          <tr>
            <th style="width:28%;">${language === 'id' ? 'Nama Penyimpanan' : 'Store Name'}</th>
            <th style="width:14%;" class="center">${language === 'id' ? 'Jumlah Record' : 'Records'}</th>
            <th style="width:58%;">${language === 'id' ? 'Keterangan' : 'Description'}</th>
          </tr>
        </thead>
        <tbody>${storageRows}</tbody>
      </table>

      <h3 class="sub-title">E. ${
        language === 'id' ? 'Daftar Event Transaksi Subsistem' : 'Subsystem Transaction Events'
      }</h3>
      <table class="data-table">
        <thead>
          <tr>
            <th style="width:6%;" class="center">No.</th>
            <th style="width:13%;" class="center">${language === 'id' ? 'Tanggal' : 'Date'}</th>
            <th style="width:14%;" class="center">${language === 'id' ? 'No. Bukti' : 'Ref No.'}</th>
            <th style="width:37%;">${language === 'id' ? 'Event / Kejadian' : 'Event Description'}</th>
            <th style="width:15%;">${language === 'id' ? 'Kategori' : 'Category'}</th>
            <th style="width:15%;" class="right">${language === 'id' ? 'Nominal (Rp)' : 'Amount'}</th>
          </tr>
        </thead>
        <tbody>
          ${
            eventListRows ||
            `<tr><td colspan="6" class="center muted">${
              language === 'id' ? 'Tidak ada event tercatat.' : 'No events recorded.'
            }</td></tr>`
          }
        </tbody>
      </table>

      <h3 class="sub-title">F. ${
        language === 'id'
          ? 'Pemrosesan Event (Jurnal & Buku Besar Saldo Berjalan)'
          : 'Event Processing (Journals & Running-Balance Ledgers)'
      }</h3>
      ${renderProcessedEventsHtml(sub.processedEvents, language)}
    </div>`;
}

function renderStatementLinesTable(
  title: string,
  lines: EmkmStatementNoteLine[],
  language: 'id' | 'en'
): string {
  const rows = lines
    .map((line) => {
      if (line.isSectionHeader) {
        return `
          <tr class="section-row">
            <td colspan="3" class="bold">${escapeHtml(line.label)}</td>
          </tr>`;
      }
      const cls = line.isTotal ? 'total-row' : '';
      return `
        <tr class="${cls}">
          <td>${escapeHtml(line.code ? `${line.code} — ${line.label}` : line.label)}</td>
          <td class="mono right ${line.isTotal ? 'bold' : ''}">${formatRupiah(line.amount)}</td>
          <td class="center mono">${escapeHtml(line.noteRef || '-')}</td>
        </tr>`;
    })
    .join('');

  return `
    <h3 class="sub-title">${escapeHtml(title)}</h3>
    <table class="data-table">
      <thead>
        <tr>
          <th style="width:62%;">${language === 'id' ? 'Pos / Nama Akun' : 'Account Item'}</th>
          <th style="width:26%;" class="right">${language === 'id' ? 'Nominal (Rp)' : 'Amount'}</th>
          <th style="width:12%;" class="center">Note</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}

export async function downloadEmkmBusinessProcessWordDoc(
  dataset: EmkmBusinessProcessReportDataset,
  language: 'id' | 'en' = 'id'
): Promise<{ filename: string }> {
  const [coverPhotoUri, carePhotoUri, ownerPhotoUri, treasurerPhotoUri, cashierPhotoUri, warehousePhotoUri] =
    await Promise.all([
      imageUrlToDataUri(catalogImages.sneakers),
      imageUrlToDataUri(catalogImages.care),
      imageUrlToDataUri(catalogImages.oxford),
      imageUrlToDataUri(catalogImages.court),
      imageUrlToDataUri(catalogImages.running),
      imageUrlToDataUri(catalogImages.sandals),
    ]);

  const authorPhotoMap: Record<string, string | null> = {
    owner: ownerPhotoUri,
    treasurer: treasurerPhotoUri,
    cashier: cashierPhotoUri,
    warehouse: warehousePhotoUri,
  };

  const tocRows = dataset.toc
    .map(
      (item) => `
      <tr>
        <td class="center bold mono" style="width:12%;">${escapeHtml(item.sectionNo)}</td>
        <td class="bold" style="width:38%;">${escapeHtml(item.title)}</td>
        <td style="width:50%;">${escapeHtml(item.subtitle)}</td>
      </tr>`
    )
    .join('');

  const factsRows = dataset.profile.facts
    .map(
      (f) => `
      <tr>
        <td class="bold" style="width:32%; background:#F1F5F9;">${escapeHtml(f.label)}</td>
        <td style="width:68%;">${escapeHtml(f.value)}</td>
      </tr>`
    )
    .join('');

  const highlightItems = dataset.profile.highlights
    .map(
      (h) => `<li><strong>${escapeHtml(h.title)}:</strong> ${escapeHtml(h.detail)}</li>`
    )
    .join('');

  const policyRows = dataset.policies
    .map(
      (p) => `
      <tr>
        <td class="mono center bold">${escapeHtml(p.code)}</td>
        <td class="bold">${escapeHtml(p.title)}</td>
        <td>${escapeHtml(p.description)}</td>
      </tr>`
    )
    .join('');

  const coaRows = dataset.coaRows
    .map(
      (c) => `
      <tr>
        <td class="mono center bold">${escapeHtml(c.code)}</td>
        <td class="bold">${escapeHtml(c.name)}</td>
        <td class="center">${escapeHtml(c.accountType)} (${escapeHtml(c.normal)})</td>
        <td>${escapeHtml(c.description)}</td>
      </tr>`
    )
    .join('');

  const initialEventRows = dataset.initialEvents
    .map(
      (ev) => `
      <tr>
        <td class="center">${ev.no}</td>
        <td class="mono center">${escapeHtml(ev.formattedDate)}</td>
        <td class="mono center">${escapeHtml(ev.refNo)}</td>
        <td>${escapeHtml(ev.eventDescription)}</td>
        <td>${escapeHtml(ev.categoryLabel)}</td>
        <td class="mono right bold">${formatRupiah(ev.amount)}</td>
      </tr>`
    )
    .join('');

  const allChronoRows = dataset.allChronologicalEvents
    .map(
      (ev) => `
      <tr>
        <td class="center">${ev.no}</td>
        <td class="mono center">${escapeHtml(ev.formattedDate)}</td>
        <td class="mono center">${escapeHtml(ev.refNo)}</td>
        <td>${escapeHtml(ev.eventDescription)}</td>
        <td>${escapeHtml(ev.categoryLabel)}</td>
        <td class="mono right bold">${formatRupiah(ev.amount)}</td>
      </tr>`
    )
    .join('');

  const maxBalanceRows = Math.max(
    dataset.balanceLeftAssets.length,
    dataset.balanceRightLiabilitiesEquity.length
  );
  const twoSidedBalanceRows = Array.from({ length: maxBalanceRows }, (_, idx) => {
    const left = dataset.balanceLeftAssets[idx];
    const right = dataset.balanceRightLiabilitiesEquity[idx];
    const leftCell = left
      ? left.isSectionHeader
        ? `<td colspan="3" class="section-cell bold">${escapeHtml(left.label)}</td>`
        : `<td class="${left.isTotal ? 'bold' : ''}">${escapeHtml(
            left.code ? `${left.code} — ${left.label}` : left.label
          )}</td>
           <td class="mono right ${left.isTotal ? 'bold' : ''}">${formatRupiah(left.amount)}</td>
           <td class="mono center">${escapeHtml(left.noteRef || '-')}</td>`
      : `<td></td><td></td><td></td>`;
    const rightCell = right
      ? right.isSectionHeader
        ? `<td colspan="3" class="section-cell bold">${escapeHtml(right.label)}</td>`
        : `<td class="${right.isTotal ? 'bold' : ''}">${escapeHtml(
            right.code ? `${right.code} — ${right.label}` : right.label
          )}</td>
           <td class="mono right ${right.isTotal ? 'bold' : ''}">${formatRupiah(right.amount)}</td>
           <td class="mono center">${escapeHtml(right.noteRef || '-')}</td>`
      : `<td></td><td></td><td></td>`;
    return `<tr>${leftCell}${rightCell}</tr>`;
  }).join('');

  const calkNotesHtml = dataset.calkDataset.notes
    .map((note) => {
      const subTablesHtml = note.tables
        .map((tbl) => {
          const headCells = tbl.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
          const bodyRows = tbl.rows
            .map(
              (r) =>
                `<tr>${r
                  .map((cell, ci) =>
                    typeof cell === 'number'
                      ? `<td class="mono right">${formatRupiah(cell)}</td>`
                      : `<td class="${ci === 0 ? 'bold' : ''}">${escapeHtml(cell)}</td>`
                  )
                  .join('')}</tr>`
            )
            .join('');
          const totalRowHtml = tbl.totalRow
            ? `<tr class="total-row">${tbl.totalRow
                .map((cell) =>
                  typeof cell === 'number'
                    ? `<td class="mono right bold">${formatRupiah(cell)}</td>`
                    : `<td class="bold">${escapeHtml(cell)}</td>`
                )
                .join('')}</tr>`
            : '';

          return `
            <p class="mini-title">${escapeHtml(tbl.title)}</p>
            <table class="data-table compact">
              <thead><tr>${headCells}</tr></thead>
              <tbody>${bodyRows}${totalRowHtml}</tbody>
            </table>`;
        })
        .join('');

      return `
        <div class="calk-card">
          <h4 class="calk-title">${language === 'id' ? 'Catatan' : 'Note'} ${escapeHtml(
            note.noteNumber
          )}. ${escapeHtml(note.title)}</h4>
          <p class="prose">${escapeHtml(note.effectiveNarrative)}</p>
          ${subTablesHtml}
        </div>`;
    })
    .join('');

  const authorRowsHtml = dataset.authors
    .map((author) => {
      const photoUri = authorPhotoMap[author.photoKey];
      const imgTag = photoUri
        ? `<img src="${photoUri}" alt="${escapeHtml(author.name)}" width="78" height="78" style="width:78px;height:78px;object-fit:cover;border:1px solid #CBD5E1;" />`
        : `<div style="width:78px;height:78px;background:#1E3A8A;color:#FFFFFF;font-weight:bold;font-size:20pt;text-align:center;line-height:78px;">${escapeHtml(
            author.initials
          )}</div>`;
      return `
        <tr>
          <td style="width:18%; text-align:center; vertical-align:middle;">${imgTag}</td>
          <td style="width:82%; vertical-align:top;">
            <p style="margin:0 0 3px 0; font-size:11pt; font-weight:bold; color:#0F172A;">${escapeHtml(
              author.name
            )}</p>
            <p style="margin:0 0 5px 0; font-size:9pt; font-weight:bold; color:#1D4ED8;">${escapeHtml(
              author.roleLabel
            )} &mdash; ${escapeHtml(author.jobTitle)}</p>
            <p style="margin:0; font-size:9.5pt; color:#334155; line-height:1.45;">${escapeHtml(
              author.bio
            )}</p>
          </td>
        </tr>`;
    })
    .join('');

  const htmlDocument = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>Pelaporan Proses Bisnis dan Akuntansi EMKM - ${escapeHtml(dataset.cover.entityName)}</title>
<!--[if gte mso 9]>
<xml>
  <w:WordDocument>
    <w:View>Print</w:View>
    <w:Zoom>100</w:Zoom>
    <w:DoNotOptimizeForBrowser/>
  </w:WordDocument>
</xml>
<![endif]-->
<style>
  @page {
    size: A4 portrait;
    margin: 1.7cm 1.6cm 1.7cm 1.6cm;
  }
  body {
    font-family: 'Calibri', 'Segoe UI', Arial, sans-serif;
    font-size: 10pt;
    color: #0F172A;
    line-height: 1.45;
  }
  .page-break {
    page-break-before: always;
    mso-break-type: page-break;
  }
  .cover-box {
    border: 2px solid #1E3A8A;
    padding: 24px 26px;
    background-color: #FFFFFF;
  }
  .program-banner {
    background-color: #1E3A8A;
    color: #FFFFFF;
    padding: 12px 18px;
    text-align: center;
    font-size: 16pt;
    font-weight: bold;
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  .cover-tagline {
    text-align: center;
    font-size: 10.5pt;
    color: #334155;
    font-style: italic;
    margin: 10px 0 18px 0;
  }
  .cover-title {
    text-align: center;
    font-size: 18pt;
    font-weight: bold;
    color: #0F172A;
    text-transform: uppercase;
    margin: 8px 0 6px 0;
  }
  .cover-subtitle {
    text-align: center;
    font-size: 11.5pt;
    font-weight: bold;
    color: #B91C1C;
    margin: 0 0 18px 0;
  }
  .chapter {
    page-break-before: always;
    mso-break-type: page-break;
  }
  .chapter-title {
    font-size: 14pt;
    font-weight: bold;
    color: #1E3A8A;
    border-bottom: 2px solid #1E3A8A;
    padding-bottom: 4px;
    margin: 0 0 12px 0;
    text-transform: uppercase;
  }
  .sub-title {
    font-size: 11pt;
    font-weight: bold;
    color: #0F172A;
    margin: 14px 0 6px 0;
  }
  .mini-title {
    font-size: 9.5pt;
    font-weight: bold;
    color: #1E3A8A;
    margin: 8px 0 4px 0;
  }
  .prose {
    margin: 0 0 8px 0;
    text-align: justify;
  }
  .bullet-list {
    margin: 4px 0 10px 18px;
    padding: 0;
  }
  .bullet-list li {
    margin-bottom: 4px;
  }
  table.data-table {
    width: 100%;
    border-collapse: collapse;
    margin: 4px 0 12px 0;
    font-size: 9pt;
  }
  table.data-table.compact {
    font-size: 8.2pt;
    margin: 2px 0 8px 0;
  }
  table.data-table th {
    background-color: #2B579A;
    color: #FFFFFF;
    font-weight: bold;
    border: 1px solid #1E3A8A;
    padding: 5px 6px;
    text-align: left;
  }
  table.data-table td {
    border: 1px solid #CBD5E1;
    padding: 4px 6px;
    vertical-align: top;
  }
  table.data-table tr:nth-child(even) td {
    background-color: #F8FAFC;
  }
  table.data-table tr.total-row td {
    background-color: #E2E8F0 !important;
    font-weight: bold;
    border-top: 1.5px solid #334155;
  }
  table.data-table tr.section-row td,
  table.data-table td.section-cell {
    background-color: #DBEAFE !important;
    color: #1E3A8A;
    font-weight: bold;
  }
  table.data-table tr.highlight-row td {
    background-color: #FEF3C7 !important;
    font-weight: bold;
  }
  table.two-col-layout {
    width: 100%;
    border-collapse: collapse;
    margin: 0 0 8px 0;
  }
  .event-block {
    border: 1px solid #CBD5E1;
    padding: 8px 10px;
    margin-bottom: 12px;
    background-color: #FFFFFF;
  }
  .event-banner {
    background-color: #EFF6FF;
    border-bottom: 1px solid #BFDBFE;
    padding: 5px 8px;
    margin: -8px -10px 6px -10px;
    font-size: 9.5pt;
    color: #1E3A8A;
    display: flex;
    justify-content: space-between;
  }
  .event-memo {
    font-size: 8.5pt;
    color: #475569;
    margin: 2px 0 6px 0;
    font-style: italic;
  }
  .ledger-card {
    border: 1px solid #CBD5E1;
    padding: 5px;
    margin-bottom: 6px;
    background: #FFFFFF;
  }
  .ledger-header {
    font-size: 8.2pt;
    background: #F1F5F9;
    padding: 3px 6px;
    margin-bottom: 3px;
    border-bottom: 1px solid #CBD5E1;
  }
  .calk-card {
    border: 1px solid #CBD5E1;
    padding: 8px 10px;
    margin-bottom: 10px;
  }
  .calk-title {
    margin: 0 0 4px 0;
    font-size: 10pt;
    font-weight: bold;
    color: #1E3A8A;
  }
  .mono {
    font-family: 'Consolas', 'Courier New', monospace;
  }
  .right {
    text-align: right !important;
  }
  .center {
    text-align: center !important;
  }
  .bold {
    font-weight: bold;
  }
  .muted {
    color: #64748B;
    font-style: italic;
  }
</style>
</head>
<body>

  <!-- HALAMAN SAMPUL -->
  <div class="cover-box">
    <div class="program-banner">${escapeHtml(dataset.cover.programTitle)}</div>
    <p class="cover-tagline">${escapeHtml(dataset.cover.tagline)}</p>
    <h1 class="cover-title">${
      language === 'id'
        ? 'LAPORAN PROSES BISNIS DAN AKUNTANSI ENTITAS MIKRO, KECIL, DAN MENENGAH (SAK EMKM)'
        : 'SME BUSINESS PROCESS AND ACCOUNTING REPORT (SAK EMKM)'
    }</h1>
    <p class="cover-subtitle">${escapeHtml(dataset.cover.entityName)}</p>

    ${
      coverPhotoUri
        ? `<div style="text-align:center; margin:12px 0 16px 0;">
             <img src="${coverPhotoUri}" alt="STEPLAB Flagship Store" width="440" style="width:440px;max-width:100%;height:auto;border:1px solid #CBD5E1;" />
           </div>`
        : ''
    }

    <table class="data-table">
      <tbody>
        <tr>
          <td class="bold" style="width:30%; background:#F1F5F9;">${
            language === 'id' ? 'Entitas Pelapor' : 'Reporting Entity'
          }</td>
          <td>${escapeHtml(dataset.cover.entityName)}</td>
        </tr>
        <tr>
          <td class="bold" style="background:#F1F5F9;">${
            language === 'id' ? 'Bidang Usaha' : 'Business Fields'
          }</td>
          <td>${escapeHtml(dataset.cover.businessFields.join(' • '))}</td>
        </tr>
        <tr>
          <td class="bold" style="background:#F1F5F9;">${
            language === 'id' ? 'Kantor Pusat' : 'Head Office'
          }</td>
          <td>${escapeHtml(dataset.cover.headOffice)}</td>
        </tr>
        <tr>
          <td class="bold" style="background:#F1F5F9;">${
            language === 'id' ? 'Tim Konseptor & Penyusun' : 'Conceptual Team'
          }</td>
          <td>${dataset.cover.conceptualTeam.map((m) => escapeHtml(m)).join('<br/>')}</td>
        </tr>
        <tr>
          <td class="bold" style="background:#F1F5F9;">${
            language === 'id' ? 'Periode Pelaporan' : 'Reporting Period'
          }</td>
          <td>${escapeHtml(dataset.cover.periodLabel)}</td>
        </tr>
        <tr>
          <td class="bold" style="background:#F1F5F9;">${
            language === 'id' ? 'Tanggal Dokumen' : 'Generated At'
          }</td>
          <td>${escapeHtml(dataset.cover.generatedAt)}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <!-- DAFTAR ISI -->
  <div class="chapter">
    <h2 class="chapter-title">${language === 'id' ? 'DAFTAR ISI' : 'TABLE OF CONTENTS'}</h2>
    <table class="data-table">
      <thead>
        <tr>
          <th class="center">Bagian</th>
          <th>${language === 'id' ? 'Judul Bab / Seksi' : 'Chapter Title'}</th>
          <th>${language === 'id' ? 'Cakupan Materi Terintegrasi' : 'Coverage'}</th>
        </tr>
      </thead>
      <tbody>${tocRows}</tbody>
    </table>
  </div>

  <!-- PROFIL EMKM -->
  <div class="chapter">
    <h2 class="chapter-title">1. ${
      language === 'id' ? 'PROFIL EMKM & DESKRIPSI SINGKAT' : 'SME PROFILE & BRIEF DESCRIPTION'
    }</h2>
    <p class="prose">${escapeHtml(dataset.profile.summaryParagraph)}</p>
    <p class="prose">${escapeHtml(dataset.profile.shortDescription)}</p>

    ${
      carePhotoUri
        ? `<div style="text-align:center; margin:10px 0 12px 0;">
             <img src="${carePhotoUri}" alt="STEPLAB Workshop" width="380" style="width:380px;max-width:100%;height:auto;border:1px solid #CBD5E1;" />
           </div>`
        : ''
    }

    <h3 class="sub-title">${language === 'id' ? 'Ringkasan Identitas & Data Operasional' : 'Entity Facts'}</h3>
    <table class="data-table">
      <tbody>${factsRows}</tbody>
    </table>

    <h3 class="sub-title">${language === 'id' ? 'Keunggulan Sistem & Kontrol Internal' : 'Operational Highlights'}</h3>
    <ul class="bullet-list">${highlightItems}</ul>
  </div>

  <!-- KEBIJAKAN USAHA -->
  <div class="chapter">
    <h2 class="chapter-title">2. ${language === 'id' ? 'KEBIJAKAN USAHA & AKUNTANSI' : 'BUSINESS & ACCOUNTING POLICIES'}</h2>
    <table class="data-table">
      <thead>
        <tr>
          <th style="width:12%;" class="center">Kode</th>
          <th style="width:28%;">${language === 'id' ? 'Pokok Kebijakan' : 'Policy Title'}</th>
          <th style="width:60%;">${language === 'id' ? 'Ketentuan Operasional & SAK EMKM' : 'Operational & SAK EMKM Rule'}</th>
        </tr>
      </thead>
      <tbody>${policyRows}</tbody>
    </table>
  </div>

  <!-- BAGAN AKUN -->
  <div class="chapter">
    <h2 class="chapter-title">3. ${language === 'id' ? 'BAGAN AKUN (CHART OF ACCOUNTS)' : 'CHART OF ACCOUNTS'}</h2>
    <table class="data-table">
      <thead>
        <tr>
          <th style="width:13%;" class="center">Kode</th>
          <th style="width:27%;">${language === 'id' ? 'Nama Akun' : 'Account Name'}</th>
          <th style="width:20%;" class="center">${language === 'id' ? 'Kategori (Normal)' : 'Category'}</th>
          <th style="width:40%;">${language === 'id' ? 'Keterangan Penggunaan' : 'Description'}</th>
        </tr>
      </thead>
      <tbody>${coaRows}</tbody>
    </table>
  </div>

  <!-- EVENT AWAL & KRONOLOGI -->
  <div class="chapter">
    <h2 class="chapter-title">4. ${language === 'id' ? 'EVENT AWAL & KRONOLOGI KEJADIAN' : 'INITIAL EVENTS & CHRONOLOGY'}</h2>

    <h3 class="sub-title">4.1 ${language === 'id' ? 'Event Awal Pembentukan Entitas' : 'Initial Formation Events'}</h3>
    <table class="data-table">
      <thead>
        <tr>
          <th style="width:6%;" class="center">No.</th>
          <th style="width:13%;" class="center">Tanggal</th>
          <th style="width:14%;" class="center">No. Bukti</th>
          <th style="width:37%;">Event / Kejadian</th>
          <th style="width:15%;">Kategori</th>
          <th style="width:15%;" class="right">Nominal (Rp)</th>
        </tr>
      </thead>
      <tbody>${initialEventRows}</tbody>
    </table>

    <h3 class="sub-title">4.2 ${language === 'id' ? 'Daftar Seluruh Event Terposting (Kronologis)' : 'Full Chronological Events'}</h3>
    <table class="data-table compact">
      <thead>
        <tr>
          <th style="width:6%;" class="center">No.</th>
          <th style="width:13%;" class="center">Tanggal</th>
          <th style="width:14%;" class="center">No. Bukti</th>
          <th style="width:37%;">Event / Kejadian</th>
          <th style="width:15%;">Kategori</th>
          <th style="width:15%;" class="right">Nominal (Rp)</th>
        </tr>
      </thead>
      <tbody>${allChronoRows}</tbody>
    </table>
  </div>

  <!-- SUB SISTEM PEMBELIAN -->
  ${renderSubsystemHtml('5', dataset.purchaseSubsystem, language)}

  <!-- SUB SISTEM PENJUALAN -->
  ${renderSubsystemHtml('6', dataset.salesSubsystem, language)}

  <!-- SUB SISTEM PELAPORAN KEUANGAN -->
  ${renderSubsystemHtml('7', dataset.reportingSubsystem, language)}

  <!-- LAPORAN KEUANGAN & CALK -->
  <div class="chapter">
    <h2 class="chapter-title">8. ${
      language === 'id' ? 'LAPORAN KEUANGAN SAK EMKM & CALK' : 'SAK EMKM FINANCIAL STATEMENTS & CALK'
    }</h2>

    ${renderStatementLinesTable(
      language === 'id' ? '8.1 Laporan Laba-Rugi (Income Statement)' : '8.1 Income Statement',
      dataset.incomeLines,
      language
    )}

    ${renderStatementLinesTable(
      language === 'id' ? '8.2 Laporan Perubahan Ekuitas (Equity Statement)' : '8.2 Equity Statement',
      dataset.equityLines,
      language
    )}

    <h3 class="sub-title">8.3 ${
      language === 'id'
        ? 'Laporan Posisi Keuangan / Neraca (Format 2 Sisi)'
        : 'Statement of Financial Position (Two-Sided Balance Sheet)'
    }</h3>
    <table class="data-table compact">
      <thead>
        <tr>
          <th style="width:28%;">${language === 'id' ? 'Aset' : 'Assets'}</th>
          <th style="width:15%;" class="right">${language === 'id' ? 'Nominal (Rp)' : 'Amount'}</th>
          <th style="width:7%;" class="center">Note</th>
          <th style="width:28%;">${language === 'id' ? 'Kewajiban & Ekuitas' : 'Liabilities & Equity'}</th>
          <th style="width:15%;" class="right">${language === 'id' ? 'Nominal (Rp)' : 'Amount'}</th>
          <th style="width:7%;" class="center">Note</th>
        </tr>
      </thead>
      <tbody>${twoSidedBalanceRows}</tbody>
    </table>

    <h3 class="sub-title">8.4 ${
      language === 'id'
        ? 'Catatan Atas Laporan Keuangan (CALK)'
        : 'Notes to Financial Statements (CALK)'
    }</h3>
    ${calkNotesHtml}
  </div>

  <!-- PROFIL PENYUSUN (BACK COVER) -->
  <div class="chapter">
    <h2 class="chapter-title">9. ${language === 'id' ? 'PROFIL PENYUSUN (BACK COVER)' : 'AUTHOR PROFILES'}</h2>
    <table class="data-table">
      <thead>
        <tr>
          <th style="width:18%;" class="center">${language === 'id' ? 'Foto' : 'Photo'}</th>
          <th style="width:82%;">${language === 'id' ? 'Identitas Tim & Peran Sistem' : 'Team Member & System Role'}</th>
        </tr>
      </thead>
      <tbody>${authorRowsHtml}</tbody>
    </table>
    <p class="muted" style="margin-top:16px; text-align:center;">
      &copy; ${new Date().getFullYear()} ${escapeHtml(dataset.cover.entityName)} &bull; ${escapeHtml(
        dataset.cover.programTitle
      )}
    </p>
  </div>

</body>
</html>`;

  const dateTag = new Date().toISOString().split('T')[0];
  const filename = `Pelaporan_Proses_Bisnis_EMKM_STEPLAB_${dateTag}.doc`;
  const blob = new Blob(['\ufeff', htmlDocument], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return { filename };
}
