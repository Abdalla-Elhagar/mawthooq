# MAWTHOOQ — Production Checklist

## Pre-Deployment Checklist

### Infrastructure
- [ ] PostgreSQL database running and accessible
- [ ] Redis configured (if required for caching/queues)
- [ ] Media storage (MinIO for dev, Cloudinary/S3 for prod) configured
- [ ] Domain name configured with SSL certificate
- [ ] HTTPS enabled and verified
- [ ] DNS records point to correct deployment environment

### Application Configuration
- [ ] All environment variables set (no placeholder values)
- [ ] JWT secrets are 32+ characters and rotated quarterly
- `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` are different values
- `DATABASE_URL` points to correct production database
- `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_APP_URL` set for production
- Media storage credentials (Cloudinary/S3) configured and tested

### Authentication & Security
- [ ] JWT access token expiry: 15 minutes
- [ ] JWT refresh token expiry: 30 days
- [ ] Refresh token rotation on use implemented
- [ ] Refresh token hash stored in database (never plain text)
- [ ] Session revocation on logout works
- [ ] CORS configured for production domain only
- [ ] CSRF protection configured (if using cookie-based auth)
- [ ] No secrets exposed in client-side code
- [ ] Rate limiting enabled and configured
- [ ] Audit logging enabled for authentication events

### Database
- [ ] Database migrations tested on staging environment
- [ ] Latest migration applied successfully
- [ ] Database backup procedure tested (restore from backup)
- [ ] Backup schedule configured (daily/weekly)
- [ ] Database user has appropriate permissions (no superuser in prod)
- [] Connection pool configured and tested

### Media Uploads
- [ ] Presigned URL generation works
- [ ] File upload to storage (MinIO/Cloudinary/S3) tested
- [ ] Image validation (type, size, dimensions) working
- [ ] Virus scan integration (if applicable)
- [ ] Public URL generation working
- [ ] Old/expired media cleanup procedure

### Testing
- [ ] All unit tests passing (minimum 80% business logic coverage)
- [ ] All integration tests passing
- [ ] API contract validated against OpenAPI spec
- [ ] End-to-end tests passing (Playwright/Maestro)
- [ ] Security scanning completed (npm audit, dependency check)
- [ ] No critical or high severity vulnerabilities

### Monitoring & Observability
- [ ] Health checks passing (`GET /health`)
- [ ] Structured logging configured
- [ ] Error monitoring (Sentry, Datadog, or similar) configured
- [ ] Log aggregation set up
- [ ] Alerts configured for critical errors
- [ ] Performance metrics visible (response times, error rates)

### Documentation
- [ ] `docs/DEPLOYMENT.md` updated and verified
- [ ] `docs/LOCAL_DEVELOPMENT.md` updated and verified
- [ ] `docs/ENVIRONMENT_VARIABLES.md` updated and verified
- [ ] `docs/DATABASE_OPERATIONS.md` created and verified
- [ ] `docs/BACKUP_AND_RECOVERY.md` created and verified
- [ ] `docs/CI_CD.md` created and verified
- [ ] `docs/PRODUCTION_CHECKLIST.md` created and verified
- [ ] `docs/MOBILE_RELEASE.md` created (if applicable)
- [ ] All documentation matches actual implementation
- [ ] Onboarding documentation for new developers

### Team & Process
- [ ] All team members have reviewed the production checklist
- [ ] Deployment rollback procedure documented and understood
- [ ] On-call rotation established (if applicable)
- [ ] Incident response plan documented
- [ ] Stakeholder communication plan in place

---

## Post-Deployment Checklist (First 24 Hours)

### Immediate Verification
- [ ] API health endpoint returning `{"status":"ok"}`
- [ ] Database connection stable
- [ ] Media upload workflow working (test with actual file)
- [ ] Authentication flows working (register, login, refresh, logout)
- [ ] CORS headers correct for production domain
- [ ] No 500 errors on main user flows

### Monitoring Verification
- [ ] Logs visible in monitoring system
- [ ] Error rates at baseline (near 0%)
- [ ] Response times within acceptable limits
- [ ] No memory leaks detected
- [ ] Database connection pool not exhausted

### Security Verification
- [ ] No new vulnerabilities introduced (npm audit clean)
- [ ] No secrets accidentally committed
- [ ] CORS only allowing expected domains
- [ ] No sensitive data in logs
- [ ] Rate limiting active and not blocking legitimate traffic

### Stakeholder Communication
- [ ] Team notified of deployment
- [ ] Status update sent to product owner
- [ ] Support team informed of new deployment
- [ ] Rollback procedure communicated

---

## Rollback Checklist (If Needed)

### Immediate Rollback (Within 1 Hour)
- [ ] Identify last known-good deployment version
- [ ] Redeploy previous version
- [ ] Restore database from latest backup if data loss suspected
- [ ] Verify all services healthy
- [ ] Notify stakeholders of rollback
- [ ] Document root cause and timeline

### Scheduled Rollback (Within 24 Hours)
- [ ] Analyze failure metrics and root cause
- [ ] Apply fix to code
- [ ] Test fix in staging environment
- [ ] Deploy fixed version
- [ ] Monitor for 24 hours minimum
- [ ] Document lessons learned

### Long-Term Improvement
- [ ] Update CI/CD checks to prevent recurrence
- [ ] Improve testing coverage for affected areas
- [ ] Update documentation with lessons learned
- [ ] Schedule post-mortem meeting
- [ ] Revise production checklist if needed

---
*Document version: 1.0 — Last updated: 2026-12-12*
*Matches the actual implementation in this repository.*