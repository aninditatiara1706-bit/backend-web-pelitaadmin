import { Request } from 'express';

type AuditResult = 'success' | 'failure';
type AuditEntity = { type: string; id?: string };

export function logAudit(
  req: Request,
  action: string,
  result: AuditResult = 'success',
  entity?: AuditEntity,
) {
  const entry = {
    event: 'audit.activity',
    action,
    result,
    actorId: req.user?.id,
    actorRole: req.user?.role,
    ...(entity ? { entityType: entity.type, entityId: entity.id } : {}),
  };

  if (result === 'failure') {
    req.log.warn(entry, 'Audit activity');
    return;
  }
  req.log.info(entry, 'Audit activity');
}
