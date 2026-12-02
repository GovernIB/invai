import { SoftDeleteStatus } from '@models/soft-delete-status.model';

export const SOFT_DELETE_STATUS_LABELS: Record<SoftDeleteStatus, string> = {
  [SoftDeleteStatus.ACTIVE]: $localize`Actiu`,
  [SoftDeleteStatus.INACTIVE]: $localize`Inactiu`,
};

export const SOFT_DELETE_STATUS_OPTIONS = [
  {
    label: SOFT_DELETE_STATUS_LABELS[SoftDeleteStatus.ACTIVE],
    value: SoftDeleteStatus.ACTIVE,
  },
  {
    label: SOFT_DELETE_STATUS_LABELS[SoftDeleteStatus.INACTIVE],
    value: SoftDeleteStatus.INACTIVE,
  },
];

export function softDeleteStatusLabel(deletedAt: string | null): string {
  return SOFT_DELETE_STATUS_LABELS[
    deletedAt ? SoftDeleteStatus.INACTIVE : SoftDeleteStatus.ACTIVE
  ];
}
