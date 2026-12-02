// =============================================================
// middleware/validate.js — check req.body with a zod schema
// -------------------------------------------------------------
// Usage: router.post('/login', validateBody(loginSchema), handler)
// If the body is wrong → 400 with a readable message.
// If it is OK → req.body is replaced with the clean, parsed data.
// =============================================================
export function formatZodError(error) {
  return error.issues.map((i) => `${i.path.join('.') || 'value'}: ${i.message}`).join('; ');
}

export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) return res.status(400).json({ error: formatZodError(result.error) });
    req.body = result.data;
    next();
  };
}
