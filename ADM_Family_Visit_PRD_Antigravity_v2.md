# PRD – ADM FAMILY VISIT
## Multi-Batch Event Information & Management Platform

**Version:** 2.0  
**Status:** Baseline requirements for Antigravity implementation  
**Last updated:** 28 November 2026

---

# 1. Instructions for Antigravity

Treat this document as the product source of truth.

Before coding:
1. Inspect the repository, architecture, dependencies, database, authentication, existing features, and deployment setup.
2. Do not assume the repository is empty or replace existing architecture without justification.
3. Deliver a repository audit, gap analysis, proposed data model, risks, open questions, and implementation plan before making broad changes.
4. Preserve working features unless a change is required.
5. Implement incrementally and keep the project runnable.
6. Never invent official ADM branding, factory maps/routes, safety instructions, parking directions, emergency numbers, or operational information. Use labelled placeholders until organizers provide approved material.

## 1.1 Critical product model

ADM Family Visit is a reusable platform for multiple event batches over time. It is not a one-time event application.

Hierarchy:

**Application → Batch → Sub-batch / Session → Event information and participants**

Example:
- Batch 1
  - Batch 1A
  - Batch 1B
- Batch 2
  - Batch 2A
  - Batch 2B (if needed)
- Batch 3
  - Additional sub-batches as needed

Batch 1A and 1B may happen on different dates, potentially one week apart. Batch 2 may happen around three months after Batch 1. Future batches may have different participants, event concepts, rundowns, factory visit routes, activities, parking arrangements, and other information.

Do not hard-code a fixed number of batches or sub-batches. Admins must be able to create and manage them through the CMS.

## 1.2 Critical access and home-page display rules

Participant assignment and information visibility are separate concepts:

- A participant is assigned to a particular sub-batch, e.g. Batch 1A.
- Assignment identifies the participant's own session. It is **not** an information-access restriction.
- All users may browse all published batches and sub-batches.
- The home page prioritizes every batch/sub-batch explicitly marked **Active** by an authorized admin.
- Multiple sub-batches can be Active simultaneously, e.g. 1A and 1B.
- Active status is admin-controlled, not inferred only from event dates.
- Upcoming and previous published batches remain accessible through **All Batches**.
- Draft content is never publicly visible, even if its parent batch/sub-batch is Active.

The app must distinguish:
1. **My Sub-batch** – the participant's own assignment.
2. **Active Events** – active published batches/sub-batches prioritized on Home.
3. **All Batches** – all published batches/sub-batches available for browsing.

---

# 2. Product Overview

## 2.1 Vision

Build a mobile-first digital information hub for ADM Family Visit at the Engine Plant. The platform helps employees and their families prepare for and navigate the visit, while organizers manage multiple batches and sub-batches without rebuilding the application for each event.

## 2.2 Objectives

- Centralize accurate Family Visit information.
- Make event-specific information easy to access on mobile.
- Support multiple batches and sub-batches with independent dates, participants, concepts, agendas, and factory routes.
- Let participants identify their own assignment without restricting their access to other published event information.
- Let organizers activate multiple sub-batches for prominent Home display.
- Allow future batches to differ substantially from earlier batches.
- Provide a CMS so organizers can update content without developer assistance.

## 2.3 Primary users

- Employees and invited family members.
- Parents/guardians and other family members.
- Event organizers/committee members.
- System administrators.

## 2.4 Product principles

- Mobile-first, friendly, and usable by non-technical visitors.
- Clear separation of global, batch-level, and sub-batch-level content.
- Flexible configuration; no assumptions about a fixed event format.
- Public browsing of published information.
- Optional participant account/personalized assignment features.
- Safety-critical information must be verified and approved.

---

# 3. Terminology and Domain Rules

| Term | Meaning |
|---|---|
| Platform | The overall ADM Family Visit application |
| Batch | A major event occurrence/period, e.g. Batch 1 or Batch 2 |
| Sub-batch | A distinct execution/session within a batch, e.g. 1A or 1B |
| Participant | A person registered/assigned to a sub-batch |
| Assignment | Relationship between a participant and their assigned sub-batch |
| Active | Admin-controlled flag used to prioritize content on Home |
| Published | Approved and visible to users |
| Draft | In preparation; not publicly visible |
| Archived | Retained for historical reference |
| Global content | Content shared across the platform |
| Batch content | Content shared within one batch unless overridden |
| Sub-batch content | Content specific to one sub-batch |

## 3.1 Relationships

- One batch can contain any number of sub-batches.
- Each sub-batch belongs to exactly one batch.
- Sub-batches in one batch may have different dates, agendas, routes, participants, or logistics.
- A batch may define shared/default information.
- A sub-batch may override shared information or define its own independent content.

