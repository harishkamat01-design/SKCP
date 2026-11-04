# SKCP — Code Cleanup Plan

**Project:** Shree Kundodari Cement Products (SKCP)
**Phase:** Phase 1 — Audit and Planning
**Status:** Audit findings consolidated; cleanup scope awaiting final approval
**Source of truth:** https://github.com/harishkamat01-design/SKCP

---

## 1. Purpose

Improve the maintainability, consistency, and reliability of SKCP without disturbing existing tested business functionality.

The application must remain practical and easy for the business owner to use. Cleanup is intended to improve the existing React, Spring Boot, and PostgreSQL application—not redesign or rewrite it unnecessarily.

## 2. Cleanup Scope

- [x] Identify large frontend files and candidates for repeated logic.
- [x] Scan for repeated CSS selectors and styling candidates.
- [x] Identify existing reusable UI components and hooks.
- [x] Review backend service, validation, mapping, and legacy-code candidates.
- [x] Review project structure, build configuration, and testing limitations.
- [x] Record Payment and Payment Allocation integrity risks for further verification.
- [ ] Approve the final cleanup scope and priorities.
- [ ] Implement approved changes incrementally.
- [ ] Perform final regression testing and documentation.

Detailed findings are recorded in `docs/CODE_AUDIT_REPORT.md`.

## 3. Agreed Workflow

1. Audit the project before changing application code.
2. Record findings in `docs/CODE_AUDIT_REPORT.md`.
3. Review findings and finalize this cleanup plan.
4. Agree on the exact scope of each change before implementation.
5. Make one logical, reversible change at a time.
6. Review the Git diff and test the affected functionality.
7. Verify relevant business workflows and existing behavior.
8. Obtain approval before committing each completed change.
9. Update `docs/CODE_CLEANUP_CHANGELOG.md` with the change, tests, results, commit, and rollback instructions.
10. Complete final verification and update project documentation.

## 4. Constraints and Rules

- **Source of truth:** GitHub repository linked above.
- Preserve existing business rules, API contracts, database relationships, and tested functionality.
- Do not assume similar-looking code has identical behavior.
- Do not rewrite large files solely because they are large.
- Do not remove commented legacy code or backups until their purpose and active-code alternatives have been verified.
- Keep business logic in the backend service layer.
- Preserve server-side calculation and validation of derived values.
- Preserve established soft-delete and error-response behavior.
- Keep the existing React, Spring Boot, and PostgreSQL architecture.
- Keep module CSS alongside its JSX component.
- Preserve existing light/dark theme behavior and module color conventions.
- Protect the Production → Curing Stock → Finished Goods Stock workflow.
- Protect the Order → Payment → Payment Allocation workflow.
- Avoid unnecessary dependencies and broad refactors.
- Keep changes small, testable, and reversible.
- Do not commit unrelated changes together.
- Do not amend or replace the existing recovery checkpoint.

## 5. Pre-Cleanup Recovery Checkpoint

- **Commit:** `0152c8faf2cf62551b0f8f574526ef4f662f5939`
- **Commit message:** `chore: save latest working SKCP version before code cleanup`
- **Purpose:** Recovery point before cleanup begins.
- **Preservation rule:** Do not amend, replace, or remove this checkpoint.

### Recorded Git state

The most recent check reported:

```text
?? docs/CODE_AUDIT_REPORT.md
?? docs/CODE_CLEANUP_PLAN.md
```

These are untracked documentation files. The current application source has not been changed as part of this audit.

Before the first application-code change, recheck the Git status, current commit, and remote branch state. Preserve both documentation files.

## 6. Consolidated Audit Findings

| ID | Area | Finding | Proposed action | Status |
|---|---|---|---|---|
| AUD-001 | Frontend structure and logic | Large components and repeated helper names are maintenance candidates; matching names do not prove identical behavior. | Compare implementations and refactor only where justified. | Reviewed; approval pending |
| AUD-002 | CSS and styling | Repeated selectors need cascade review. Payment CSS appears absent from the inspected production bundle. | Investigate the Payment stylesheet import first; verify any CSS consolidation carefully. | High-confidence issue identified; fix not yet approved |
| AUD-003 | Shared UI components | Shared components and hooks already exist; some legacy commented code remains. | Reuse existing components where behavior matches; avoid competing abstractions. | Reviewed; approval pending |
| AUD-004 | Backend services | Large services, debug output, and commented legacy implementations are cleanup candidates. | Verify active behavior, business rules, and tests before changing code. | Reviewed; approval pending |
| AUD-005 | Project structure and testing | Frontend build passes; the observed backend test inventory provides limited workflow coverage; bundle-size warning remains. | Add appropriate targeted coverage before backend refactoring; investigate bundle optimization separately. | Baseline recorded |
| AUD-006 | Payment and Payment Allocation | Potential risks concern payment edits/deletion with active allocations, order outstanding balance, and transaction/concurrency protection. | Clarify intended business rules and establish tests before changing backend behavior. | Investigation required |

**Important:** Audit findings are not blanket approval to implement every proposed action. Each change requires a specific scope and approval.

## 7. Proposed Phase 2 Priorities

### Priority 1 — Payment stylesheet investigation

**Audit reference:** AUD-002-01

The audit found that the active `Payment.jsx` component did not show an import for `Payment.css`, and the inspected production CSS bundle did not contain `.payment-page` selectors.

Proposed work:

1. Reconfirm the current source and stylesheet paths.
2. Approve the minimal stylesheet-import change.
3. Add the import only if the current source still confirms it is missing.
4. Run the frontend production build.
5. Verify the Payment screen in light and dark themes.
6. Review the Git diff and record the result.

