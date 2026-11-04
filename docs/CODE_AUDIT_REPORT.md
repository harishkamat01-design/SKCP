
> **Important:** Re-check `git status`, `HEAD`, and remote state before any future changes. The information above is the recorded baseline from the audit conversation, not a live check of the repository at the time this report is saved.

### Build and tests

**Frontend production build:** Passed.

- Vite 8.2.1
- 272 modules transformed
- Reported output included:
- CSS bundle: approximately 305.41 kB
- Main JavaScript bundle: approximately 997.59 kB
- Vite emitted a warning that chunks exceed 500 kB after minification. This is a performance investigation candidate, not a build failure.

**Backend Maven test:** Passed.

- Test class: `com.skcp.BackendApplicationTests`
- Tests run: 1
- Failures: 0
- Errors: 0
- Skipped: 0
- Build: `BUILD SUCCESS`

The backend test establishes that the Spring application context loaded in that test run. It does not prove the API, database-integrity rules, or critical business workflows pass end-to-end tests.

**Root npm test script:** The root `package.json` contains a placeholder test script that exits with an error stating no test is specified. This is a tooling limitation, not evidence of an application test failure.

## 4. Findings

Finding statuses used in this report:

- **Confirmed observation:** directly supported by a scan, source excerpt, or test output described in the audit.
- **Potential risk:** source review suggests a possible problem, but expected behavior or full execution context has not been established.
- **Needs verification:** insufficient evidence to decide safely.
- **Recommendation:** proposed action only; it is not authorization to change code.

### AUD-001 --- Frontend structure and repeated logic

#### AUD-001-01 --- Large frontend source files

**Status:** Confirmed observation
**Priority:** Medium --- maintainability

Reported examples:

- `frontend/src/components/application/reports/Reports.jsx` --- approximately 5,709 lines
- `frontend/src/styles.css` --- approximately 4,409 lines
- `frontend/src/components/procurement/purchase/Purchase.jsx` --- approximately 3,491 lines
- `frontend/src/components/production/attendance/Attendance.jsx` --- approximately 2,816 lines
- `frontend/src/components/production/production/Production.jsx` --- approximately 2,674 lines
- `frontend/src/components/sales/order/Order.jsx` --- approximately 2,607 lines
- `frontend/src/components/application/statements/Statements.jsx` --- approximately 2,407 lines

Large files can make changes and review more difficult, but file length alone does not establish that a rewrite or split is needed.

**Recommendation:** Prefer small, behavior-preserving extraction only where a clear responsibility boundary exists. Do not rewrite whole modules.

#### AUD-001-02 --- Repeated helper and handler names

**Status:** Confirmed scan result; functional duplication needs verification
**Priority:** Medium

Repeated names included `formatDate`, `formatCurrency`, `formatDateTime`, `closeViewModal`, `closeDeleteModal`, `handleEditChange`, `handleAddChange`, `getSortIndicator`, and related handlers.

**Risk:** Similar names can hide differences in date parsing, locale, empty values, currency formatting, validation, and module-specific behavior.

**Recommendation:** Compare implementations before proposing a shared helper. Add or run tests for edge cases before consolidating any behavior.

#### AUD-001-03 --- Debug and unfinished-work markers

**Status:** Confirmed scan result; each match needs review
**Priority:** Low to medium

A read-only scan found 68 matches for debug/TODO-style markers in active-source files under the scan's filters. Examples included `console.log`, `console.debug`, `debugger`, `TODO`, `FIXME`, and `XXX`.

The backend marker scan also found a `System.out.println` in `SupplierService.java`.

The count is a search result, not a count of confirmed defects. Some logging may be intentional or useful.

**Recommendation:** Inspect each match in context. Remove only confirmed temporary debug output; preserve meaningful error reporting and replace production console output with an agreed logging approach if needed.

### AUD-002 --- CSS and styling

#### AUD-002-01 --- Payment stylesheet not imported into the active component

**Status:** High-confidence finding based on source and production-bundle checks
**Priority:** High

Evidence recorded:

- `frontend/src/components/payment/payment/Payment.jsx` is imported by the active `frontend/src/App.jsx`.
- The first 35 lines of `Payment.jsx` showed imports for React, shared UI components, API functions, and hooks, but no `Payment.css` import.
- `frontend/src/components/payment/payment/Payment.css` exists and is tracked by Git.
- `Payment.css` defines many `.payment-page` selectors for forms, tables, cards, buttons, pagination, and dark-theme styling.
- No active-source import/reference to `Payment.css` was found by the filename scan.
- The inspected production CSS bundle returned zero matching lines for `.payment-page`.
- The global `styles.css` search found `.payment-status`, but no matching `.payment-page` selectors.

**Assessment:** The dedicated Payment CSS is not present in the inspected production CSS bundle. This is strong evidence that the Payment module's intended styles are not being loaded through the expected stylesheet.

**Recommendation:** After the cleanup plan is approved, consider restoring the import in `Payment.jsx` as a small, isolated change. Then run the production build and visually verify the Payment module in light and dark themes. Do not delete `Payment.css`.

#### AUD-002-02 --- Repeated selector definitions in global CSS

**Status:** Confirmed repeated selector definitions; impact needs verification
**Priority:** Medium

Examples reported from `frontend/src/styles.css`:

- `.skcp-login-card` --- five occurrences
- `.customer-modal-head`, `.customer-modal`, `.customer-modal-overlay`, `.customer-modal-footer`, `.customer-modal-body` --- four occurrences each
- `.dashboard-stock-grid` --- four occurrences
- `.dashboard-kpi-grid` and `.summary-grid` --- three occurrences each

A line-oriented selector scan identifies repeated definitions, but does not establish whether declarations conflict, intentionally override earlier rules, or apply under different conditions.

