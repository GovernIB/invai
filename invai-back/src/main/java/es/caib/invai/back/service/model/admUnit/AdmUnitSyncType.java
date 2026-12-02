package es.caib.invai.back.service.model.admUnit;

/**
 * Who launched a synchronization of the organizational (administrative) units with DIR3CAIB.
 *
 * @since 1.0.8
 */
public enum AdmUnitSyncType {

    /** Launched by a user, from the synchronization screen. */
    MANUAL,

    /** Launched by the scheduler. */
    AUTOMATED
}