No change has been made yet.

### Priority 2 — Payment and Payment Allocation integrity

**Audit reference:** AUD-006

Before modifying backend behavior:

- Define whether a payment with active allocations may be edited or deleted.
- Define whether an allocation may exceed an order's outstanding balance.
- Verify transaction boundaries and concurrent allocation behavior.
- Establish tests for payment creation, updates, soft deletion, allocation, and status calculations.

Do not change business rules based only on an unverified risk.

### Priority 3 — Legacy code and repeated logic

**Audit references:** AUD-001, AUD-003, AUD-004

- Inspect one file or helper at a time.
- Compare input/output behavior, date handling, validation, and error behavior.
- Preserve active business logic.
- Remove code only after confirming it is obsolete and the change is approved.

### Priority 4 — CSS consolidation and bundle optimization

**Audit references:** AUD-002, AUD-005

- Inspect repeated selector declarations and cascade order.
- Verify affected screens, modals, responsive layouts, and themes.
- Investigate large JavaScript chunks separately from correctness-sensitive fixes.
- Do not mix unrelated styling and backend changes into one commit.

## 8. Protected Business Workflows

### 8.1 Production → Curing Stock → Finished Goods Stock

Preserve these established rules:

- Production creation transactionally creates exactly one linked Curing Stock record.
- Expected ready date is production date plus three days.
- The owner manually changes curing status; no automatic scheduler is introduced.
- A record cannot become `READY` before its expected ready date.
- Finished-goods transfer must succeed before the status becomes `MOVED`.
- Duplicate transfers and invalid reverse transitions must remain prevented.

The Finished Goods Stock workflow was previously reported as tested successfully. Avoid unnecessary changes to this flow.

### 8.2 Order → Payment → Payment Allocation

Preserve existing safeguards:

- Payment and order must be active.
- Payment and order must belong to the same customer.
- Allocation amounts must be positive.
- Allocation must respect the existing payment-balance validation.
- Updating an allocation must exclude its existing amount from the recalculation.
- Soft-delete behavior and status calculations must remain consistent.

Any additional restrictions require confirmation of the intended business rules and appropriate tests.

### 8.3 Other protected rules

- Preserve the validated Module 3 relationship count of 19 relationships: 3 one-to-one and 16 one-to-many, unless an explicit redesign is approved.
- Calculate derived purchase values on the server; do not trust client-submitted derived totals.
- Preserve finalized API response, error, and exception contracts.
- Preserve the established soft-delete contract and duplicate-delete behavior.
- Preserve login requirements, order creation behavior, and `yyyy-MM-dd` date handling.
- Preserve existing tested UI fixes, module colors, and theme behavior.
- Keep the application father-friendly and avoid unnecessary redesign.

## 9. Testing and Verification Requirements

For every approved change:

- Record the current Git checkpoint and working-tree status.
- Identify the specific behavior that must remain unchanged.
- Run the relevant targeted test or tests.
- Run the frontend production build for frontend changes.
- Run the relevant backend tests for backend changes.
- Verify affected screens, APIs, and business workflows.
- Review `git diff` for unintended changes.
- Record test results accurately; do not treat a successful build as proof of business correctness.
- Obtain approval before committing.

The recorded baseline includes a successful frontend production build and a successful backend Maven test run with one context-load test. That baseline does not establish comprehensive end-to-end test coverage.

## 10. Change Log

The detailed record of implemented changes will be maintained separately in:

`docs/CODE_CLEANUP_CHANGELOG.md`

For each approved change, record:

- **Change ID:**
- **Date:**
- **Audit reference:**
- **Module / layer:**
- **Files affected:**
- **Existing problem and evidence:**
- **Approved solution:**
- **Reason for change:**
- **Tests performed:**
- **Test results:**
- **Git commit hash:**
- **Rollback instructions:**

Do not mark a change complete until the relevant verification has passed.

## 11. Phase Completion Checklist

### Phase 1 — Audit and planning

- [x] Record the pre-cleanup Git checkpoint.
- [x] Consolidate audit findings in `docs/CODE_AUDIT_REPORT.md`.
- [x] Review frontend, CSS, shared components, backend, and testing candidates.
- [x] Record Payment and Payment Allocation risks.
- [x] Record the current build/test baseline.
- [ ] Confirm final approval of this cleanup plan.
- [ ] Agree on the first specific Phase 2 change.

### Phase 2 — Controlled cleanup

- [ ] Recheck Git state before changes.
- [ ] Implement one approved logical change.
- [ ] Review the diff and run relevant tests.
- [ ] Verify protected workflows.
- [ ] Record the outcome in the changelog.
- [ ] Commit only after successful verification and approval.
- [ ] Repeat for each separately approved change.

### Final verification

- [ ] All approved changes are implemented.
- [ ] Affected frontend behavior is tested.
- [ ] Affected backend APIs and workflows are tested.
- [ ] No unintended database or API contract changes occurred.
- [ ] Git working-tree state is reviewed.
- [ ] Documentation is updated.
- [ ] Final cleanup summary is recorded.

## 12. Current Status

**Phase 1:** Audit findings consolidated. Final plan approval remains pending.

**Phase 2:** Not started. No application-code change is authorized by this document.

**Next proposed action:** Review and approve the narrow Payment stylesheet-import fix under AUD-002-01 after confirming the current Git state and source files.

**Repository safety:** Preserve the existing recovery checkpoint and both Markdown documentation files. No application-source changes should be made until the first Phase 2 change is explicitly approved.
