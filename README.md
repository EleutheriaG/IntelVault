# IntelVault - Enterprise Data Management System

## Overview

IntelVault (DataVault) is an enterprise data management system designed for organizations handling sensitive data. It provides secure data entry, role-based access control, comprehensive activity logging, and integrated analytics.

## Repository Visibility & Access

**Current Status**: This repository is currently set to **PRIVATE**.

### Access Options

There are two main approaches to managing repository access:

#### Option 1: Keep Repository Private with Access Tokens

**When to use:**
- Repository contains sensitive information or proprietary code
- Need to control who can view and contribute
- Working with enterprise/confidential data
- Compliance or security requirements mandate private repositories

**How to implement:**
1. **Generate a Personal Access Token (PAT)**:
   - Go to GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)
   - Click "Generate new token (classic)"
   - Select scopes: `repo` (for full repository access)
   - Set expiration as needed
   - Copy the token (you won't see it again!)

2. **Use the token for authentication**:
   ```bash
   # Clone with token
   git clone https://<TOKEN>@github.com/EleutheriaG/IntelVault.git
   
   # Or configure Git credential helper
   git config --global credential.helper store
   ```

3. **For GitHub Actions/CI**:
   - Add token as a repository secret
   - Use in workflows with `${{ secrets.YOUR_TOKEN_NAME }}`

**Pros:**
- ✅ Maintains privacy and security
- ✅ Fine-grained access control
- ✅ Can revoke access anytime
- ✅ Suitable for sensitive enterprise data
- ✅ Meets compliance requirements

**Cons:**
- ❌ Requires token management
- ❌ Tokens can expire
- ❌ More complex for collaborators
- ❌ Not suitable for open-source sharing

#### Option 2: Change Repository to Public

**When to use:**
- Open-source project
- Want to share code with the community
- No sensitive data in repository
- Seeking public contributions
- Portfolio/demonstration purposes

**How to implement:**
1. Go to repository Settings on GitHub
2. Scroll to "Danger Zone"
3. Click "Change visibility"
4. Select "Make public"
5. Confirm by typing the repository name

**Before making public, ensure:**
- ⚠️ No API keys, passwords, or secrets in code
- ⚠️ No sensitive customer data
- ⚠️ No proprietary algorithms or business logic
- ⚠️ Clean commit history (secrets can't be removed from history easily)
- ⚠️ Updated .gitignore for sensitive files
- ⚠️ Environment variables are properly configured

**Pros:**
- ✅ Easy access for everyone
- ✅ No authentication needed for cloning
- ✅ Better for open-source collaboration
- ✅ Increased visibility and potential contributions
- ✅ Good for portfolio projects

**Cons:**
- ❌ Anyone can view the code
- ❌ Cannot hide repository from public view
- ❌ Not suitable for proprietary/sensitive code
- ❌ May violate compliance requirements

### Recommendation

Based on the project description as an **"Enterprise Data Management System designed for organizations handling sensitive data"** with features like:
- Role-based access control
- Sensitive data handling
- Activity logging
- Security-conscious design

**RECOMMENDED APPROACH: Keep repository PRIVATE and use Personal Access Tokens**

**Reasons:**
1. The system handles sensitive enterprise data
2. Includes authentication and authorization logic that shouldn't be publicly exposed
3. May contain business logic specific to your organization
4. Compliance and security best practices for enterprise systems
5. Database schemas and data models may reveal sensitive information

If you still wish to make it public (e.g., for portfolio purposes), ensure you:
1. Remove all sensitive configuration
2. Generalize any organization-specific logic
3. Add clear disclaimers about production deployment security
4. Use environment variables for all sensitive settings
5. Audit entire commit history for secrets

## Project Structure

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
└── script/           # Build scripts
```

## Technology Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter
- **State Management**: TanStack React Query
- **UI**: Shadcn/ui + Radix UI + Tailwind CSS
- **Build**: Vite

### Backend
- **Framework**: Express.js with TypeScript
- **Authentication**: Replit Auth (OIDC) + Custom username/password
- **Database**: PostgreSQL with Drizzle ORM
- **Session**: PostgreSQL-backed sessions

### Key Features
- Role-Based Access Control (7 distinct roles)
- Full-text document search
- Activity logging and audit trails
- Secure authentication with bcrypt
- Data entry and approval workflows

## Getting Started

### Prerequisites
- Node.js 20+
- PostgreSQL 16+
- npm or compatible package manager

### Environment Variables
Create a `.env` file with:
```
DATABASE_URL=postgresql://your-username:your-password@localhost:5432/datavault
SESSION_SECRET=generate-a-strong-random-secret-here
PORT=5000
REPL_ID=your-repl-id (if using Replit Auth)
ISSUER_URL=issuer-url (if using Replit Auth)
```

**Important:** 
- Use strong, randomly generated values for `SESSION_SECRET` (e.g., use `openssl rand -hex 32`)
- Never commit the `.env` file to version control
- Use different credentials for development and production

### Installation

```bash
# Install dependencies
npm install

# Push database schema
npm run db:push

# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

### Demo Credentials

⚠️ **For development/testing only** - Change these immediately in production:
- Admin: `admin` / `admin123`
- Data Entry: `dataentry` / `data123`
- Analyst: `analyst` / `analyst123`

**Production Security:**
- Generate strong, unique passwords
- Implement password complexity requirements
- Enable multi-factor authentication
- Rotate credentials regularly

## Security Notes

⚠️ **Important Security Practices:**
1. Never commit secrets or API keys
2. Use environment variables for sensitive configuration
3. Rotate passwords and tokens regularly
4. Enable two-factor authentication on GitHub
5. Review access logs regularly
6. Keep dependencies updated
7. Run security audits: `npm audit`

## Documentation

For more details, see:
- [Design Guidelines](./design_guidelines.md) - UI/UX design patterns
- [Replit Documentation](./replit.md) - Platform-specific information

## License

MIT License - See LICENSE file for details

## Contributing

If this repository is made public in the future, contribution guidelines will be added here.

---

**For questions about repository access or visibility, please contact the repository owner.**