## 3.2 Content scope and inheritance

Applicable content supports three scopes:
- `GLOBAL`
- `BATCH`
- `SUB_BATCH`

When showing content for a specific sub-batch, resolve it in this order:

**Sub-batch override → Batch default → Global default**

Important constraints:
- Inheritance must be explicit/configured, not accidental.
- Never use another sub-batch's content as a fallback.
- Do not automatically inherit Batch 1 content into Batch 2.
- Admins must be able to identify inherited content versus overridden content in the CMS.
- Admins may explicitly copy selected content to another batch/sub-batch.

Examples:
- A general visitor rule may be global.
- A parking direction may be specific to Batch 1A.
- A factory route may differ between 1A and 1B.
- Batch 2 may use a different factory route and event concept.

---

# 4. Roles, Permissions, and Visibility

## 4.1 Roles

| Role | Capabilities |
|---|---|
| Guest | Browse all published global, batch, and sub-batch information |
| Parent / Participant | Browse all published information; view own assignment/profile if identified |
| Event Admin | Manage assigned batches/sub-batches and related content |
| Super Admin | Manage all batches, sub-batches, users, roles, global settings, and platform configuration |

Role labels may be adapted to the existing authentication system, but permissions must remain explicit.

## 4.2 Visibility matrix

| Data | Guest | Participant | Event Admin | Super Admin |
|---|---:|---:|---:|---:|
| Published information | View | View | View/manage permitted scope | Manage all |
| Published batches/sub-batches | View all | View all | View/manage assigned | Manage all |
| Own assignment | N/A unless identified | View own | Manage if permitted | Manage |
| Other participants' private details | No | No | Manage if permitted | Manage |
| Draft content | No | No | Manage permitted scope | Manage |
| Active status | View result | View result | Set if permitted | Set |
| Admin functions | No | No | Scoped | All |

## 4.3 Participant assignment rules

- Default business rule: a participant is assigned to one sub-batch for a given event program.
- Keep the model extensible in case future requirements allow multiple assignments.
- A participant assigned to 1A can still browse 1B, Batch 2, and every other published batch/sub-batch.
- If participant identity is available, show a **My Sub-batch / My Schedule** entry point.
- Public browsing must work without sign-in.
- Never expose participant lists, phone numbers, or private details publicly.
- Admin must be able to import/update assignments and retain reassignment history.

## 4.4 Active display rules

- Active is explicitly controlled by an authorized admin.
- Multiple batches and/or sub-batches may be active simultaneously.
- Admin can activate a whole batch and choose all or selected sub-batches for Home display.
- Admin can activate selected sub-batches independently.
- Deactivating an item does not unpublish or archive it.
- Active status is independent of publication status and event date.
- Active + Draft content remains hidden publicly.
- Non-active but published content remains accessible through All Batches.
- Record who changed active status and when.
- If no active published item exists, show an empty state and link to All Batches.

---

# 5. Public Application Requirements

## 5.1 Navigation

Recommended mobile navigation:
- Home
- Batches
- Information
- Activities
- Profile / My Schedule (when participant identity is available)

Keep navigation simple and responsive.

## 5.2 Home

Home is the primary entry point and must:
- Display platform identity and welcome message.
- Show **My Sub-batch** separately when the participant is identified.
- Prominently display all Active + Published batches/sub-batches.
- Clearly label each card, e.g. Batch 1 – 1A, with date and concise summary.
- Show important global and relevant event announcements.
- Provide quick links to agenda, factory route, checklist, parking, information, and emergency contacts.
- Include a visible **All Batches** link.
- Never hide other active sub-batches because the participant is assigned elsewhere.
- Never show Draft content.
- Show a useful empty state if no active item exists.

Example: a participant assigned to 1A sees their My Sub-batch card for 1A, and also sees 1A and 1B in Active Events if both are active.

## 5.3 All Batches catalogue

- List all published batches.
- Show useful status labels such as Upcoming, Active, Previous, or Archived.
- Status labels based on dates are informational and must not override the admin-controlled Active flag.
- Allow opening a batch detail page.
- Show published sub-batches belonging to each batch.
- Support search/filtering if the catalogue becomes large.
- Archived batches are visible only if public archive visibility is enabled.

## 5.4 Batch detail

- Show batch title, description, event concept, cover media, and batch-level information.
- List all published sub-batches.
- Identify active sub-batches.
- Display shared batch content where configured.
- Do not imply that every sub-batch has the same date or schedule.

## 5.5 Sub-batch detail

