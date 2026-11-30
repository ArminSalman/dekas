# Waiter Management Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Masaüstünde manuel masa atama ve silmede otomatik dağıtımla garson kaldırma.

**Architecture:** Demo domain ve Supabase personel RPC aynı davranışı sağlar. Kaldırma geçmiş kayıtlarını tutar; tek ileri migration erişim, bildirim ve devir tutarlılığını korur.

**Tech Stack:** React, TypeScript, PostgreSQL, Vitest/PGlite, Electron.

**Spec:** docs/superpowers/specs/2026-11-22-waiter-management-design.md

## Global Constraints

- Uygulanmış SQL dosyaları değiştirilmez.
- Geçmiş siparişlerin garsonu korunur.
- Yalnız personel, kendi restoranında, çevrimiçiyken işlem yapar.
- Masası varken devralacak aktif garson yoksa silme atomik reddedilir.

## Review Focus

- Boş masaya elle atama ve yeniden açılan demo kaydı.
- A → B → A devrinde yeni push ve eski işlerin geçersiz kalması.
- Silinen kullanıcının diğer restoran üyeliğinin korunması.
- Son aktif garson silinmesinde hiçbir verinin kısmen değişmemesi.
- Eski atama üzerinden gelen manuel komutun reddedilmesi.

### Task 1: Domain, persistence and server behavior

**Files:** src/domain.ts, src/storage.ts, tests/waiter-management.test.ts, tests/waiter-management-database.test.ts, supabase/migrations/202611220001_waiter_management.sql

**Interfaces:** assignWaiter(state: State, tableId: number, waiterId: string, expectedAssignmentVersion?: number): State; deleteWaiter(state: State, id: string): State; Waiter.deleted?: boolean. staff_command adds assignWaiter {tableId,waiterId,expectedWaiterId,expectedAssignmentVersion} and deleteWaiter {id}. staff_snapshot retains archived waiter names with deleted flag.

- [x] Write regression tests for manual empty/occupied assignment, history, balanced removal, invalid targets/offline, no recipient, persistence, restaurant/role checks, membership/device isolation and repeated assignment notification generations.
- [x] Run `npm test -- tests/waiter-management.test.ts tests/waiter-management-database.test.ts` and observe missing-feature failures.
- [x] Implement domain functions, validation and forward migration. Serialize server mutations with restaurant lock. Disable only linked restaurant devices, remove waiter membership, preserve Auth user. Increment table assignment generation to invalidate obsolete push jobs.
- [x] Run the targeted tests and existing mobile database tests, expect all pass.

### Task 2: Desktop controls and delivery

**Files:** src/App.tsx, src/WaiterAssignment.tsx, src/styles.css, src/DeleteWaiterDialog.tsx, tests/waiter-management-smoke.mjs, PROJECT_CONTEXT.md, USER_CHECKLIST.md, SUPABASE_SETUP.md

**Interfaces:** Consume Task 1 commands through existing RemoteProps.command and domain methods through mutate. Assignment control receives selected table/current state; deleted records remain available only for historical name lookup.

- [x] Write UI regression test for selecting a new waiter and delete confirmation, including stale assignment payload, offline and archived exclusion. Run and observe missing UI failures.
- [x] Add table assignment select/button and waiter removal confirmation with redistribution explanation. Existing native dialog handles focus/Escape. Hide removed waiters and explain no-recipient failures.
- [x] Run `npm test`, `npm run build` and mobile typecheck. Run relevant UI smoke and inspect both themes.
- [x] Obtain one fresh independent review, resolve important findings and record verification.
- [x] Update project status and exact forward migration instructions. Do not silently apply old migrations or claim cloud deployment/old EXE includes these changes. Leave changes reviewable in current feature checkout.

## Verification and delivery — 22 November 2026

- Initial 10 domain/SQL regressions failed for the missing functions/commands; implementation made them pass. UI smoke initially failed because Atanacak garson did not exist.
- Independent review found lock inversion on registration/removal, stale A → B → A manual commands, mixed snapshot reads and lost cancel focus. A stale-generation SQL regression failed before the fix. All four findings were resolved.
- Final unit/SQL suite: 75 tests pass. Desktop TypeScript/Vite production build passes with the existing >500 kB bundle warning. Mobile TypeScript passes.
- Chrome with actual PostgreSQL/PGlite passes manual assignment, conflict handling, cancel/confirm/focus, redistribution, calls, removed waiter filtering, offline/reload and both themes. Hosted Auth/HTTP transport is simulated. Existing mobile SQL tests now run through the forward migration as well.
- Forward migration applied in dekas-dev via SQL Editor; existing migrations were not rerun. Staff-role read returned 12 tables and assignmentVersion/deleted fields; anon staff_command execute privilege is false. No real waiter was removed for testing. Evidence: artifacts/waiter-management-supabase.png. Concurrent real PostgreSQL sessions and physical mobile reassignment remain untested.
- Windows package created separately at release/waiter-management-20261122/Dekas-win32-x64/Dekas.exe. Package excludes mobile native caches/config and uses the current LAN QR root http://192.168.1.169:3000. Old running package remains intact. APK unchanged; real push setup still pending.
- Packaged EXE launched successfully with an isolated profile and displayed the real-config login screen. ASAR inspection confirmed the new controls/version checks/current QR root and absence of mobile files. No live login or data mutation was performed in that package check.
- The user subsequently requested a Git push on 22 November. This delivery includes feature sources, tests, the forward migration and updated documentation on codex/qr-web-integration. Packages and local configuration remain Git-ignored.

## 1 Aralık 2026 — kullanıcı testleri

1 Aralık 2026: kullanıcı üç temel testin başarılı olduğunu bildirdi: Ahmet’e manuel masa atama ve Android’de görüntüleme, başka garsona devir ve geri atama, deneme garsonunu silerek otomatik masa dağıtımı. Açık sipariş/çağrı devri, geçmiş kayıtlar, silinen profilin erişimi ve son aktif garson koruması ayrı ayrı fiziksel olarak doğrulanmadı. FCM v1/Expo ve Supabase push altyapısı henüz tamamlanmadı.
