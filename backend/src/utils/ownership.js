import { AppError } from './AppError.js';

/**
 * Ensures a user-scoped query returned a record.
 * Returns 404 (not 403) so private resource existence is never disclosed to other users.
 */
export function assertOwnedResource(resource, resourceName = 'Resource') {
  if (!resource) {
    throw new AppError(404, 'NOT_FOUND', `${resourceName} not found.`);
  }
  return resource;
}

/**
 * Verifies that every requested ID was returned by a user-scoped query.
 */
export function assertAllOwnedIds(requestedIds, ownedRows, resourceName = 'Resource') {
  const uniqueRequested = new Set(requestedIds);
  if (ownedRows.length !== uniqueRequested.size) {
    throw new AppError(404, 'NOT_FOUND', `One or more ${resourceName.toLowerCase()}s were not found.`);
  }
  return ownedRows;
}