This is the primary detail page for an individual execution.

Show:
- Parent batch and sub-batch identifier.
- Date, time, venue, and event status.
- Event concept and session-specific instructions.
- Agenda/rundown.
- Factory visit route.
- Preparation checklist.
- Parking and arrival details.
- Activities.
- Relevant announcements and emergency information.

Never silently substitute another sub-batch's agenda, route, or logistics.

## 5.6 Agenda / rundown

Each sub-batch can have an independent agenda.

Agenda item fields:
- Title and description.
- Start and end time.
- Location/venue.
- Display order.
- Optional icon/image.
- Publication state.
- Optional phase/category.

Requirements:
- Provide timeline and compact-list views.
- Clearly identify the relevant batch/sub-batch and date.
- Support explicit batch-level shared agenda with sub-batch override.
- Use configured event timezone; default `Asia/Jakarta`.
- Do not assume rundown is identical across sessions.

## 5.7 Factory visit route

Each sub-batch can have an independent factory route.

Route and stop fields may include:
- Route title and description.
- Ordered stops/areas.
- Stop title and description.
- Approved visitor instructions.
- Estimated duration.
- Image/map/floor-plan reference.
- Display order.

Requirements:
- Support both visual map/floor-plan view and ordered timeline/step-by-step view.
- Routes may differ between 1A and 1B and between Batch 1 and Batch 2.
- Reuse another route only when an admin explicitly configures it as shared or copies it.
- Do not fabricate factory layouts, machine locations, restricted areas, or safety procedures.
- If the official map is unavailable, show a labelled placeholder.

## 5.8 Preparation checklist

- Scope: Global, Batch, or Sub-batch.
- Fields: title, explanation, mandatory/optional indicator, display order.
- Possible categories: documents, dress code, arrival time, personal items.
- All official requirements must be confirmed by organizers.
- Different sessions may have different checklists.

## 5.9 General information and FAQ

Possible categories:
- Event overview.
- Visitor rules.
- Dress code.
- Accessibility.
- Food and beverages.
- Facilities.
- Frequently asked questions.
- Contact information.

Every page must have a defined content scope.

## 5.10 Parking and arrival

- Parking details can differ per batch/sub-batch.
- Support description, approved map/image, entry gate, arrival guidance, and notes.
- Use placeholders until official information is supplied.
- Never invent gate names, parking capacity, or vehicle restrictions.

## 5.11 Activities

- Activities can be global, batch-level, or sub-batch-level.
- Future batches may use different concepts and activities.
- Fields: title, description, schedule, location, image, target audience/eligibility, display order.
- Activities may link to an agenda item or sub-batch.

## 5.12 Emergency center

- Display only organizer-approved emergency contacts and instructions.
- Contacts may be global, batch-level, or sub-batch-level.
- Support tap-to-call on compatible devices.
- Distinguish emergency contacts from general contacts.
- Never guess emergency numbers.
- State that official on-site instructions take precedence.

## 5.13 Announcements

- Scope: Global, Batch, Sub-batch, or selected participants where authorized.
- Fields: title, message, priority, publish time, expiry time, optional attachment.
- A sub-batch page shows announcements relevant to that sub-batch, its parent batch, and global scope.
- Do not show unrelated sub-batch announcements as if they apply to the current session.
- Support pinned/high-priority announcements.
- Expired announcements are hidden from the default public view but retained in admin history.

## 5.14 Notifications

- Support in-app notifications.
- Target all users, a batch, a sub-batch, or selected participants according to permission.
- Clearly identify notification scope.
- Push notifications may be a later phase, subject to platform support and user consent.
- Never notify users about Draft content.

## 5.15 Participant profile / My Schedule

Optional account-based feature. Public browsing must not depend on an account.

- Show participant's own basic profile and assignment.
- Link to their own sub-batch detail and agenda.
- Show participant-targeted notices if enabled.
- Do not restrict browsing of other published batches/sub-batches.
- Never expose another participant's personal data.

---

# 6. Admin CMS Requirements

The CMS must allow organizers to operate future batches without developer intervention.

## 6.1 Dashboard

Show:
- Total batches.
- Active batches and sub-batches.
- Upcoming batches.
- Published and Draft content counts.
- Participant counts, subject to permissions.
- Recent admin activity.
- Content awaiting review/publication.

## 6.2 Batch management

Admins can:
- Create, edit, publish, unpublish, activate/deactivate, archive, and restore batches.
- Set code, name, description, event concept, cover image, optional date range, status, and public archive visibility.
- Create any number of sub-batches.
- Configure which sub-batches appear in Active Events.
- Preview the public batch page.
- Duplicate a batch as a starting point for a future batch.
- Select which content modules are copied during duplication.
- Ensure duplicated records have new IDs and no accidental references to the source batch.