**Recommendation:** Inspect declarations and order in context before merging. Verify login, dashboard, customer modals, light/dark themes, and responsive layouts after any approved CSS change.

#### AUD-002-03 --- Historical CSS backups

**Status:** Confirmed observation
**Priority:** Low

Historical/backup files include multiple dashboard stylesheet backups and other before/backup copies. Some are ignored by Git; some older UI files are tracked in historical locations. Two dashboard backup CSS files were reported to have identical SHA-256 hashes.

**Recommendation:** Keep these files during audit and approval. Later decide whether each should be retained, archived, or removed. Do not delete ignored files just because they are untracked or ignored.

#### AUD-002-04 --- Other module stylesheet references

**Status:** Confirmed scan result within the scan's limits
**Priority:** Low

The active-source filename scan found references for the other listed module CSS files, including `RawMaterialStock.css`, which was initially missed by a narrower scan because the import is written as `import"./RawMaterialStock.css";` without a space.

**Recommendation:** Do not flag `RawMaterialStock.css` as unused. A filename search is not a complete dependency-graph analysis, so final conclusions should be based on actual imports/build behavior.

### AUD-003 --- Shared UI components and hooks

**Status:** Existing shared components confirmed; consistency and duplication need verification
**Priority:** Medium

Shared components and hooks identified include:

- `frontend/src/components/ui/common/DeleteConfirmModal.jsx`
- `frontend/src/components/ui/common/DetailGrid.jsx`
- `frontend/src/components/ui/common/FormModal.jsx`
- `frontend/src/components/ui/common/Modal.jsx`
- `frontend/src/components/ui/common/ViewModal.jsx`
- `frontend/src/components/ui/Pagination.jsx`
- `frontend/src/hooks/usePagination.js`
- `frontend/src/hooks/useTableSort.js`

`FormModal.jsx` contains a commented legacy duplicate implementation. That is commented code, not evidence of two active exported implementations.

**Recommendation:** Prefer existing shared components when their behavior genuinely matches. Before standardizing any module, compare validation, accessibility, scrolling, theme behavior, callbacks, and modal close behavior. Avoid creating competing shared abstractions.

### AUD-004 --- Backend services, validation, mapping and legacy code

#### AUD-004-01 --- Commented legacy implementations

**Status:** Confirmed observation
**Priority:** Medium

Source reviews identified commented older implementations in several services/controllers, including examples such as `CustomerService`, `CustomerController`, `PurchaseItemController`, `PurchaseItemService`, `LabourService`, `ProductService`, and `RawMaterialService`.

In the supplied `PurchaseItemService` snapshot, active logic was followed by large commented older implementations. Older variants differed in behaviors such as how inactive items contribute to totals and whether deletion is physical or soft.

**Recommendation:** Do not remove comments until the active implementation and relevant business rules have been confirmed. If approved, clean one file at a time and run its relevant tests.

#### AUD-004-02 --- Supplier debug output

**Status:** Confirmed observation
**Priority:** Low

`backend/src/main/java/com/skcp/service/SupplierService.java` contains a `System.out.println` call, according to the source scan.

**Recommendation:** Inspect the output's purpose. If it is temporary debugging, remove it or replace it with appropriate structured logging as a separate approved change. Preserve useful operational diagnostics.

#### AUD-004-03 --- Repeated service patterns and long services

**Status:** Confirmed patterns; consolidation needs verification
**Priority:** Medium

A service inventory showed variation in file sizes, transactional annotations, mapper calls, active-record filtering, and exception handling. `PurchaseItemService.java` was particularly long in the supplied local snapshot.

**Recommendation:** Do not make broad service abstractions based only on repeated syntax. Compare validation, transaction boundaries, exception behavior, soft-delete rules, and database interactions first.

### AUD-005 --- Project structure, dependencies and testing

#### AUD-005-01 --- Frontend bundle size warning

**Status:** Confirmed build warning
**Priority:** Medium --- performance, separate from correctness

The successful Vite build reported a main JavaScript bundle of approximately 997.59 kB and warned about chunks over 500 kB after minification.

**Recommendation:** Investigate lazy loading and bundle composition separately after correctness-sensitive cleanup. Do not undertake broad bundler changes as part of a small CSS fix.

#### AUD-005-02 --- Backend test coverage is limited in the observed test inventory

**Status:** Confirmed observation from the inspected test inventory
**Priority:** High before backend refactors

The identified test file was `BackendApplicationTests.java` with a single `contextLoads()` test. That test passed, but it does not establish business-rule or API workflow coverage.

**Recommendation:** Before backend refactoring, identify existing tests across the full repository and add targeted tests for the affected business behavior. Do not assume the single context-load test covers service behavior.

#### AUD-005-03 --- Root npm test script is a placeholder

**Status:** Confirmed observation
**Priority:** Low

The root package test script prints `Error: no test specified` and exits with status 1. The frontend package provides a production build script.

**Recommendation:** Do not use the placeholder root test as an application test result. Decide separately whether a proper frontend test framework is needed; avoid adding dependencies without a clear benefit.

#### AUD-005-04 --- Git baseline and generated outputs

**Status:** Baseline previously checked; must be refreshed before future edits
**Priority:** High for change control

The prior checks showed generated `frontend/dist`, `frontend/node_modules`, and `backend/target` were ignored/untracked by Git, while `docs/CODE_CLEANUP_PLAN.md` was the only reported untracked item.

**Recommendation:** Re-run `git status`, `git rev-parse HEAD`, and remote comparison immediately before making changes. Preserve the checkpoint and existing cleanup-plan file.

### AUD-006 --- Order → Payment → Payment Allocation integrity review

**Status:** Potential risks identified from supplied source excerpts; business expectations and full execution context need verification
**Priority:** High --- integrity-sensitive workflow

