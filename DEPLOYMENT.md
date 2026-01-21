# Deployment Guide

## Overview

This document describes the deployment process for IntelVault to production.

## Deployment Architecture

IntelVault is configured for deployment on Replit with autoscaling capabilities. The deployment configuration is defined in `.replit` file.

### Build Process

The application uses a two-stage build process:

1. **Client Build**: Vite bundles the React frontend into static assets
2. **Server Build**: esbuild bundles the Express backend into a single CommonJS file

Build command:
```bash
npm run build
```

Build outputs:
- `dist/index.cjs` - Bundled server application
- `dist/public/` - Static client assets
  - `index.html` - Main HTML file
  - `assets/` - CSS and JavaScript bundles

### Production Environment

**Runtime Command:**
```bash
NODE_ENV=production node dist/index.cjs
```

**Port Configuration:**
- Default port: 5000 (configured via PORT environment variable)

## GitHub Actions Deployment

### Automated Deployment Workflow

The repository includes a GitHub Actions workflow (`.github/workflows/deploy.yml`) that:

1. **Triggers on:**
   - Push to `main` branch
   - Manual workflow dispatch with environment selection

2. **Build Job:**
   - Checks out code
   - Sets up Node.js 20
   - Installs dependencies
   - Builds the application
   - Uploads build artifacts

3. **Deploy Job:**
   - Downloads build artifacts
   - Displays deployment information
   - Ready for integration with deployment target

### Manual Deployment

To manually trigger deployment:

1. Go to GitHub Actions tab
2. Select "Deploy to Production" workflow
3. Click "Run workflow"
4. Select environment (production or staging)
5. Click "Run workflow" button

## Environment Variables

Required environment variables for production:

```bash
NODE_ENV=production
PORT=5000
DATABASE_URL=<postgresql-connection-string>
SESSION_SECRET=<secure-random-string>
```

Optional (for Replit Auth):
```bash
REPL_ID=<replit-id>
ISSUER_URL=<oidc-issuer-url>
```

## Deployment Checklist

Before each deployment, verify:

- [ ] Build process tested and working
- [ ] GitHub Actions workflow configured
- [ ] Build artifacts generated successfully
- [ ] Environment variables configured on deployment target
- [ ] Database migrations applied (`npm run db:push`)
- [ ] Production domain configured
- [ ] SSL/TLS certificates configured
- [ ] Health check endpoint verified

## Replit Deployment

For Replit-based deployment:

1. The `.replit` file contains deployment configuration
2. Deployment target: `autoscale`
3. Deployment is managed through Replit's deployment interface

## Monitoring

After deployment, verify:

1. Application starts without errors
2. Database connection is successful
3. Static assets are served correctly
4. Authentication flow works
5. API endpoints respond correctly

## Rollback Procedure

If deployment fails:

1. Check GitHub Actions logs for build/deployment errors
2. Review application logs for runtime errors
3. Revert to previous working commit if necessary
4. Re-run deployment workflow

## Support

For deployment issues:
- Review GitHub Actions workflow logs
- Check application logs in production environment
- Verify environment variables are set correctly
- Ensure database is accessible