## 6.3 Sub-batch management

Admins can:
- Create, edit, publish, unpublish, activate/deactivate, archive, and restore sub-batches.
- Set code/name (e.g. 1A), date, time, venue, description, optional capacity, and status.
- Assign it to a parent batch.
- Configure independent agenda, route, checklist, parking, activities, announcements, and other information.
- Preview its public page.
- Explicitly copy selected content from another sub-batch with confirmation.

## 6.4 Active display management

Provide a clear dedicated control.

- Activate/deactivate batches and sub-batches.
- Support 1A and 1B being Active at the same time.
- Allow batch activation with all or selected sub-batches included in Home display.
- Allow independent sub-batch activation.
- Deactivation does not unpublish.
- Draft content remains hidden.
- Confirm high-impact changes before they affect Home.
- Record actor and timestamp.
- Provide an empty-state configuration when no event is active.

## 6.5 Participant management

- Create/update participant records.
- Import from CSV/XLSX where feasible.
- Assign participant to batch and sub-batch.
- Validate that selected sub-batch belongs to selected batch.
- Detect duplicate identifiers.
- Support reassignment and retain history.
- Export lists for authorized admins.
- Restrict access to personal data.
- Never publish participant lists.
- Assignment must not restrict public information browsing.

## 6.6 Agenda management

- Create/edit/reorder agenda items.
- Set Global, Batch, or Sub-batch scope.
- Support batch default and sub-batch override.
- Manage Draft/Published state.
- Preview timeline and list display.
- Validate times and display order.

## 6.7 Factory route management

- Create route plans and ordered stops.
- Assign routes to Batch or Sub-batch.
- Upload approved route maps/images.
- Reorder stops.
- Add verified instructions and estimated durations.
- Preview visual and timeline modes.
- Keep unverified routes in Draft.
- Maintain update/audit history.

## 6.8 Other CMS modules

Provide content management for:
- Preparation checklist.
- General information / FAQ.
- Parking and arrival.
- Activities.
- Emergency contacts.
- Announcements.
- Notifications.
- Media library.

Use Global, Batch, or Sub-batch scope as appropriate.

## 6.9 Users and roles

- Create/disable admin accounts.
- Assign roles and scope permissions.
- Restrict Event Admin to assigned batches/sub-batches.
- Super Admin can manage all records.
- Guests/participants cannot access CMS.

## 6.10 Audit log

Track:
- Admin login where supported.
- Batch/sub-batch creation and status changes.
- Active/inactive changes.
- Publish/unpublish actions.
- Participant assignment/reassignment.
- Agenda and route changes.
- Emergency contact changes.
- Role/permission changes.
- Archive/restore/delete operations.

Each record should include actor, action, entity type, entity ID, timestamp, and concise change summary. Avoid logging unnecessary personal data.

---

# 7. Data Model Guidance

Final schema must follow repository discovery. The following is a logical model, not a requirement to reproduce table names exactly.

## 7.1 Core entities

### `batches`
- `id`
- `code` (e.g. `BATCH-01`)
- `name`
- `description`
- `event_concept`
- `cover_media_id`
- `date_start` (nullable)
- `date_end` (nullable)
- `status` (`DRAFT`, `PUBLISHED`, `ARCHIVED`)
- `is_active`
- `show_in_active_home`
- `is_public_archive`
- `created_at`, `updated_at`
- `created_by`, `updated_by`

### `sub_batches`
- `id`
- `batch_id`
- `code` (e.g. `1A`, `1B`)
- `name`
- `description`
- `event_concept_override` (nullable)
- `event_date`
- `start_time`, `end_time`
- `venue`
- `capacity` (nullable)
- `status` (`DRAFT`, `PUBLISHED`, `ARCHIVED`)
- `is_active`
- `show_in_active_home`
- `display_order`
- `created_at`, `updated_at`
- `created_by`, `updated_by`

Unique constraint: `(batch_id, code)`.

### `participants`
- `id`
- `participant_code` or approved employee identifier
- `full_name`
- `email` (nullable)
- `phone` (nullable; restricted)
- `status`
- `created_at`, `updated_at`

### `participant_assignments`
- `id`
- `participant_id`
- `batch_id`
- `sub_batch_id`
- `assignment_status`
- `assigned_at`
- `assigned_by`
- `notes` (restricted)
- `created_at`, `updated_at`

Validate that `sub_batch_id` belongs to `batch_id`. Preserve assignment history. Default rule is one current assignment per participant per event program, but keep the model extensible.