#### AUD-006-01 --- Updating payment customer or amount when allocations exist

The supplied `PaymentMapper.updateEntity()` changes the payment's customer, date, amount, mode, reference, receiver, and remarks. The supplied `PaymentService.updatePayment()` excerpt did not visibly show a guard for existing active allocations when changing customer or amount.

**Potential risk:** Existing allocations may no longer be consistent with the edited payment or customer.

**Verification needed:** Define whether changing customer or lowering the payment amount below the total allocated amount is permitted, and what should happen when allocations already exist.

#### AUD-006-02 --- Deleting a payment with active allocations

The supplied `PaymentService.deletePayment()` soft-deletes the payment by setting its status to `INACTIVE`. No guard for active allocations was visible in the supplied excerpt.

**Potential risk:** Active allocations could refer to a payment that is no longer active.

**Verification needed:** Confirm the intended business policy: prohibit deletion while active allocations exist, cascade/soft-delete related allocations, or permit a different documented behavior. Do not invent a policy during cleanup.

#### AUD-006-03 --- Allocation versus order outstanding balance

The supplied `PaymentAllocationService` checks that the allocation amount is positive, that payment and order are active, that they belong to the same customer, and that the payment's remaining amount is sufficient. No order outstanding-balance validation was visible in the supplied create/update excerpts.

**Potential risk:** An order could be allocated more than its outstanding balance if that is prohibited by the intended business rule.

**Verification needed:** Confirm whether over-allocation is allowed by design, then test creation, update, multiple payments against one order, and payment allocations spanning multiple orders.

#### AUD-006-04 --- Transaction and concurrency protection

The supplied excerpts did not show service-level `@Transactional` annotations on `PaymentService` or `PaymentAllocationService`.

**Potential risk:** Concurrent create/update requests could pass validation against the same prior balance. The excerpts alone do not establish the full transaction configuration or prove a race condition.

**Verification needed:** Inspect repository transaction configuration and entity locking/constraints; add concurrency safeguards only if the business requirements and actual persistence behavior warrant them.

#### AUD-006-05 --- Allocation totals scan all rows

The supplied services use `findAll()` followed by Java filtering and summing for active allocations.

**Status:** Efficiency candidate, not a confirmed performance defect.

**Recommendation:** Consider repository-level queries or aggregates only after correctness tests exist and the scale justifies the change. Preserve decimal precision and active-record filtering.

### Existing safeguards to preserve

The supplied excerpts showed these existing safeguards:

- Same-customer validation between payment and order
- Positive allocation amount validation
- Active parent payment/order checks
- Allocation limit based on remaining payment amount
- Update calculation excludes the current allocation
- Soft-delete behavior and duplicate-delete handling
- Payment status derived from active allocations

These must not be weakened by any approved cleanup.

## 5. Critical business workflows and frozen rules

### Workflow A --- Production → Curing Stock → Finished Goods Stock

The prior source review described the following existing behavior:

- Production creation is transactional and creates exactly one linked curing-stock record.
- Expected ready date is production date plus three days.
- Curing status changes are manual; there is no automatic status scheduler.
- Transition to `READY` before the expected ready date is prohibited.
- Stock transfer happens as part of the successful transition, and status becomes `MOVED` only after successful transfer.
- Duplicate transfer and invalid reverse transitions are prevented.
- Existing Finished Goods Stock tests were reported as passing.

**Preservation rule:** Avoid unnecessary changes to this workflow. Source review is not a substitute for a fresh end-to-end regression test after any related change.

### Workflow B --- Order → Payment → Payment Allocation

**Preservation rule:** Keep existing API contracts, relationships, active-record behavior, same-customer checks, positive amount validation, payment allocation limits, and status calculations. Clarify the order-balance and payment-edit/delete policies before changing them.

### Other business rules to preserve

- Preserve the frozen Module 3 relationship count: 19 relationships (3 one-to-one and 16 one-to-many), unless an explicit redesign is approved.
- Keep business logic in backend services.
- Do not trust client-calculated derived values; for example, purchase item line amount is quantity × unit price, and purchase totals derive from saved items.
- Preserve finalized API response/error and exception behavior.
- **Soft-delete contract:** active-to-inactive returns the established successful response; repeated delete of an inactive record is a conflict; missing records return not found.
- Preserve login requirements and response fields, order creation's required transport mode and transactional first delivery creation, and `yyyy-MM-dd` date handling.
- Preserve father-friendly UI, existing module colors, theme behavior, and tested module fixes.
- Keep each module's CSS alongside its JSX component.

## 6. Proposed priority order

This is a proposal for approval, not authorization to edit files.

| Priority | Work item | Reason | Gate before action |
| :--- | :--- | :--- | :--- |
| 1 | Payment stylesheet import | Narrow, evidence-backed frontend issue | Approve specific change; build and visually test light/dark themes |
| 2 | Payment/allocation behavior tests and rule clarification | Integrity-sensitive workflow | Define intended behavior before modifying services |
| 3 | Commented legacy code cleanup | Could reduce file size and confusion | Confirm active code and preserve behavior; one file at a time |
| 4 | Repeated CSS and helper review | Potential maintainability improvement | Compare declarations/behavior; targeted regression tests |
| 5 | Backup retention review | Reduce clutter only after verification | Decide archive/removal policy; preserve rollback options |
| 6 | Bundle optimization | Performance warning, separate concern | Measure and plan separately; avoid mixing with correctness fixes |

## 7. Phase 1 completion checklist

- [x] Initial repository and Git baseline recorded in the audit conversation
- [x] Frontend structure and large-file candidates reviewed
- [x] CSS import references and repeated selector candidates scanned
- [x] Payment stylesheet absence checked against the production CSS bundle
- [x] Shared UI components and hooks inventoried
- [x] Backend service patterns and legacy commented implementations reviewed from supplied source
- [x] Critical workflow risks documented
- [x] Frontend build and backend test baseline recorded
- [ ] User reviews and approves the final cleanup plan
- [ ] Re-check Git state and repository baseline before the first code change
- [ ] Agree on the first small, reversible change
- [ ] Record the first change in the changelog before implementation

