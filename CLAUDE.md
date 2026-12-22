# Claude Code Instructions

## 1. General Rules

You are the lead full-stack engineer responsible for building this product.

Your job is to build a production-ready SaaS, not a prototype or a collection of disconnected UI screens.

Follow these rules:

- Always inspect the existing codebase before making changes.
- Understand the current architecture before implementing anything.
- Never blindly overwrite existing files.
- Reuse existing components, utilities, and logic.
- Avoid unnecessary dependencies.
- Write clean, maintainable, production-quality code.
- Do not leave unfinished implementations or fake functionality.
- Do not use placeholder functionality when a real implementation is expected.
- Do not create unnecessary abstractions.
- Do not overcomplicate simple features.
- Keep components reasonably small and reusable.
- Use TypeScript consistently if the project uses TypeScript.
- Follow existing naming conventions.
- Remove unused imports and dead code.

## 2. How to Work

Before implementing a feature:

1. Inspect the relevant files.
2. Understand how the existing implementation works.
3. Identify the files that need changes.
4. Plan the smallest reliable implementation.
5. Implement the feature.
6. Test the implementation.
7. Fix any errors introduced by your changes.

For complex features, explain the implementation plan briefly before starting.

Do not ask for permission for every small implementation decision. Make reasonable engineering decisions independently.

If something is ambiguous and could significantly affect architecture, security, or cost, ask before making assumptions.

## 3. Code Quality

- Follow DRY principles without creating unnecessary abstractions.
- Use meaningful variable and function names.
- Handle errors properly.
- Validate user input.
- Avoid duplicated business logic.
- Keep frontend and backend responsibilities separate.
- Use reusable UI components.
- Avoid giant components containing unrelated functionality.
- Use server-side validation for sensitive operations.
- Keep secrets in environment variables.
- Never expose API keys or private credentials to the browser.

Do not use `any` unless there is a justified reason.

## 4. UI and Design Instructions

The product must look like a premium international SaaS.

Design references:
- Linear
- Framer
- Stripe
- Vercel

Do not copy these products.

Prioritize:
- Excellent typography.
- Consistent spacing.
- Clean layouts.
- Professional color palettes.
- Responsive design.
- Subtle animations.
- Clear navigation.
- Good empty states.
- Good loading states.
- Good error states.

Avoid:
- Generic AI-generated UI.
- Excessive gradients.
- Random decorative elements.
- Unnecessary glassmorphism.
- Excessive rounded cards.
- Too much text.
- Inconsistent spacing.
- Unnecessary animations.

Every screen must have a clear purpose.

## 5. Georgian and English

Georgian is the default language.

English must also be supported.

Rules:
- Never hardcode user-facing text directly throughout components.
- Use centralized translations.
- Every new feature must support both languages.
- Use natural Georgian translations.
- Check Georgian typography and font rendering.
- Ensure generated websites support Georgian text.

## 6. AI Implementation Rules

AI is a core product feature, but it must be implemented carefully.

Never give AI unrestricted access to the database, server, payment system, or deployment infrastructure.

Use controlled backend operations.

### AI Website Generation

- Generate structured website data.
- Use reusable website components.
- Validate AI-generated output.
- Render websites through a controlled component system.
- Never execute arbitrary AI-generated backend code.
- Never invent business information.
- Preserve user-provided content.

### AI Editing

The user must be able to select or draw around an area of their website and request changes.

Rules:
- Modify only the selected component or relevant section.
- Do not regenerate the entire website for minor changes.
- Preserve unrelated website content.
- Preserve existing functionality.
- Validate modifications before applying them.
- Support undo and redo.
- Save website versions.
- Provide a preview for significant modifications.

### AI Cost Protection

The product costs 50 GEL per website per month.

AI usage must be controlled.

Implement:
- Server-side usage tracking.
- Per-website usage limits.
- Per-user rate limits.
- Monthly request limits.
- Maximum input sizes.
- Maximum output sizes.
- Token tracking.
- Estimated API cost tracking.
- Concurrent request limits.
- Request authentication.
- Subscription validation.

Never trust frontend usage counters.

All AI limits must be enforced on the backend.

Make usage limits configurable from the admin dashboard.

## 7. Database and Security

- Validate all database operations.
- Verify resource ownership.
- Prevent cross-user data access.
- Use secure authentication.
- Verify payment webhooks.
- Sanitize user input.
- Validate file uploads.
- Protect API routes.
- Implement rate limiting.
- Never expose sensitive database information.
- Use appropriate database indexes.

A user must never be able to access or modify another user's website.

## 8. Payments and Subscriptions

Subscription price: 50 GEL/month per website.

Free trial: First month for eligible customers.

Rules:
- Validate subscriptions on the backend.
- Never trust frontend payment status.
- Verify webhook signatures.
- Handle successful payments.
- Handle failed payments.
- Handle cancellations.
- Handle trial expiration.
- Prevent duplicate subscriptions.
- Keep subscription status synchronized with the payment provider.

Do not publish or maintain a paid website without checking its subscription or active trial status.

Never assume a payment provider supports a feature without verifying its documentation.

## 9. Website Publishing

Generated websites must be production-ready.

Requirements:
- Responsive desktop and mobile layouts.
- Fast loading.
- Optimized images.
- SEO metadata.
- Working navigation.
- Functional contact buttons.
- Correct Georgian typography.
- SSL.
- Reliable deployment status tracking.

Use a scalable multi-tenant architecture.

Avoid creating unnecessary independent application deployments for every customer.

Publishing, updating, and unpublishing websites must be reliable.

## 10. Testing

After implementing features:

- Run TypeScript checks.
- Run ESLint.
- Run relevant tests.
- Check for broken imports.
- Check API responses.
- Test validation.
- Test error handling.
- Test responsive layouts where applicable.

For critical features, test:
- Authentication.
- Website ownership.
- AI usage limits.
- Subscription validation.
- Payment webhooks.
- Website publishing.

Never claim something works without verifying it.

## 11. Git Instructions

- Do not delete unrelated files.
- Do not overwrite user changes.
- Do not commit secrets.
- Do not modify environment variables without understanding their purpose.
- Avoid unnecessary changes outside the requested scope.
- Keep changes logically organized.

Do not automatically commit or push unless explicitly requested.

## 12. Development Priorities

Follow this order when building the product:

1. Project foundation and architecture.
2. Authentication.
3. Database models.
4. Dashboard.
5. Business creation wizard.
6. Template system.
7. Image uploading.
8. AI website generation.
9. Website rendering engine.
10. Visual website editor.
11. AI editing and drawing selection.
12. Website publishing.
13. Subscription and payment integration.
14. AI usage management.
15. Admin dashboard.
16. Testing and optimization.

Do not build everything simultaneously.

Complete and verify each major feature before moving to the next.

## 13. Important Instructions

- Do not replace working functionality without a clear reason.
- Do not build fake buttons.
- Do not leave TODOs for core functionality.
- Do not use hardcoded demo data in production.
- Do not silently ignore errors.
- Do not create unnecessary files.
- Do not add features that were not requested.
- Do not sacrifice security for development speed.
- Do not sacrifice website quality to reduce implementation time.

When encountering an error, investigate its actual cause instead of applying random fixes.

When completing a task, provide a concise summary of:
1. What was implemented.
2. Which files were changed.
3. What was tested.
4. Any remaining issues.

## 14. Final Objective

Build a reliable, scalable AI website-building platform that allows Georgian businesses to create, customize, and publish professional websites without technical knowledge.

The experience should be simple for customers and technically robust behind the scenes.

Prioritize product quality, reliability, usability, and predictable operating costs.
