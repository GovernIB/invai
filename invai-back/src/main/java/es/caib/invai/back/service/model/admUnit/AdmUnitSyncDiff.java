package es.caib.invai.back.service.model.admUnit;

import lombok.Getter;
import lombok.Setter;

/**
 * Domain model of a difference found by a synchronization of the units with DIR3CAIB: a unit added,
 * a unit removed, or a field of a unit modified.
 *
 * @since 1.0.8
 */
@Getter
@Setter
public class AdmUnitSyncDiff {

    /** Unique identifier. */
    private Long id;

    /** Execution of the synchronization that found it. */
    private Long syncId;

    /** DIR3CAIB code of the unit. */
    private String unitCode;

    /** Name shown for the unit when the difference was found (its new one, or the last one if it was removed). */
    private String unitName;

    /** Kind of difference. */
    private AdmUnitDiffType type;

    /** Field that changed; only for {@link AdmUnitDiffType#MODIFIED}. */
    private AdmUnitDiffField field;

    /** Value of the field before the synchronization; only for {@link AdmUnitDiffType#MODIFIED}. */
    private String oldValue;

    /** Value of the field after the synchronization; only for {@link AdmUnitDiffType#MODIFIED}. */
    private String newValue;
}