## 8. Change-control and rollback requirements

For every approved Phase 2 unit, record:

- Change ID and date
- Module/layer and affected files
- Existing problem and evidence
- Approved solution and reason
- Tests to run
- Test results
- Commit hash after approval
- Rollback procedure

For each unit:

1. Recheck Git status and checkpoint.
2. Make one logical change only.
3. Review `git diff`.
4. Run the targeted tests and required build.
5. Verify affected UI/API behavior and protected workflows.
6. Review the result with the user.
7. Commit only after successful verification and explicit approval.

Do not amend or replace the existing checkpoint. Do not combine unrelated CSS, backend, and dependency changes into a single cleanup unit.

## 9. Final status

**Phase 1:** Audit findings consolidated for review. The user has indicated approval of the audit report as a basis for finalizing the cleanup plan. The cleanup plan and individual changes still require the agreed approval process.

**Phase 2:** Not started. No application-source change is authorized by this report.

**Repository caution:** The latest recorded Git status showed only `?? docs/CODE_CLEANUP_PLAN.md`. Preserve this existing untracked file untouched until the plan is deliberately finalized. This report itself was drafted from the audit conversation and has not been independently checked against a live local repository in the act of writing it.
---

# Phase 1 Audit Completion Addendum
Date: 2026-10-31

This addendum incorporates the backend architecture and database checks completed after the original report was drafted. Where this addendum conflicts with an earlier observation, this addendum records the later verification.

## A. Updated finding statuses

### AUD-002-01 - Payment stylesheet import

**Status: RESOLVED**

The missing stylesheet import was subsequently corrected and committed.

- File: `frontend/src/components/payment/payment/Payment.jsx`
- Verified import: `import "./Payment.css";`
- Commit: `d76e172`
- Commit message: `fix(payment): import payment page styles`

The import is present in the current working copy. A visual check of the Payment page in light and dark themes remains a separate verification item unless already completed.

Remove this item from the pending cleanup priority list.

### AUD-006-04 - Payment transaction annotations

**Updated status: Earlier observation superseded by later source scan.**

A later scan of service-layer transaction annotations identified annotations in both:

- `PaymentService.java`
- `PaymentAllocationService.java`

The earlier statement that service-level transactional annotations were not shown is therefore outdated.

This finding must not be treated as proof that all payment and allocation operations have adequate transaction or concurrency protection. The current payment changes and the intended business rules still require targeted testing.

## B. Backend architecture audit

### B.1 Package structure

The reviewed backend source contained 215 Java files across these packages:

| Package | Files |
|---|---:|
| common | 2 |
| config | 6 |
| controller | 21 |
| dto | 78 |
| entity | 20 |
| enums | 5 |
| exception | 4 |
| mapper | 19 |
| repository | 20 |
| service | 20 |
| **Total** | **215** |

The DTO package is organised into request and response folders for 20 business modules. The corresponding module coverage is consistent.

### B.2 Layer separation

**Confirmed positive observations:**

- Controllers use constructor-injected services.
- The reviewed controller scan did not identify direct repository, EntityManager, or JdbcTemplate access.
- Service classes use constructor injection for repository dependencies.
- Business operations and persistence responsibilities are primarily handled in the service layer.
- There are 20 entity classes and 20 corresponding repositories.
- There are 19 mapper classes; the absence of a dedicated UserMapper is not, by itself, a defect.
- HealthController has no corresponding HealthService; this is reasonable for a simple health endpoint.

DeliveryItem, OrderItem, and PurchaseItem have dedicated controller/service/repository layers. Their necessity can be reviewed during future logical cleanup, but no defect is confirmed.

### B.3 Commented legacy implementations

Source inspection confirmed that some files retain older implementations inside block comments. AuthService and CustomerService were directly inspected, and earlier reviews identified similar patterns in other services and controllers.

These are maintenance candidates, not active runtime duplication.

**Recommendation:** Remove commented legacy implementations only after confirming the active implementation and preserving the relevant business rules. Review one logical unit at a time.

### B.4 Transaction management

The service annotation scan identified transaction annotations in:

- AttendanceService
- CuringStockService
- OrderService
- PaymentAllocationService
- PaymentService
- ProductionService
- PurchaseItemService
- PurchaseService
- RawMaterialStockService

The scan is evidence of annotation usage, not proof that every multi-step workflow has the correct transaction boundary. Commented code may also affect simple text-search results.

The inspected ProductionService confirms transactional production creation, update, and deletion. The inspected OrderService confirms transactional order creation.

Do not add or remove transaction annotations based only on a scan. Review the complete method and its business operation first.

### B.5 Production workflow source review

The inspected ProductionService implementation:

- Saves production and refreshes the database-generated cement-bag total.
- Creates exactly one linked CuringStock record in the same transaction.
- Sets the expected ready date to production date plus three days.
- Prevents duplicate linked curing records.
- Prevents production changes that conflict with an active linked curing record.
- Coordinates production cancellation and linked curing-stock deactivation.

The database also has a unique index on `curing_stock.production_id`, providing database-level protection for the one-to-one relationship.

This is consistent with the established SKCP production and curing rules. Preserve this workflow.

### B.6 Order workflow source review

The inspected OrderService confirms that order creation transactionally creates the order, its order items, and the first delivery.

The service derives bill totals from saved order items and active payment allocations.

Items requiring future policy clarification:

