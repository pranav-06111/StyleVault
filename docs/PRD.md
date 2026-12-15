# StyleVault — Product Requirements Document

**Version:** 1.0 | **Status:** Initial MVP scope reviewed  
**Tagline:** Your wardrobe. Your style. Your space.

## 1. Product overview
StyleVault is a full-stack web application for organizing a personal wardrobe, creating outfit combinations and managing saved looks through a premium, responsive interface.

## 2. Problem statement
Users may struggle to remember their clothing inventory, discover new combinations and organize their personal style. StyleVault aims to centralize these activities. These assumptions have not yet been validated through user research.

## 3. Target users
Primary: college students and fashion enthusiasts. Secondary: young professionals and fashion content creators.

## 4. Goals
- Enable users to digitize and manage their own wardrobe.
- Enable users to create and save outfits from existing clothing.
- Deliver a polished, responsive end-to-end web application.
- Develop practical skills in JavaScript, backend APIs, databases, authentication, authorization, testing and deployment.

## 5. MVP functional requirements

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR01 | Registration | Valid unique email and password create an account; invalid or duplicate input is rejected. |
| FR02 | Login/logout | Valid credentials establish a session; logout invalidates the session as designed. |
| FR03 | Password security | Passwords are hashed and never returned in API responses. |
| FR04 | Persistent sessions | Refreshing the page preserves a valid session; expired sessions require login. |
| FR05 | Clothing upload | An authenticated user can upload an allowed image (JPEG, PNG, WebP) within the 5 MB size limit. |
| FR06 | Clothing details | Users can record name, category, colour, fit, and optional brand, gender, season, tags, favourite status, and notes. |
| FR07 | Edit/delete clothing | Users can modify or delete their own items only. Deletion handles dependent outfits explicitly. |
| FR08 | Wardrobe search/filter | Users can search and filter their own items by name, category, colour, fit, season, tag, and favourite status. |
| FR09 | Combine items | Users can select their own clothing items and arrange them on a persistent 2D canvas (position, size, layer order). |
| FR10 | Save outfit | Users can name, favourite, add notes, and save a combination with its canvas layout for later use. |
| FR11 | Occasion & season | Users can categorize outfits by occasion, season, and optional gender metadata. |
| FR12 | Edit/delete outfits | Users can change or remove their own outfits only. |
| FR13 | Wardrobe overview | Dashboard displays counts derived from the user's saved records. |
| FR14 | Recent clothing | Dashboard displays recently added items. |
| FR15 | Saved outfits | Users can view their saved combinations. |
| FR16 | Profile & password | Users can view/update permitted personal details and change their password by verifying their current password. |
| FR17 | Responsive UI | Core flows are usable on desktop and mobile. |

## 6. Authorization and privacy
All wardrobes and outfits are private in V1. Anonymous visitors may access public landing and authentication pages only. Authenticated users may access and modify their own resources only. Ownership is checked on the server for every protected operation, including image access and outfit item selection. Hiding frontend controls is not a security boundary. Admin and community roles are deferred to V2.

## 7. Pages and user flow
Landing page → Register or Login → Dashboard → My Wardrobe → Add Clothing → Outfit Studio → My Outfits.

Profile & Settings and logout are accessible from authenticated navigation. Editing and deletion are accessible from the corresponding collection pages.

## 8. Non-functional requirements
- Security: password hashing, secure session handling, server-side input validation, parameterized SQL, rate limiting for authentication, protected image access and secrets stored outside source control.
- Usability: clear navigation, accessible labels, keyboard operation, readable contrast, loading, empty and error states.
- Reliability: database constraints and consistent error responses; handle unsuccessful uploads and database operations without leaving inconsistent records.
- Maintainability: modular code, Git history, documented environment setup and API tests.

## 9. Proposed technology stack
React + Vite, Tailwind CSS, JavaScript, Node.js, Express, PostgreSQL, node-postgres (`pg`), bcrypt, JWT-based sessions with HTTP-only cookies (session expiry, revocation and CSRF protection to be designed), Cloudinary or equivalent protected image storage, Postman, Git/GitHub. Prisma is optional later. Vercel and Railway are proposed deployment providers, subject to availability and cost.

## 10. Design direction
Contemporary editorial fashion minimalism with a strictly monochromatic palette (`#E5E5E5`, `#F5F5F5`, `#0A0A0A`, `#666666`, `#FFFFFF`), sharp `0px` rectangular geometry, `Red Hat Text` / `Instrument Sans` / `Red Hat Mono` typography, and high-contrast studio photography. See [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) and [UI_UX_SPECIFICATION.md](./UI_UX_SPECIFICATION.md) for the canonical Phase 3 specifications.

## 11. Out of scope for MVP
V2: wear count tracking and most-worn sorting, forgot-password and email-based recovery, outfit calendar, wishlist, advanced analytics, public profiles, community feed, likes, follows and admin moderation. V3: optional AI recommendations, clothing classification and colour compatibility analysis. AI/ML is on standby during the core backend learning project.

## 12. Definition of done
- All 17 MVP requirements implemented and tested.
- A user can register, log in, upload clothing, create an outfit and retrieve it after refreshing.
- Tests verify that one user cannot access or modify another user's private resources.
- Core flows work on desktop and mobile.
- Application deployed with a documented setup and no committed secrets.

## 13. Next phase
System design: architecture, entity relationships, database schema, API contracts and authentication/session design. Decide deletion behavior, image storage access strategy and deployment constraints before implementation.

## 14. Learning approach
Understand the concept, write code, test, debug and commit. AI may assist with explanations and styling, but core backend code should be understood and explainable independently.
