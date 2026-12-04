import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { OAuthService } from '@core/services/auth.service';
import { MAINTENANCES_ROUTES_LOC } from '@features/maintenances/maintenances.routes.i18n';

/**
 * The organizational units are for INV_SUPER only: their list, the synchronization and the detail of
 * a unit (the back-end secures the last two with @PreAuthorize(PRE_AUTH_SUPER) in AdmUnitController).
 * Anyone else goes to the maintenances, which open on the first tab they can use.
 */
export const administrativeUnitsGuard: CanActivateFn = () =>
  inject(OAuthService).permissions().superUser ||
  inject(Router).createUrlTree(['/', MAINTENANCES_ROUTES_LOC.BASE]);