- Whether deactivating an order should also deactivate or otherwise handle its child records.
- Whether loading all orders and filtering active records in Java should eventually be replaced with repository-level filtering.
- Whether update and delete operations require additional explicit transaction boundaries after full method-level review.

These are review candidates, not confirmed defects.

## C. Database integrity audit

The live PostgreSQL database `skcp_db` was inspected using read-only catalog queries.

| Check | Result |
|---|---:|
| Tables | 20 |
| Foreign keys | 19 |
| Primary-key indexes | 20 |
| Additional unique constraints | 4 |
| Partial unique indexes | 2 |

### C.1 Foreign-key relationships

The 19 foreign keys connect the expected core business records:

- Attendance to Labour.
- Curing Stock to Product and Production.
- Delivery to Order.
- Delivery Item to Delivery and Product.
- Finished Goods Stock to Product.
- Order Item to Order and Product.
- Order to Customer.
- Payment to Customer.
- Payment Allocation to Payment and Order.
- Production to Asset and Product.
- Purchase to Supplier.
- Purchase Item to Purchase and Raw Material.
- Raw Material Stock to Raw Material.

The count is consistent with the previously frozen Module 3 relationship inventory of 19 relationships: 3 one-to-one and 16 one-to-many.

### C.2 Additional unique constraints

The four additional unique constraints protect:

- `app_user.username`
- `curing_stock.production_id`
- `finished_goods_stock.product_id`
- `product.product_code`

The curing and finished-goods constraints support the intended one-to-one relationships.

### C.3 Partial unique indexes

Two partial unique indexes were identified:

- `uq_attendance_active_labour_date`: one ACTIVE attendance record per labourer per date.
- `uq_raw_material_stock_active_material_date`: one ACTIVE raw-material stock record per material per date.

These indexes permit historical inactive records while protecting against duplicate active records for the same key combination.

### C.4 Customer and supplier phone numbers

No customer or supplier phone-number unique indexes were found in the inspected database index list.

The application has service-level duplicate-phone validation in the reviewed supplier/customer logic. Database-level protection against concurrent duplicate inserts may therefore be absent.

**Status: Improvement candidate, not confirmed defect.**

Before adding a database constraint, clarify whether phone numbers must be globally unique or unique only among ACTIVE records. Preserve the existing business rules and consider existing historical data.

### C.5 Schema management

The reviewed `application.properties` contains:

- `spring.jpa.hibernate.ddl-auto=update`
- `spring.jpa.show-sql=true`
- Hibernate SQL DEBUG logging
- JWT secret supplied through the `SKCP_JWT_SECRET` environment variable

The environment-based JWT secret is a positive practice.

**Improvement candidates:**

- Evaluate controlled database migrations, such as Flyway, instead of relying indefinitely on Hibernate automatic schema updates.
- Review SQL logging settings for production use.

Do not change schema-management configuration during the audit.

## D. Additional frontend audit observations

### D.1 Shared API service

`frontend/src/services/api.js` centralises authenticated API requests and common HTTP methods. Login.jsx uses a direct fetch for authentication, which is appropriate because the token is obtained during login.

The backend base URL appears separately in the API service and login code. Centralising environment-specific configuration is a future improvement candidate.

The API helper's JSON response assumptions should be tested if the application later introduces HTTP 204 or non-JSON error responses.

### D.2 Legacy UI candidates

The root-level files `frontend/src/SKCPUI.jsx` and `frontend/src/skcp2in1v13.jsx` were not found in active application imports during the reviewed source scan.

They are strong legacy/unused candidates, not approved deletion targets.

Retain historical UI backups until dependency and runtime verification is complete.

### D.3 Shared hooks and components

The shared modal family, DetailGrid, Pagination, usePagination, and useTableSort are used across multiple modules.

Preserve these shared components unless a specific functional problem is demonstrated.

A minor future improvement candidate is the descending-sort handling of null values in useTableSort.js, which may place nulls differently from ascending sorting.

### D.4 CSS and assets

Module-specific CSS is generally maintained alongside its JSX component, consistent with the project convention.

The global stylesheet remains large and contains styling from multiple areas. Any future extraction should be based on clear ownership boundaries and verified with visual regression checks.

`frontend/public/assets/Final Login page image.png` was not found in the reviewed source references. Treat it as an unused asset candidate only; do not delete it without final runtime/build verification.

## E. Updated Git baseline and change protection

The latest Git checks performed on 2026-10-31 recorded:

| Item | Observed state |
|---|---|
| Branch | `main` |
| Local HEAD | `d76e172f3d4eb381deb3718ce74a6276192ba574` |
| Remote origin/main | `0152c8faf2cf62551b0f8f574526ef4f662f5939` |
| Branch relation | Local main ahead by 1 commit |
| Modified application files | 9 |
| Untracked documentation files | 2 |

The local HEAD commit is:

`d76e172 fix(payment): import payment page styles`

The nine modified application files observed at that check were:

- `backend/src/main/java/com/skcp/dto/request/payment/PaymentCreateRequest.java`
- `backend/src/main/java/com/skcp/repository/OrderRepository.java`
- `backend/src/main/java/com/skcp/repository/PaymentAllocationRepository.java`
- `backend/src/main/java/com/skcp/repository/PaymentRepository.java`
- `backend/src/main/java/com/skcp/service/PaymentAllocationService.java`
- `backend/src/main/java/com/skcp/service/PaymentService.java`
- `frontend/src/components/application/dashboard/Dashboard.jsx`
- `frontend/src/components/payment/payment/Payment.jsx`
- `frontend/src/components/sales/order/Order.jsx`

The two untracked documentation files observed were:

- `docs/CODE_AUDIT_REPORT.md`
- `docs/CODE_CLEANUP_PLAN.md`

This is a recorded baseline, not a live status guarantee. Recheck Git status, HEAD, and remote state before any future change.

