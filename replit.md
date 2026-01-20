# DataVault - Enterprise Data Management System

## Overview

DataVault is an enterprise data management system designed for organizations handling sensitive data. It provides secure data entry, role-based access control, comprehensive activity logging, and integrated analytics. The system serves both internal teams (administrators, data entry personnel, supervisors, analysts, IT staff) and external clients (individual clients, organizations) with appropriate permission levels.

The application follows a monorepo structure with a React frontend, Express backend, and PostgreSQL database using Drizzle ORM.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state management
- **UI Components**: Shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom enterprise color palette (trust blue #0052CC, professional navy #2C3E50, success green #27AE60)
- **Build Tool**: Vite for development and production builds
- **Theme Support**: Light/dark mode with system preference detection

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Authentication**: Replit Auth integration using OpenID Connect with Passport.js
- **Session Management**: PostgreSQL-backed sessions via connect-pg-simple
- **API Design**: RESTful endpoints under `/api` prefix
- **Role-Based Access Control**: Middleware-based permission checking with 7 distinct roles

### Database Layer
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Key Tables**: users, sessions, user_roles, permissions, activity_logs, data_entries, countries, states, cities, categories, documents
- **Full-Text Search**: PostgreSQL tsvector with GIN indexes for document search

### Role System
The application implements a comprehensive RBAC system with these roles:
- **Internal**: admin, data_entry, supervisory, analyst, junior_it
- **External**: individual_client, organization

Each role has specific permissions for creating, reading, updating, and approving data entries.

### Project Structure
```
├── client/           # React frontend
│   └── src/
│       ├── components/  # UI components including shadcn/ui
│       ├── hooks/       # Custom React hooks
│       ├── lib/         # Utility functions
│       └── pages/       # Route components
├── server/           # Express backend
│   ├── replit_integrations/  # Replit Auth setup
│   └── routes.ts     # API route definitions
├── shared/           # Shared types and schema
│   ├── schema.ts     # Drizzle database schema
│   └── models/       # Data models
└── migrations/       # Database migrations
```

### Key Design Patterns
- **Storage Interface**: `IStorage` interface in `server/storage.ts` abstracts database operations
- **Query Client**: Centralized TanStack Query configuration with custom fetch wrapper
- **Component Composition**: Shadcn/ui patterns with slot-based composition
- **Path Aliases**: `@/` for client source, `@shared/` for shared code

## External Dependencies

### Database
- **PostgreSQL**: Primary data store (DATABASE_URL environment variable required)
- **Drizzle ORM**: Database migrations via `npm run db:push`

### Authentication
- **Dual Authentication**: Supports both Replit Auth (OIDC) and custom username/password authentication
- **Custom Auth**: Username/password login with bcrypt password hashing via POST /api/auth/login
- **Replit Auth**: OpenID Connect authentication (requires REPL_ID, ISSUER_URL, SESSION_SECRET)
- Session storage in PostgreSQL sessions table
- **Demo Credentials**: admin/admin123, dataentry/data123, analyst/analyst123

### Landing Page Design
- **Branding**: "LRP Data Vault" with professional dark theme
- **Typography**: Bebas Neue for display headings, Inter for body text
- **Layout**: Header (logo + local time), expandable sign-in form, footer (trademark + help)
- **Animation**: Canvas-based subtle particle animation
- **Footer**: "™ [year] EG Inc. All rights reserved."

### UI Libraries
- **Radix UI**: Accessible component primitives
- **Recharts**: Data visualization for analytics dashboard
- **Lucide React**: Icon library

### Document Management
- **Document Library**: Full-text search across ingested case documents
- **Text Extraction**: mammoth.js for DOCX file processing
- **Field Extraction**: Intelligent parsing of victim names, crime types, dates, locations with confidence scoring
- **Search Engine**: PostgreSQL tsvector with websearch_to_tsquery for user-friendly queries
- **Highlighted Results**: ts_headline provides search snippets with matching terms highlighted
- **22 Documents**: Ingested from attached_assets/document_files directory

### Build & Development
- **Vite**: Frontend bundling with HMR
- **esbuild**: Server-side bundling for production
- **TypeScript**: Full type safety across frontend and backend