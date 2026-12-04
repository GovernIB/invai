import { TableLazyLoadEvent } from 'primeng/table';

import { ApplicationFilters, ApplicationPageParams } from '../applications.model';

/**
 * The request of a page of applications for the applied filters and the table's page and sort.
 * Shared by every list of applications that uses the application filters form.
 */
export function toApplicationPageParams(
  filters: ApplicationFilters,
  event: TableLazyLoadEvent | undefined,
  defaultPageSize: number,
): ApplicationPageParams {
  const first = event?.first ?? 0;
  const size = event?.rows ?? defaultPageSize;
  const sortFields = Array.isArray(event?.sortField)
    ? event.sortField
    : event?.sortField
      ? [event.sortField]
      : [];
  const sortDirection = event?.sortOrder === -1 ? 'desc' : event?.sortOrder === 1 ? 'asc' : null;
  const sort = sortDirection ? sortFields.map((field) => `${field},${sortDirection}`) : undefined;

  return {
    page: Math.floor(first / size),
    incomplete: filters.incomplete ? true : undefined,
    size,
    sort: sort?.length === 1 ? sort[0] : sort,
    prefix: filters.prefix || undefined,
    applicationName: filters.application || undefined,
    categoryId: filters.category ?? undefined,
    systemTypeId: filters.informationSystem ?? undefined,
    fieldId: filters.scope ?? undefined,
    admUnitCode: filters.administrativeUnit ?? undefined,
    statusId: filters.status ?? undefined,
    responsibleId: filters.responsible?.id,
    databaseId: filters.database ?? undefined,
    serverId: filters.server ?? undefined,
    environmentId: filters.environment ?? undefined,
  };
}