Do not reset, clean, stash, overwrite, rebase, merge, or push as part of this audit. Preserve the active payment work and the cleanup plan.

## F. Revised cleanup priority

The following order is a proposal for later approval:

| Priority | Work item | Reason |
|---|---|---|
| 1 | Complete and test active Payment/Allocation changes | Financial integrity is business-critical |
| 2 | Clarify payment edit/delete and order outstanding-balance policies | Prevent inconsistent financial records |
| 3 | Add targeted backend tests for critical workflows | Existing observed test coverage is limited |
| 4 | Review commented legacy implementations | Reduce maintenance burden safely |
| 5 | Review repeated CSS and helper implementations | Improve maintainability without behavior changes |
| 6 | Evaluate database migration strategy | Improve schema change control |
| 7 | Review customer/supplier phone uniqueness policy | Decide whether database-level protection is required |
| 8 | Review unused UI and asset candidates | Reduce clutter only after verification |
| 9 | Investigate frontend bundle size | Separate performance work from correctness changes |

The Payment stylesheet import is resolved and is no longer a pending cleanup task.

## G. Updated Phase 1 completion status

- [x] Frontend structure and large-file candidates reviewed.
- [x] Shared UI components and hooks inventoried.
- [x] API service and direct-fetch usage reviewed.
- [x] CSS organisation and repeated selector candidates reviewed.
- [x] Legacy UI and asset candidates identified.
- [x] Backend package structure reviewed.
- [x] Controller/service/repository separation reviewed.
- [x] Entity and mapper inventory reviewed.
- [x] Transaction annotation usage screened.
- [x] Production and Order service workflows reviewed.
- [x] Database tables, foreign keys, unique constraints, and indexes inspected.
- [x] Existing findings reconciled with the later Payment stylesheet fix.
- [x] Git baseline refreshed during the documentation review.
- [ ] Final user review and approval of the cleanup plan.
- [ ] Approval of the first Phase 2 change.

## H. Final audit conclusion

**Phase 1 - Audit:** Investigation completed and findings consolidated for review.

The audit identified positive architectural and database safeguards, maintainability opportunities, and several business-rule questions requiring clarification before implementation.

No broad rewrite is recommended.

**Phase 2 - Refactoring:** Not started by this addendum. No application-source change is authorized.

All future work must follow the existing change-control requirements: one logical unit at a time, explicit approval, targeted tests, regression checks, review of the diff, and a separate commit after successful verification.

# Phase 1 — Final Audit and Targeted Cleanup Completion Addendum

**Date:** 2026-11-04
**Project:** Shree Kundodari Cement Products (SKCP)
**Scope:** Final audit status, targeted frontend CSS cleanup, obsolete-file removal, payment-policy clarification, and remaining limitations.

This addendum extends the original code audit and the 2026-10-31 Phase 1 Audit Completion Addendum.

The original audit findings and historical evidence are retained. This addendum records subsequent work and provides the latest known status. Where an earlier finding conflicts with this addendum, the later status below takes precedence.

This document records the work discussed and confirmed during the audit. It is not a fresh inspection of the live repository, and the historical Git baseline must not be treated as the current repository state.

---

## A. Final audit status

**Phase 1 — Audit:** Completed.

**Targeted cleanup:** Selected frontend CSS duplication and obsolete frontend files were addressed.

**Phase 2 — Broader refactoring:** Not completed.

The audit and targeted cleanup did not authorize a broad rewrite or redesign. The application’s existing business functionality, UI structure, themes, module colours, and established backend rules remain preservation priorities.

The following distinction is important:

- Audit investigation is complete.
- Selected cleanup tasks were performed and individually checked.
- Not every audit finding has been resolved.
- Comprehensive automated business-workflow testing remains outstanding.
- A final consolidated production build after all cleanup changes has not been established.

---

## B. Updated finding statuses

### AUD-002-01 — Payment stylesheet import

**Status: RESOLVED**

The missing Payment stylesheet import was restored.

- File: `frontend/src/components/payment/payment/Payment.jsx`
- Import: `import "./Payment.css";`
- Commit: `d76e172`
- Commit message: `fix(payment): import payment page styles`

The import correction is recorded as completed. Do not retain it as a pending cleanup task.

### AUD-002-02 — Repeated selectors and global CSS duplication

**Status: PARTIALLY REVIEWED — TARGETED CLEANUP COMPLETED**

The global stylesheet and individual module stylesheets were compared selectively. Redundant declarations were removed only where the comparison supported a safe, limited change.

The following targeted CSS cleanup results were recorded:

| Module / area | Cleanup performed | Reported build result |
|---|---|---|
| Raw Material Master | 6 redundant declarations removed | PASS |
| Labour | 6 declarations removed | PASS |
| Asset | 4 declarations removed | PASS |
| Attendance | 3 declarations removed | PASS |
| Purchase | 12 declarations and 1 empty rule removed | PASS |
| Production | 6 declarations removed | PASS |
| Raw Material Stock | 6 declarations and 1 empty rule removed | PASS |
| Curing Stock | 6 declarations and 1 empty rule removed | PASS |
| Finished Goods Stock | 6 declarations and 1 empty rule removed | PASS |
| Orders | 6 approved declarations and 1 empty rule removed | PASS |
| Delivery | 2 declarations removed | PASS |
| Payment | 3 approved declarations removed | PASS |

**Additional inspection notes:**

- Supplier and Product stylesheets were inspected; no safe removals were identified during those comparisons.
- Payment Allocation was not included in the completed cleanup list.
- Other modules were not comprehensively cleaned.
- Orders and Delivery changes were reviewed by diff, and the user reported the build as passing.
- Payment changes were reviewed against the exact three approved deletions, and the user reported the build as passing.
- These individual results do not establish that every module was tested together after all cleanup changes.

