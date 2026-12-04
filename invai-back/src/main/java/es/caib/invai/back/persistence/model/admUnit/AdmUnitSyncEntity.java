package es.caib.invai.back.persistence.model.admUnit;

import es.caib.invai.back.service.model.admUnit.AdmUnitSyncResult;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.SequenceGenerator;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

import java.io.Serial;
import java.io.Serializable;
import java.time.LocalDateTime;

/**
 * JPA entity mapping the executions of the synchronization of the units with DIR3CAIB, from the
 * {@code INV_ADM_UNIT_SYNC} table. It is the history of the synchronizations, so it is never
 * edited after it finishes nor deleted, and it has no audit columns of its own.
 *
 * @since 1.0.8
 */
@Entity
@Table(name = "INV_ADM_UNIT_SYNC")
@Getter
@Setter
public class AdmUnitSyncEntity implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    /** Primary key unique identifier. */
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "INV_ADM_UNIT_SYNC_SEQ")
    @SequenceGenerator(name = "INV_ADM_UNIT_SYNC_SEQ", sequenceName = "INV_ADM_UNIT_SYNC_SEQ", allocationSize = 1)
    @Column(name = "ID")
    private Long id;

    /** Who launched the synchronization. */
    @Enumerated(EnumType.STRING)
    @Column(name = "SYNC_TYPE", nullable = false, length = 10)
    private AdmUnitSyncType type;

    /** Moment the synchronization was launched. */
    @Column(name = "STARTED_AT", nullable = false)
    private LocalDateTime startedAt;

    /** Moment the synchronization finished, whether it went OK or KO; {@code null} while it is running. */
    @Column(name = "FINISHED_AT")
    private LocalDateTime finishedAt;

    /** State of the synchronization. */
    @Enumerated(EnumType.STRING)
    @Column(name = "RESULT", nullable = false, length = 10)
    private AdmUnitSyncResult result;

    /** Why the synchronization was KO; {@code null} when it was not. */
    @Column(name = "FAILURE_REASON", length = 4000)
    private String failureReason;

    /** Units added; {@code null} until the synchronization is OK. */
    @Column(name = "ADDED_COUNT")
    private Integer addedCount;

    /** Units with at least one field modified; {@code null} until the synchronization is OK. */
    @Column(name = "MODIFIED_COUNT")
    private Integer modifiedCount;

    /** Units removed; {@code null} until the synchronization is OK. */
    @Column(name = "REMOVED_COUNT")
    private Integer removedCount;

    /** User, or system process, that launched the synchronization. */
    @Column(name = "EXECUTED_BY", nullable = false, length = 64)
    private String executedBy;
}
