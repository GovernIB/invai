package es.caib.invai.back.service.model.admUnit;

/**
 * Kind of difference that a synchronization finds between the local copy of the units and DIR3CAIB.
 *
 * @since 1.0.8
 */
public enum AdmUnitDiffType {

    /** DIR3CAIB has a unit that the local copy did not. */
    ADDED,

    /** The local copy had a unit that DIR3CAIB no longer returns. */
    REMOVED,

    /** A unit is in both, with a different value in one of its fields (one difference per field). */
    MODIFIED
}