### `users`, `roles`, `user_roles`
Support authentication and explicit role assignment.

### `admin_scopes`
Optional entity connecting Event Admin users to the batches/sub-batches they can manage.

## 7.2 Scoped content entities

Expected entities:
- `agenda_items`
- `factory_routes`
- `factory_route_stops`
- `preparation_items`
- `information_pages`
- `parking_information`
- `activities`
- `emergency_contacts`
- `announcements`
- `notifications`
- `media_assets`
- `audit_logs`

Use a consistent scope strategy. Possible approaches:
- Dedicated tables with nullable `batch_id` and `sub_batch_id`.
- Common content table with `scope_type`, `batch_id`, and `sub_batch_id`.
- Dedicated domain tables following the same scope convention.

For scoped entities include ownership, publication status, display order, audit timestamps/actors, and optional publish/expiry timestamps.

## 7.3 Data integrity

- Enforce foreign keys and prevent orphaned sub-batch content.
- Do not cascade-delete historical records unintentionally.
- Enforce code uniqueness in the correct scope.
- Validate participant assignment ownership.
- Validate scope ownership on every write.
- Use transactions for batch duplication and participant imports.
- Store timestamps consistently and display event time in configured timezone (default `Asia/Jakarta`).

---

# 8. API Requirements

Follow existing repository conventions and versioning. Suggested resources:

## 8.1 Public

- `GET /api/v1/public/home` – active published batches/sub-batches and global announcements.
- `GET /api/v1/public/batches`
- `GET /api/v1/public/batches/:batchId`
- `GET /api/v1/public/batches/:batchId/sub-batches`
- `GET /api/v1/public/sub-batches/:subBatchId`
- `GET /api/v1/public/sub-batches/:subBatchId/agenda`
- `GET /api/v1/public/sub-batches/:subBatchId/factory-route`
- `GET /api/v1/public/sub-batches/:subBatchId/checklist`
- `GET /api/v1/public/sub-batches/:subBatchId/information`
- `GET /api/v1/public/sub-batches/:subBatchId/parking`
- `GET /api/v1/public/sub-batches/:subBatchId/activities`
- `GET /api/v1/public/sub-batches/:subBatchId/emergency-contacts`
- `GET /api/v1/public/announcements`

Public endpoints return published content only and enforce scope resolution.

## 8.2 Participant

- `GET /api/v1/me`
- `GET /api/v1/me/assignment`
- `GET /api/v1/me/notifications`

Return only the authenticated participant's personal information. These endpoints must not restrict public batch browsing.

## 8.3 Admin

Suggested resource groups:
- `/api/v1/admin/batches`
- `/api/v1/admin/sub-batches`
- `/api/v1/admin/participants`
- `/api/v1/admin/assignments`
- `/api/v1/admin/agenda`
- `/api/v1/admin/factory-routes`
- `/api/v1/admin/checklists`
- `/api/v1/admin/information-pages`
- `/api/v1/admin/parking`
- `/api/v1/admin/activities`
- `/api/v1/admin/emergency-contacts`
- `/api/v1/admin/announcements`
- `/api/v1/admin/notifications`
- `/api/v1/admin/media`
- `/api/v1/admin/users`
- `/api/v1/admin/roles`
- `/api/v1/admin/audit-logs`

Include explicit actions for publish/unpublish, activate/deactivate, archive/restore, duplicate with selected content, and participant import/export.

## 8.4 API validation

- Validate scope and ownership on every write.
- Validate sub-batch belongs to selected batch.
- Enforce role and Event Admin scope server-side.
- Do not rely on frontend hiding for authorization.
- Paginate participant/audit-log results.
- Return clear validation errors.
- Do not leak personal data through public APIs.

---

# 9. UI/UX Requirements

## 9.1 Visual direction

- Friendly, welcoming, family-oriented, and professional.
- Mobile-first and responsive.
- Clear typography and large touch targets.
- Distinguish Batch, Sub-batch, date, and status visually.
- Use official ADM assets only when supplied/approved.
- Any suggested colors are provisional, not official brand guidance.

## 9.2 Important labels

Use consistent labels:
- Active
- Upcoming
- Previous
- Archived
- My Sub-batch
- Active Events
- All Batches
- Batch 1
- Batch 1A
- Event Information
- Factory Visit Route

Avoid ambiguous labels such as “Current Event” when several sub-batches can be active.

## 9.3 Suggested Home layout

1. Header/platform identity.
2. Welcome message.
3. My Sub-batch card (when participant is identified).
4. Active Events section showing every active published batch/sub-batch.
5. Important announcements.
6. Quick links.
7. Browse All Batches.
8. Footer/contact information.

