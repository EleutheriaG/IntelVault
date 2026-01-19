# Enterprise Data Management System - Design Guidelines

## Design Approach
**Reference-Based**: Drawing inspiration from Salesforce and ServiceNow's enterprise platforms, focusing on robust role-based interfaces, data clarity, and professional security-conscious design patterns.

## Core Design Principles
- **Trust & Security First**: Visual indicators for security status, clear permission boundaries, audit trail visibility
- **Role-Based Clarity**: Distinct visual hierarchies for different user types without overwhelming complexity
- **Data Integrity**: Clean, scannable layouts that minimize errors and maximize comprehension
- **Enterprise Professional**: Polished, trustworthy aesthetic appropriate for sensitive data handling

---

## Typography System
**Primary Font**: Inter (clean, modern, excellent for data-heavy interfaces)
**Fallbacks**: IBM Plex Sans, Roboto, system fonts

**Scale**:
- Display/Dashboard Headers: 32px (font-semibold)
- Section Headers: 24px (font-semibold)
- Card Titles: 18px (font-medium)
- Body Text: 16px (font-normal)
- Data Labels: 14px (font-medium)
- Metadata/Timestamps: 13px (font-normal, text-gray-600)
- Form Labels: 14px (font-medium)

---

## Layout System
**Spacing Units**: Tailwind scale - primarily p-4, p-6, p-8, gap-4, gap-6, mb-8
**Container**: max-w-7xl for main content areas, full-width for dashboards

**Grid Patterns**:
- Dashboard cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Data tables: Full-width responsive tables with horizontal scroll on mobile
- Role-based panels: 2-column layouts (sidebar + main content) for admin/supervisory roles

---

## Color Palette (As Specified)
- **Primary**: #0052CC (trust blue) - CTAs, active states, key actions
- **Secondary**: #2C3E50 (professional navy) - headers, important text
- **Accent**: #27AE60 (success green) - confirmations, success states, valid data
- **Background**: #F4F5F7 (neutral grey) - page backgrounds
- **Text**: #172B4D (deep blue-grey) - primary text
- **Alert**: #E74C3C (warning red) - errors, warnings, critical actions
- **Borders**: #DFE1E6 (light grey) - card borders, dividers

---

## Component Library

### Navigation
- **Top Navigation Bar**: Full-width with logo, role indicator badge, user profile, logout
- **Sidebar** (for internal users): Vertical navigation with icons, collapsible on mobile, role-specific menu items
- **Breadcrumbs**: For multi-level navigation in data entry and admin sections

### Dashboard Cards
- **Structure**: White background (#FFFFFF), border (#DFE1E6), rounded corners (rounded-lg), shadow (shadow-sm)
- **Content**: Icon + metric/title, primary data, secondary metadata
- **Spacing**: p-6 internal padding, gap-6 between cards
- **Role Indicators**: Colored top border (4px) indicating user role/permissions

### Data Entry Forms
- **Layout**: Single-column forms with clear field grouping, white cards on grey background
- **Inputs**: Large touch targets (h-10), clear labels above fields, validation dropdowns with search
- **Validation States**: Green border for valid, red border + error message for invalid
- **Submit Actions**: Primary button (#0052CC) with confirmation modal for critical operations

### Activity Logs
- **Table Format**: Striped rows, fixed header, sortable columns
- **Columns**: Timestamp, User/Role, Action Type, Affected Data, Status
- **Filters**: Top toolbar with date range picker, role filter, action type filter
- **Visual Coding**: Color-coded action types (green=create, blue=read, yellow=update, red=delete)

### Role-Based Dashboards
**Internal Users (Data Entry, Supervisory, Analysts, IT, Admin)**:
- Active interface with CTAs, data entry forms, edit capabilities
- 3-column card grid showing relevant metrics
- Quick actions panel with primary role functions

**External Users (Individual Clients, Organizations)**:
- Read-only interface with distinct visual treatment (no edit icons)
- 2-column layout emphasizing data consumption over interaction
- Clear "Read-Only Access" banner at top

### Admin Panel
- **User Management**: Table with inline role assignment, search/filter toolbar
- **Activity Review**: Comprehensive log viewer with advanced filtering
- **Visual Hierarchy**: Nested cards for different admin sections, danger zone styling for critical actions

### Data Visualization Integration
- **Tableau Embed Area**: Dedicated full-width section with loading states
- **Filter Controls**: Sidebar panel matching Tableau's filtering options
- **Responsive Container**: Maintains aspect ratio, scrollable on smaller screens

---

## Security & Trust Indicators
- **Permission Badges**: Small colored badges showing current user role
- **Lock Icons**: Next to sensitive data fields or restricted actions
- **Session Timeout**: Prominent countdown timer when approaching timeout
- **Audit Trail Links**: Subtle "View History" links on critical data

---

## Responsive Behavior
- **Desktop (1024px+)**: Full multi-column layouts, sidebar navigation visible
- **Tablet (768px-1023px)**: 2-column grids, collapsible sidebar
- **Mobile (<768px)**: Single column, hamburger menu, full-width cards, stacked forms

---

## Accessibility
- WCAG AA contrast ratios maintained across all color combinations
- Clear focus states with 2px #0052CC outline
- Keyboard navigation support for all interactive elements
- Screen reader labels for icon-only buttons
- Error messages announced to assistive technologies

---

## Images
**No hero images** - This is an enterprise dashboard application focused on data management and security. Visual emphasis on clean interfaces, data clarity, and functional design over marketing imagery.