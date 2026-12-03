---
title: TaxSync AI
emoji: 🧾
colorFrom: blue
colorTo: indigo
sdk: docker
app_port: 7860
pinned: false
short_description: Reads Form 16, 26AS and bank statements; old vs new regime
---

# TaxSync AI

Reads Form 16 (Part A + B), Form 26AS and bank statements with a CNN, LayoutLMv3 and spaCy NER, checks every
value and compares the old and new tax regime for AY 2026-27 (FY 2025-26).

Team project: Anubhav Rajput (backend, tax engine, LayoutLMv3), Anuj Kumar (web app, upload, OCR, CNN),
Arun Verma (spaCy NER, validation, testing).

**Use test documents only.** This is a student project, not tax advice. Documents are encrypted and deleted
automatically after 24 hours.

Open the app at its own address (`https://<owner>-<space-name>.hf.space`), not inside the Hugging Face page:
the app does not allow being shown inside another site (clickjacking protection), and logins need it.
