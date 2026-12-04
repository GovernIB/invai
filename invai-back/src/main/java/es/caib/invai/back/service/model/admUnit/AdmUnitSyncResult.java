package es.caib.invai.back.service.model.admUnit;

/**
 * State of a synchronization of the organizational (administrative) units with DIR3CAIB.
 *
 * @since 1.0.8
 */
public enum AdmUnitSyncResult {

    /** Launched and not finished yet. At most one synchronization is in this state. */
    RUNNING,

    /** Finished: the local copy of the units now matches DIR3CAIB. */
    OK,

    /** Finished without changing the local copy of the units; the reason is registered. */
    KO
}
