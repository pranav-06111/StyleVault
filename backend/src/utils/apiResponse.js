/**
 * Sends a standardized success JSON response matching API_SPECIFICATION.md.
 */
export function sendSuccess(res, statusCode, data, meta = undefined) {
  const payload = {
    success: true,
    data,
  };

  if (meta !== undefined) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
}