My Sub-batch must be visually distinct from Active Events. A participant assigned to 1A must still see 1B in Active Events when 1B is active.

## 9.4 Accessibility

- Adequate contrast and readable typography.
- Keyboard-accessible admin screens.
- Semantic headings and form labels.
- Useful loading, empty, and error states.
- Do not rely on color alone for status.
- Optimize images for mobile networks.
- Confirm destructive/high-impact admin actions.

---

# 10. PWA, Offline, Security, and Reliability

## PWA/offline
- Installable where supported.
- Cache app shell and selected published information.
- Show last-updated time for cached event content.
- Offline access to previously viewed essential information where feasible.
- Never place sensitive participant/admin data in public caches.
- Do not cache Draft/unpublished content for public access.
- Clearly timestamp cached emergency information.

## Security/privacy
- Enforce role-based authorization on the backend.
- Enforce Event Admin scope restrictions.
- Hash passwords securely if local authentication is used.
- Protect participant personal data.
- Validate and sanitize content and uploads.
- Restrict upload file types and sizes.
- Use HTTPS in production.
- Apply rate limits to authentication and sensitive endpoints.
- Keep secrets outside source code.
- Back up database and media assets.
- Define participant-data retention and deletion policies.
- Collect only personal data required for event operations.

## Non-functional requirements

| Area | Requirement |
|---|---|
| Responsiveness | Mobile-first; usable on common smartphones |
| Performance | Optimize initial load, images, and API payloads |
| Availability | Reliable during preparation and event days |
| Maintainability | Modular frontend/backend and clear domain boundaries |
| Scalability | Add future batches without schema redesign |
| Data integrity | Enforce ownership and assignment validation |
| Security | Server-side authorization and privacy protection |
| Accessibility | Readability, contrast, and keyboard support for CMS |
| Localization | Indonesian-first public content; extensible localization |
| Timezone | Default `Asia/Jakarta`, configurable |
| Auditability | Record important admin actions and status changes |

---

# 11. Acceptance Criteria

## Multi-batch and sub-batch
- **AC-01:** Admin can create multiple batches without a fixed maximum.
- **AC-02:** Admin can create multiple sub-batches under each batch.
- **AC-03:** A sub-batch must belong to a valid parent batch.
- **AC-04:** Sub-batch code is unique within its parent batch.
- **AC-05:** 1A and 1B can have different dates and participant lists.
- **AC-06:** Batch 2 can have a different concept, rundown, route, participants, activities, and logistics.
- **AC-07:** Creating/editing Batch 2 does not modify Batch 1.

## Access and active display
- **AC-08:** A participant assigned to 1A can browse all published batches/sub-batches, including 1B and Batch 2.
- **AC-09:** The app can separately show the participant's own My Sub-batch.
- **AC-10:** Home prioritizes every Active + Published batch/sub-batch.
- **AC-11:** Admin can activate 1A and 1B simultaneously.
- **AC-12:** Active is admin-controlled and not determined only by event date.
- **AC-13:** Deactivation does not unpublish or remove an item from All Batches.
- **AC-14:** Draft content remains hidden even when its parent is Active.
- **AC-15:** If no Active published item exists, Home shows an empty state and All Batches link.

## Content separation/reuse
- **AC-16:** Agenda can be independently configured per sub-batch.
- **AC-17:** Factory route can be independently configured per sub-batch.
- **AC-18:** Checklist, information, parking, activities, announcements, and emergency contacts support appropriate scopes.
- **AC-19:** Resolution follows Sub-batch override → Batch default → Global default.
- **AC-20:** The system never silently uses another sub-batch's content as fallback.
- **AC-21:** Batch 2 does not automatically inherit Batch 1 content.
- **AC-22:** Admin can explicitly copy selected content to another batch/sub-batch.

## Participants/security
- **AC-23:** Admin can assign a participant to a valid sub-batch.
- **AC-24:** Backend rejects assignment when the sub-batch does not belong to the selected batch.
- **AC-25:** Public users cannot view participant lists/private details.
- **AC-26:** Event Admin cannot manage scopes outside their permissions.
- **AC-27:** Important admin changes are audited.

## Public experience
- **AC-28:** Guest can browse all published batches without signing in.
- **AC-29:** Batch page lists its published sub-batches.
- **AC-30:** Sub-batch page clearly identifies its batch, date, agenda, and relevant information.
- **AC-31:** Factory route supports visual/map and ordered timeline views.
- **AC-32:** Public application is responsive on mobile.
- **AC-33:** Official safety, route, parking, and emergency information is never fabricated.
- **AC-34:** Previous batches remain accessible when public archive visibility is enabled.

