package es.caib.invai.back.service.model.admUnit;

/**
 * Field of a unit whose value a synchronization found different.
 *
 * @since 1.0.8
 */
public enum AdmUnitDiffField {

    /** Denomination of the unit. */
    NAME,

    /** Co-official denomination of the unit. */
    NAME_COOFFICIAL,

    /** Code of the superior unit: a change here is a move of the unit in the tree. */
    PARENT_CODE,

    /** Depth of the unit in the tree. */
    LEVEL,

    /** State code of the unit. */
    STATE,

    /** Version of the unit in DIR3CAIB. */
    VERSION
}
