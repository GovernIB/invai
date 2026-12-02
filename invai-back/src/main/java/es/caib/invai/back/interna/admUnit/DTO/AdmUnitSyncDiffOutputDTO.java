package es.caib.invai.back.interna.admUnit.DTO;

import es.caib.invai.back.service.model.admUnit.AdmUnitDiffField;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffType;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Data Transfer Object of a difference that a synchronization found between the local copy of the
 * units and DIR3CAIB: a unit added, a unit removed, or a field of a unit modified.
 *
 * @since 1.0.8
 */
@Getter
@Setter
@NoArgsConstructor
public class AdmUnitSyncDiffOutputDTO {

    /** DIR3CAIB code of the unit. */
    private String unitCode;

    /** Name shown for the unit when the difference was found (its new one, or the last one if it was removed). */
    private String unitName;

    /** {@code ADDED}, {@code REMOVED} or {@code MODIFIED}. */
    private AdmUnitDiffType type;

    /** Field that changed; only when the type is {@code MODIFIED}. */
    private AdmUnitDiffField field;

    /** Value of the field before the synchronization; only when the type is {@code MODIFIED}. */
    private String oldValue;

    /** Value of the field after the synchronization; only when the type is {@code MODIFIED}. */
    private String newValue;
}
