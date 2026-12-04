package es.caib.invai.back.service.model.admUnit;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Domain model of an execution of the synchronization of the units with DIR3CAIB.
 *
 * @since 1.0.8
 */
@Getter
@Setter
public class AdmUnitSync {

    /** Unique identifier. */
    private Long id;

    /** Who launched it. */
    private AdmUnitSyncType type;

    /** Moment it was launched. */
    private LocalDateTime startedAt;

    /** Moment it finished, whether {@link AdmUnitSyncResult#OK} or {@link AdmUnitSyncResult#KO}; {@code null} while it is running. */
    private LocalDateTime finishedAt;

    /** State of the execution. */
    private AdmUnitSyncResult result;

    /** Why it was {@link AdmUnitSyncResult#KO}; {@code null} otherwise. */
    private String failureReason;

    /** Units added; {@code null} until it is {@link AdmUnitSyncResult#OK}. */
    private Integer addedCount;

    /** Units with at least one field modified; {@code null} until it is {@link AdmUnitSyncResult#OK}. */
    private Integer modifiedCount;

    /** Units removed; {@code null} until it is {@link AdmUnitSyncResult#OK}. */
    private Integer removedCount;

    /** User, or system process, that launched it. */
    private String executedBy;
}