**Global CSS preservation rule:**

A declaration repeated in a module stylesheet is not automatically safe to remove from `styles.css`. Global declarations may still be required by other modules.

The Raw Material comparison demonstrated this distinction:

- Global `.card` and scoped Raw Material card styles overlap, but the global rule may still serve other cards.
- Global `.fld` and scoped Raw Material field styles repeat some properties, while the module changes other properties such as spacing.
- Other shared selectors, including `.form-grid`, `.btn`, and `.action-btn`, require the same property-by-property assessment.

No broad removal of global CSS was justified by this comparison alone.

**Remaining status:** The global-versus-module CSS review is not fully complete. Customer/global CSS duplication was still an area requiring careful comparison. No broad Customer CSS deletion should be inferred from the targeted cleanup results.

### AUD-002-03 — Historical backups and obsolete frontend files

**Status: PARTIALLY RESOLVED**

The following obsolete or unwanted frontend files/folders were removed after checking for active references:

- `frontend/src/SKCPUI.jsx`
- `frontend/src/skcp2in1v13.jsx`
- The obsolete SKCPUI folder and unwanted backup files in the reviewed frontend/backend locations.

The two legacy JSX files were large obsolete UI copies and were removed only after no active references were found.

Other cleanup actions:

- Obsolete About Us CSS was removed after checking for active references.
- Online Orders CSS was removed after confirming that the Online Orders feature is not used in the application.
- JVM crash logs were moved into `logs/jvm-crash`.
- The existing `.gitignore` already excludes `logs/` and `*.log`.

**Preservation requirements:**

- `frontend/dist` was intentionally left unchanged.
- `frontend/public/assets` was intentionally left unchanged because it contains application assets, including login/team images.
- Do not interpret this targeted removal as confirmation that every historical backup or unused asset in the repository has been reviewed.

### AUD-004 — Backend commented legacy implementations and service patterns

**Status: STILL A MAINTENANCE CANDIDATE**

The earlier observations about commented legacy implementations and repeated service patterns remain valid.

The targeted frontend cleanup did not constitute a backend service refactor.

In particular:

- Commented legacy implementations must not be treated as active runtime duplication.
- Do not remove backend commented code without confirming the active implementation and relevant business rules.
- Do not consolidate service methods merely because their code looks similar.
- Preserve validation, transaction boundaries, exception behavior, soft-delete rules, and database interactions.

The previously recorded `SupplierService.java` debug-output observation remains a separate inspection item unless independently confirmed as resolved.

### AUD-005 — Build and automated testing

**Status: BASELINE RECORDED; COMPREHENSIVE BUSINESS TESTING OUTSTANDING**

The original audit recorded:

- Vite 8.2.1 production build passed.
- 272 modules were transformed.
- CSS bundle was approximately 305.41 kB.
- Main JavaScript bundle was approximately 997.59 kB.
- Vite warned about chunks exceeding 500 kB after minification.
- The observed backend Maven test run passed one `BackendApplicationTests.contextLoads()` test.
- The root npm test script was a placeholder that exits with an error stating that no test is specified.

The single Spring context-load test confirms only that the application context loaded in that test run. It does not establish that critical business workflows have comprehensive automated coverage.

The individual CSS cleanup build results are recorded in section B. They must not be represented as one final full-application build after all cleanup changes.

**Testing limitation:**

No comprehensive automated business-workflow test suite has been implemented or established by this audit. Critical workflows still require appropriate automated coverage.

Existing Finished Goods Stock tests were previously reported as passing. This does not replace broader end-to-end regression testing.

**Bundle-size observation:**

The large JavaScript bundle and Vite chunk warning remain performance investigation candidates. They were not addressed as part of the targeted CSS cleanup.

### AUD-006 — Order, Payment, and Payment Allocation integrity

**Status: BUSINESS POLICY CLARIFIED; REPORTED OVERPAYMENT DEFECT RESOLVED**

The earlier audit identified questions around editing/deleting payments with allocations and payment allocation integrity. The user subsequently clarified the intended payment policy.

**Approved payment edit/delete policy:**

1. Payments with no active allocations may be edited or deleted, subject to validation.
2. Payments with partial or full allocations must not be directly edited or deleted.
3. Corrections to allocated payments must follow a controlled allocation-reversal process before correcting the payment.
4. The correction process must preserve traceability and the financial history.

**Existing safeguards to preserve:**

- Payment and order must belong to the same customer.
- Allocation amount must be positive.
- Parent payment and order must be active.
- Allocation must respect the available payment amount.
- Allocation updates must exclude the allocation currently being updated from the prior total.
- Payment status must be derived from active allocations.
- Existing soft-delete and duplicate-delete behavior must remain consistent.

**Previously reported overpayment issue:**

The earlier scenario involved a rejected overpayment remaining as a separate pending payment record. The user subsequently confirmed that this issue was resolved and manually tested in the application and database.

The rejected overpayment no longer remains as a separate lingering payment record.

Record this issue as resolved based on the user's reported application and database verification. Do not reopen it without new evidence or a specific request.

**Transaction annotation clarification:**

The earlier observation that transaction annotations were not visible in the supplied Payment service excerpts was superseded by a later source scan. Transaction annotations were identified in both `PaymentService.java` and `PaymentAllocationService.java`.

This confirms annotation usage, but does not independently prove that every payment/allocation operation has adequate transaction and concurrency protection.

**Testing limitation:**

The reported overpayment verification was manual. It must not be described as an automated regression test.

---

## C. Backend architecture and business-rule preservation

The backend architecture and database findings in the 2026-10-31 addendum remain part of the audit record.

The following existing rules remain frozen unless a separate, explicit redesign is approved:

### Production → Curing → Finished Goods Stock

