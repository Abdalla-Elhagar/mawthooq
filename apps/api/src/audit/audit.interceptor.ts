import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { isIP } from 'node:net';
import { tap } from 'rxjs';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';

const UUID = '([0-9a-fA-F-]{36})';
const RULES: Array<{ method: string; pattern: RegExp; entity: string; action: string }> = [
  { method: 'PATCH', pattern: new RegExp(`^/api/v1/admin/users/${UUID}/role/?$`), entity: 'user', action: 'role_change' },
  { method: 'PATCH', pattern: new RegExp(`^/api/v1/claims/${UUID}/?$`), entity: 'claim', action: 'decision' },
  { method: 'PATCH', pattern: new RegExp(`^/api/v1/submissions/${UUID}/?$`), entity: 'submission', action: 'decision' },
  { method: 'POST', pattern: new RegExp(`^/api/v1/inspections/${UUID}/decision/?$`), entity: 'inspection', action: 'decision' },
  { method: 'PATCH', pattern: new RegExp(`^/api/v1/verification/appeals/${UUID}/?$`), entity: 'appeal', action: 'decision' },
  { method: 'PATCH', pattern: new RegExp(`^/api/v1/moderation/reviews/${UUID}/?$`), entity: 'review', action: 'moderation' },
  { method: 'PATCH', pattern: new RegExp(`^/api/v1/moderation/reports/${UUID}/?$`), entity: 'report', action: 'moderation' },
  { method: 'PATCH', pattern: new RegExp(`^/api/v1/complaints/${UUID}/?$`), entity: 'complaint', action: 'update' },
  { method: 'PATCH', pattern: new RegExp(`^/api/v1/branches/requests/${UUID}/?$`), entity: 'branch_request', action: 'decision' },
  { method: 'PATCH', pattern: new RegExp(`^/api/v1/branches/${UUID}/?$`), entity: 'branch', action: 'update' },
  { method: 'PATCH', pattern: new RegExp(`^/api/v1/businesses/${UUID}/?$`), entity: 'business', action: 'update' },
];

/** يسجل العمليات الحساسة الناجحة في audit_logs (FR-042). فشل التسجيل يتكتب في الـ log ولا يفشل الطلب. */
@Injectable()
export class AuditInterceptor implements NestInterceptor {
  private readonly logger = new Logger(AuditInterceptor.name);

  constructor(private readonly prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler) {
    const req = context.switchToHttp().getRequest<{
      method: string;
      path: string;
      body: unknown;
      ip?: string;
      user?: AuthUser;
      headers: Record<string, string | undefined>;
    }>();
    const rule = RULES.find((r) => r.method === req.method && r.pattern.test(req.path));
    if (!rule) return next.handle();
    const entityId = rule.pattern.exec(req.path)![1];

    return next.handle().pipe(
      tap(() => {
        this.prisma.auditLog
          .create({
            data: {
              entityType: rule.entity,
              entityId,
              action: rule.action,
              change: (req.body ?? {}) as Prisma.InputJsonValue,
              actorId: req.user?.id,
              ip: req.ip && isIP(req.ip) ? req.ip : null,
              userAgent: req.headers['user-agent'],
            },
          })
          .catch((e: unknown) => this.logger.error(`audit log failed: ${String(e)}`));
      }),
    );
  }
}
