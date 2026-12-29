/** Who is doing the action, passed from controllers to services (used for audit logs). */
export const actorOf = (req) => ({ id: req.user?.id ?? null, permissions: req.user?.permissions ?? [], ip: req.ip });
