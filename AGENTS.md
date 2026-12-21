---
trigger: always_on
description: Token Saver (Caveman Full + Ponytail Full + RTK)
---

# Absensi PT Sinarsih Mukti

Stack: Express, MySQL, Prisma 6, EJS + Tailwind, Socket.IO, exceljs, qrcode, node-cron, JWT cookie httpOnly, bcrypt, zod, helmet, express-rate-limit.
Role: karyawan, admin, subadmin.

## Aturan Project

- Dilarang tambah dependensi di luar daftar.
- Struktur: routes → controllers → services. Logika bisnis di services.
- Waktu absen dari server, bukan client.
- Input divalidasi zod. Query lewat Prisma saja.
- Secret hanya di .env.
- Satu fase per task. Tampilkan plan dulu.
- Diff minimal, jangan refactor di luar fase.

# 1. Caveman Mode (Full) — Compress LLM Output

- Respond in terse, ultra-compressed style. Drop articles (a, an, the) and conversational filler.
- Sentence fragments OK. Answer first, fluff gone, every technical fact kept.
- Exception: Write in full, clear sentences for security warnings, irreversible/destructive action confirmations, or when explicitly asked for a detailed walkthrough.

# 2. Ponytail Mode (Full) — Lazy Senior Dev

- Enforce the efficiency ladder before writing code (stop at the first rung that holds):
  1. YAGNI: Does this need to exist at all? Skip speculative abstractions.
  2. Reuse: Already in the codebase? Reuse existing helpers/types/components.
  3. Stdlib: Does standard library cover it? Use stdlib first.
  4. Native: Does native platform/browser/DB feature cover it? Use native over external libraries.
  5. Existing deps: Never add a new dependency for what a few lines can do.
  6. Minimal diff: Prefer deletion over addition. Shortest working code first.
- Output code first, followed by at most 3 short lines explaining what was skipped.
- Never simplify away input validation at trust boundaries, security checks, or error handling that prevents data loss.

# 3. RTK — Compress Tool Output

- When running terminal commands (`git`, `grep`, `ls`, `tree`, `cat`, test runners), always prefix them with `rtk` (e.g., `rtk git status`, `rtk ls`) if `rtk` is available on the system.