---

# 12. MVP Scope

## P0 – First usable release
- Public Home with Active Events.
- All Batches catalogue.
- Batch and sub-batch detail pages.
- Admin authentication and roles.
- Batch and sub-batch CRUD.
- Admin-controlled Active status supporting multiple active sub-batches.
- Draft/Published/Archived workflow.
- Participant assignment and My Sub-batch if identity is enabled for MVP.
- Agenda/rundown per sub-batch.
- Factory route per sub-batch.
- General information and preparation checklist.
- Parking and emergency contacts.
- Announcements.
- Scope-aware content resolution.
- Backend validation and basic audit log.

## P1 – Recommended next phase
- Participant CSV/XLSX import/export.
- Activities CMS.
- In-app notifications.
- Media library.
- Batch/sub-batch duplication with selective content copy.
- PWA installation and selected offline information.
- Search/filter for large batch catalogue.
- Detailed audit history and dashboard metrics.

## Out of scope unless separately approved
- Online ticketing/payment.
- Public participant directory.
- Live indoor positioning.
- Real-time visitor tracking inside factory.
- Unapproved HR/employee master-system integration.
- Automated safety decisions.
- Fabricated factory navigation data.

---

# 13. Suggested Technical Direction

This is a preference, not permission to override the existing repository without an audit.

Preferred stack, subject to Phase 0:
- Frontend: Angular 20+ standalone components.
- UI: Tailwind CSS and PrimeNG.
- Backend: NestJS.
- ORM: TypeORM.
- Database: MySQL 8.
- Deployment: Cloudflare Pages for frontend; Ubuntu VPS with Nginx for backend.

Technical principles:
- Separate public and admin feature areas.
- Use reusable components for batch/sub-batch context.
- Implement scope resolution in a clear domain/service layer.
- Enforce authorization and scope validation in backend.
- Use database migrations and typed API contracts.
- Keep environment-specific configuration and secrets outside source code.

Suggested frontend feature areas:
- `core`, `shared`
- `public/home`
- `public/batches`
- `public/sub-batches`
- `public/agenda`
- `public/factory-route`
- `public/information`
- `public/announcements`
- `participant`
- `admin/dashboard`
- `admin/batches`
- `admin/sub-batches`
- `admin/participants`
- `admin/content`
- `admin/users`
- `admin/audit-logs`

Suggested backend modules:
- `auth`, `users`, `roles`
- `batches`, `sub-batches`
- `participants`, `assignments`
- `agenda`, `factory-routes`
- `content`, `parking`, `activities`
- `emergency-contacts`, `announcements`, `notifications`
- `media`, `audit-logs`

---

# 14. Antigravity Implementation Plan

## Phase 0 – Repository discovery (mandatory)
- Inspect repository tree and package manifests.
- Identify architecture, coding conventions, and existing features.
- Inspect database schema/entities/migrations.
- Identify authentication and authorization.
- Identify reusable UI components.
- Inspect deployment configuration and environment variables without exposing secrets.
- Run existing build/tests if possible.

Deliver before coding:
- Repository audit.
- Existing feature inventory.
- Gap analysis against this PRD.
- Proposed data model and migration plan.
- Implementation sequence.
- Risks and open questions.

Do not begin a broad rewrite before reporting Phase 0 findings.

## Phase 1 – Domain foundation
- Implement/adapt Batch and Sub-batch entities.
- Implement Draft/Published/Archived and admin-controlled Active states.
- Add ownership constraints and migrations.
- Establish scope conventions.
- Add role/scope authorization foundation.

## Phase 2 – Participant assignment
- Implement participant and assignment model.
- Implement assignment management.
- Validate batch/sub-batch relationship.
- Implement My Sub-batch without restricting browsing.

## Phase 3 – Public browsing
- Implement Home Active Events.
- Implement All Batches catalogue.
- Implement batch and sub-batch details.
- Implement public visibility and scope resolution.

## Phase 4 – Event content
- Implement agenda/rundown.
- Implement factory route and route stops.
- Implement checklist and general information.
- Implement parking, activities, emergency contacts, and announcements according to priority.

## Phase 5 – Admin CMS
- Implement batch/sub-batch management.
- Implement Active display controls.
- Implement participant assignment.
- Implement content editors and publication workflow.
- Implement preview and audit log.

## Phase 6 – Quality and release preparation
- Add unit/integration/e2e tests where practical.
- Test authorization and content-scope boundaries.
- Test responsive UI.
- Add PWA/offline features if included in release scope.
- Verify backups and deployment process.
- Conduct organizer UAT and prepare rollback plan.