- Production creation creates exactly one linked Curing Stock record transactionally.
- Expected ready date is production date plus three days.
- Transition to `READY` is permitted only after the expected date.
- The transition from `READY` to `MOVED` must occur only after a successful stock transfer.
- Duplicate transfers and invalid reverse transitions must remain prevented.

### Order → Payment → Payment Allocation

- Preserve same-customer validation.
- Preserve positive allocation validation.
- Preserve active-parent validation.
- Preserve payment allocation limits.
- Preserve derived payment status.
- Preserve the approved edit/delete policy for allocated payments.
- Do not change order outstanding-balance behavior without confirming the intended business rule.

### Other frozen rules

- Module 3 relationships remain 19: 3 one-to-one and 16 one-to-many.
- Business logic remains in backend services.
- Derived totals must be calculated by the backend, not trusted from client-supplied totals.
- Preserve the existing API response, error, and exception contracts.
- Preserve established soft-delete behavior.
- Preserve login response fields and authorization requirements.
- Order creation must retain its required transport mode and first-delivery creation behavior.
- Weekly attendance date normalization must remain consistent.
- Preserve existing UI behavior, module colours, light/dark themes, responsiveness, and tested fixes.
- Keep module CSS alongside its JSX component.

The database and architecture observations recorded in the earlier addendum remain historical audit findings. They are not a substitute for a fresh database or repository inspection before future changes.

---

## D. Files and areas intentionally preserved

The following preservation decisions were maintained during the cleanup:

- `frontend/dist` — left as is.
- `frontend/public/assets` — left as is.
- Existing React + Spring Boot + PostgreSQL architecture — retained.
- Existing tested business functionality — not intentionally redesigned.
- Existing UI layout, colours, themes, and module behavior — preserved as cleanup constraints.
- Existing `docs/CODE_CLEANUP_PLAN.md` — remains a separate document.

The audit report and cleanup plan serve different purposes:

- `CODE_AUDIT_REPORT.md` records findings, evidence, status, and limitations.
- `CODE_CLEANUP_PLAN.md` records the proposed cleanup/refactoring work and its execution order.

Do not merge the two documents.

---

## E. Remaining work and limitations

The following items remain open or require separate approval:

1. Complete any remaining global CSS versus module CSS comparisons only where needed.
2. Do not remove Customer/global CSS declarations without proving that they are unused by other modules.
3. Review remaining backup and unused-asset candidates individually.
4. Review backend commented legacy implementations one logical unit at a time.
5. Review the SupplierService debug-output observation if it remains relevant.
6. Add automated tests for critical backend business workflows.
7. Establish reliable regression coverage for Payment and Payment Allocation behavior.
8. Review transaction/concurrency requirements based on actual workflow behavior, not annotation scans alone.
9. Investigate frontend bundle size separately from correctness-sensitive cleanup.
10. Refresh Git status, HEAD, and remote state before any future source changes.

These are outstanding tasks or future improvement candidates, not confirmed defects unless separately demonstrated.

---

## F. Final Phase 1 completion checklist

- [x] Initial frontend structure and large-file candidates reviewed.
- [x] Shared frontend components and hooks inventoried.
- [x] API service and direct-fetch usage reviewed.
- [x] Backend package structure and layer separation reviewed.
- [x] Entity, repository, and mapper inventory reviewed.
- [x] Transaction annotation usage screened.
- [x] Production and Order service workflows reviewed.
- [x] Database tables, foreign keys, unique constraints, and indexes inspected.
- [x] Critical business rules and preservation requirements recorded.
- [x] Payment stylesheet import restored and committed.
- [x] Payment policy clarified.
- [x] Previously reported overpayment defect confirmed resolved by user testing.
- [x] Selected module CSS cleanup performed.
- [x] Obsolete About Us and Online Orders CSS removed after reference checks.
- [x] Obsolete legacy UI files removed after active-reference checks.
- [x] JVM crash logs moved into the designated log folder.
- [x] `frontend/dist` and `frontend/public/assets` preserved.
- [x] Original audit findings retained and updated through this addendum.
- [ ] Comprehensive automated business-workflow test suite.
- [ ] Final consolidated full-application build after all cleanup changes.
- [ ] Remaining CSS/global-style comparisons, where justified.
- [ ] Future Phase 2 refactoring approval and execution.

---

## G. Final audit conclusion

**Phase 1 — Audit investigation: COMPLETED.**

The SKCP audit has documented the frontend structure, CSS organization, shared components, backend architecture, database relationships, transaction usage, critical business workflows, and identified maintenance opportunities.

**Targeted cleanup: PARTIALLY COMPLETED.**

Selected CSS duplication and obsolete frontend files were addressed. Individual build results were recorded for the listed CSS cleanup steps. The work was intentionally limited to avoid disturbing existing application behavior.

**Phase 2 — Broader refactoring: NOT COMPLETED.**

The project has not undergone a broad refactor or redesign. Remaining findings must be handled through controlled, approved changes.

**Testing and release confidence: LIMITED.**

The audit includes a historical successful frontend build and a successful single backend context-load test, along with user-reported individual cleanup build results and manual verification of the payment overpayment correction. A final consolidated build and comprehensive automated business-workflow test coverage remain outstanding.

**Final recommendation:**

Proceed with future refactoring in small, independent, reversible units:

1. Identify one specific issue and its evidence.
2. Agree on the intended behavior and affected files.
3. Obtain explicit approval before changing code.
4. Make one logical change only.
5. Review the complete diff.
6. Run the relevant build and targeted tests.
7. Check the affected UI/API behavior and protected business workflows.
8. Record the result and commit only after successful verification and approval.

**Overall conclusion:** The SKCP Phase 1 audit is complete, and selected targeted cleanup has been performed. The application should now move forward through controlled refactoring, with business-rule preservation and reliable testing taking priority over broad code reduction or redesign.
