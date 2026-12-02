package es.caib.invai.back.interna.admUnit.DTO;

import es.caib.invai.back.service.model.admUnit.AdmUnitSyncResult;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncType;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * Data Transfer Object of an execution of the synchronization of the units with DIR3CAIB.
 *
 * @since 1.0.8
 */
@Getter
@Setter
@NoArgsConstructor
public class AdmUnitSyncOutputDTO {

    /** Unique identifier of the execution. */
    private Long id;

    /** Who launched it: a user ({@code MANUAL}) or the scheduler ({@code AUTOMATED}). */
    private AdmUnitSyncType type;

    /** Moment it was launched. */
    private LocalDateTime startedAt;

    /** Moment it finished, whether it went OK or KO; {@code null} while it is running. */
    private LocalDateTime finishedAt;

    /** {@code RUNNING}, {@code OK} or {@code KO}. A {@code KO} leaves the units as they were. */
    private AdmUnitSyncResult result;

    /** Why it was {@code KO}; {@code null} otherwise. */
    private String failureReason;

    /** Units added; {@code null} until it is {@code OK}. */
    private Integer addedCount;

    /** Units with at least one field modified; {@code null} until it is {@code OK}. */
    private Integer modifiedCount;

    /** Units removed; {@code null} until it is {@code OK}. */
    private Integer removedCount;

    /** User, or system process, that launched it. */
    private String executedBy;
}
