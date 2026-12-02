package es.caib.invai.back.persistence.repository.admUnit;

import es.caib.invai.back.service.model.admUnit.AdmUnitDiffType;
import es.caib.invai.back.service.model.admUnit.AdmUnitSync;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncDiff;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Outbound port of the persistence of the executions of the synchronization of the units, and of
 * the differences they found.
 *
 * @since 1.0.8
 */
public interface AdmUnitSyncRepository {

    /**
     * Registers a new execution, writing it to the database at once, so that a second execution
     * running at the same time is refused by the unique index of the running one.
     *
     * @param sync the execution
     * @return the execution with its generated identifier
     */
    AdmUnitSync create(AdmUnitSync sync);

    /**
     * Closes an execution: writes its end time, result, failure reason and counters.
     *
     * @param sync the execution, with its identifier
     * @return the execution as it was left
     */
    AdmUnitSync update(AdmUnitSync sync);

    /**
     * Finds an execution.
     *
     * @param id the identifier of the execution
     * @return the execution, or {@code null} if there is none
     */
    AdmUnitSync findById(Long id);

    /**
     * Finds the execution that was launched last.
     *
     * @return the execution, or {@code null} if none has ever been launched
     */
    AdmUnitSync findLast();

    /**
     * Finds the executions that are still running although they were launched before the given
     * moment, so they are not going to finish.
     *
     * @param startedBefore the moment before which they were launched
     * @return the executions
     */
    List<AdmUnitSync> findRunningStartedBefore(LocalDateTime startedBefore);

    /**
     * Registers the differences that an execution found.
     *
     * @param diffs the differences, each with the identifier of its execution
     */
    void createDiffs(List<AdmUnitSyncDiff> diffs);

    /**
     * Finds a page of the differences that an execution found.
     *
     * @param syncId   the execution
     * @param type     the kind of difference to return, or {@code null} for every kind
     * @param pageable page and sort requested
     * @return the page of differences
     */
    Page<AdmUnitSyncDiff> findDiffs(Long syncId, AdmUnitDiffType type, Pageable pageable);
}
