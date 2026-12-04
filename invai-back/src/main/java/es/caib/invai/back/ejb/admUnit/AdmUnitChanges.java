package es.caib.invai.back.ejb.admUnit;

import es.caib.invai.back.service.model.admUnit.AdmUnit;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncDiff;

import java.util.List;

/**
 * What a synchronization has to do to leave the local copy of the units equal to DIR3CAIB, and the
 * differences to register for it.
 *
 * @param toInsert      the units that DIR3CAIB has and the local copy does not
 * @param toUpdate      the units that are in both with some field different, with the new values and the identifier of the local one
 * @param toDeleteCodes the codes of the units that the local copy has and DIR3CAIB no longer returns
 * @param diffs         one difference per unit added or removed and one per field modified, with no execution assigned yet
 * @since 1.0.8
 */
public record AdmUnitChanges(List<AdmUnit> toInsert, List<AdmUnit> toUpdate, List<String> toDeleteCodes, List<AdmUnitSyncDiff> diffs) {
}
