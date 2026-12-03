# documents_uploads - 100 test documents for TaxSync AI

**All data is fake.** Every name, PAN, TAN, address and account number was generated; none belongs to a real
person. FY 2025-26 / AY 2026-27.

## What is inside

100 files, numbered `upload_001` to `upload_100`, in 40 folders (one person each):

| Sets | Files per set | What |
|---|---|---|
| set_01 - set_30 | 3 | Form 16 (Part A + B), Form 26AS, bank statement |
| set_31 - set_40 | 1 | only Form 16 (Part A + B) |

Folder names say what is special about a set:

| Tag | Sets | What to expect |
|---|---|---|
| `old_regime` | 02, 06, 11, 15, 20, 25, 33, 36 | big HRA + full 80C / 80D / NPS - the **old** regime is cheaper |
| `tds_mismatch` | 18, 24, 30 | the employer did not deposit the last 2 months of TDS - the app warns that Form 16 and 26AS differ |
| `scanned` | 27, 28, 29 | scanned Form 16 (image PDF) and phone photos (JPG) of 26AS and the bank statement - OCR is used |
| `senior` | 05, 21, 37 | age 60-79: choose **"60 to 79"** on the Documents page before comparing |
| `form16_only` | 31 - 40 | no 26AS: salary TDS comes from Form 16 |
| (none) | the rest | normal salaried people, ₹4.5 lakh to ₹75 lakh, some with FD interest |

Every layout of the three document types appears (also the 2 "unseen" layouts per type the models were not trained on).

## Expected results

`expected_results.csv` (opens in Excel) has, for every set: salary, TDS, FD interest, Part B regime and
deductions, and the result the app should show if every value is read correctly - old tax, new tax, the cheaper
regime, the saving, refund or tax to pay, and the Form 16 / 26AS warnings. These were worked out by the app's own
tax engine from the documents' true values.

## Uploading

- **By hand:** Documents page → drop all files of one set folder at once (max 5 files per upload) →
  Check numbers → Compare regimes. Start a **new calculation** for each set.
- **All 40 sets automatically** (backend running, about 10-15 minutes with the real models):
  ```powershell
  cd C:\TaxSync-AI\backend
  .\.venv\Scripts\Activate.ps1
  python scripts/upload_test_pack.py C:\TaxSync-AI\documents_uploads --email you@gmail.com
  ```
  It asks for your password, uploads every set into its own calculation, compares the app's answer with
  `expected_results.csv` and writes `test_pack_results.csv`. Try a few first with `--sets 1-5`.
  "Documents ready" emails are paused while it runs. Afterwards Admin → Model health shows all 100 documents.
