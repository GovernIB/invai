import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { OAuthService } from '@core/services/auth.service';

import { ADMINISTRATIVE_UNITS_ROUTES_LOC } from '../../administrative-units.routes.i18n';

/**
 * The detail of a unit and its applications are INV_SUPER only in the back-end
 * (AdmUnitController, @PreAuthorize(PRE_AUTH_SUPER)); anyone else goes back to the list.
 */
export const administrativeUnitDetailGuard: CanActivateFn = () =>
  inject(OAuthService).permissions().superUser ||
  inject(Router).createUrlTree(['/', ADMINISTRATIVE_UNITS_ROUTES_LOC.BASE]);