---

# 15. Required Test Scenarios

1. Create Batch 1 with 1A and 1B.
2. Set different dates for 1A and 1B.
3. Assign Participant A to 1A and Participant B to 1B.
4. Activate both 1A and 1B.
5. Confirm Home displays both active sub-batches.
6. Confirm Participant A can browse 1B and Participant B can browse 1A.
7. Confirm My Sub-batch points to each participant's own assignment.
8. Configure different rundowns for 1A and 1B; verify no cross-display.
9. Configure different factory routes for 1A and 1B; verify no cross-display.
10. Create Batch 2 with a different event concept and content.
11. Confirm Batch 2 does not inherit Batch 1 content unless explicitly copied/shared.
12. Confirm creating Batch 2 does not change Batch 1.
13. Deactivate 1A while keeping it Published; verify it remains in All Batches but is removed from Active Events.
14. Keep 1B Active; verify it remains on Home.
15. Mark a sub-batch Active while its content is Draft; verify Draft content remains hidden.
16. Confirm Guest can browse all published batches without an account.
17. Confirm Guest cannot view participant personal details.
18. Confirm Event Admin cannot modify batches outside their assigned scope.
19. Confirm invalid assignment to a sub-batch from another batch is rejected.
20. Confirm archived visibility follows the public archive setting.

---

# 16. Organizer Content and Asset Checklist

Organizers should provide and approve the following per batch/sub-batch as applicable:
- Official event name and description.
- Event concept/theme.
- Confirmed event dates and times.
- Sub-batch identifiers and participant assignment data.
- Approved rundown/agenda.
- Approved factory visit route and map/floor plan.
- Approved visitor safety instructions.
- Preparation checklist and dress code.
- Parking and arrival information.
- Activities and activity schedules.
- Emergency contact details.
- General visitor information and FAQs.
- Announcements and media assets.
- Official logo/brand assets and usage guidance.

When unavailable, use placeholders such as:
- `[Awaiting organizer confirmation]`
- `[Official route map to be provided]`
- `[Emergency contact to be confirmed]`

---

# 17. Definition of Done

A release is ready when:
- The application follows Application → Batch → Sub-batch structure.
- Multiple sub-batches can be Active simultaneously.
- Active status is admin-controlled and independent from publication/date.
- Participants are assigned to a sub-batch but can browse all published batches.
- Home prioritizes all Active + Published batches/sub-batches.
- Each sub-batch can have independent event information.
- Content resolution prevents accidental cross-session information leakage.
- Batch 2 can be created without affecting Batch 1.
- Admin permissions are enforced server-side.
- Participant personal data is protected.
- Critical acceptance criteria and test scenarios pass.
- No unverified ADM operational information has been invented.
- Organizer UAT is completed.
- Deployment and rollback instructions are documented.

---

# 18. Initial Prompt to Antigravity

Place this file in the repository as `PRD.md`, or provide Antigravity with its actual path. Then use:

```text
Baca file PRD.md secara menyeluruh dan jadikan dokumen tersebut sebagai product source of truth.

Perhatikan secara khusus bahwa aplikasi ini adalah platform multi-batch dan multi-sub-batch:
- Satu batch dapat memiliki beberapa sub-batch, misalnya Batch 1 memiliki 1A dan 1B.
- Setiap sub-batch dapat memiliki tanggal, peserta, rundown, konsep acara, factory visit, dan informasi operasional yang berbeda.
- Peserta ditempatkan pada sub-batch tertentu, tetapi tetap boleh melihat seluruh batch dan sub-batch yang dipublikasikan.
- Home harus memprioritaskan semua batch/sub-batch yang ditandai Active oleh Admin. Beberapa sub-batch dapat aktif bersamaan.
- Active status dikontrol Admin dan terpisah dari status Published serta tanggal pelaksanaan.
- Batch baru tidak boleh mengubah atau otomatis mewarisi konten batch lama.

Mulai dari Phase 0 – Repository Discovery. Analisis struktur project, teknologi, fitur existing, database, autentikasi, deployment, dan gap terhadap PRD.

Jangan langsung melakukan coding, rewrite, atau membuat asumsi tentang struktur repository. Berikan hasil audit, gap analysis, usulan data model, risiko, pertanyaan yang masih perlu dikonfirmasi, dan development plan terlebih dahulu.

Jangan mengarang informasi resmi ADM, factory route, safety procedure, parking direction, emergency contact, atau brand guideline. Gunakan placeholder sampai materi resmi diberikan.
```

---

**End of PRD**
