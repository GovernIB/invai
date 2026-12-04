package es.caib.invai.back.persistence.repository.admUnit;

import es.caib.invai.back.persistence.model.admUnit.AdmUnitSyncEntity;
import es.caib.invai.back.service.mapper.admUnit.AdmUnitSyncMapper;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffType;
import es.caib.invai.back.service.model.admUnit.AdmUnitSync;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncDiff;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

/**
 * Infrastructure adapter that implements {@link AdmUnitSyncRepository} on top of
 * {@link AdmUnitSyncJPARepository} and {@link AdmUnitSyncDiffJPARepository}.
 *
 * @since 1.0.8
 */
@Repository
@Slf4j
public class AdmUnitSyncRepositoryAdapter implements AdmUnitSyncRepository {

    /** Spring Data JPA repository of the executions. */
    @Autowired
    private AdmUnitSyncJPARepository admUnitSyncJPARepository;

    /** Spring Data JPA repository of the differences. */
    @Autowired
    private AdmUnitSyncDiffJPARepository admUnitSyncDiffJPARepository;

    /** Mapper between the entities and the domain models of the executions and their differences. */
    @Autowired
    private AdmUnitSyncMapper admUnitSyncMapper;

    /**
     * Registers a new execution, writing it to the database at once.
     *
     * @param sync the execution
     * @return the execution with its generated identifier
     * @throws DataAccessException if the operation fails, for example because another execution is running
     */
    @Override
    public AdmUnitSync create(AdmUnitSync sync) {
        log.info("Repository: Registering a new synchronization of the administrative units");
        try {
            return admUnitSyncMapper.toModel(admUnitSyncJPARepository.saveAndFlush(admUnitSyncMapper.toEntity(sync)));
        } catch (DataAccessException e) {
            log.error("Repository error: Failure registering a synchronization of the administrative units", e);
            throw e;
        }
    }

    /**
     * Closes an execution: writes its end time, result, failure reason and counters.
     *
     * @param sync the execution, with its identifier
     * @return the execution as it was left
     * @throws DataAccessException if the operation fails
     */
    @Override
    public AdmUnitSync update(AdmUnitSync sync) {
        log.info("Repository: Closing the synchronization of the administrative units with ID: {}", sync.getId());
        try {
            AdmUnitSyncEntity entity = admUnitSyncJPARepository.findById(sync.getId()).orElseThrow();
            admUnitSyncMapper.updateEntity(sync, entity);
            return admUnitSyncMapper.toModel(admUnitSyncJPARepository.save(entity));
        } catch (DataAccessException e) {
            log.error("Repository error: Failure closing the synchronization of the administrative units with ID: {}", sync.getId(), e);
            throw e;
        }
    }

    /**
     * Finds an execution.
     *
     * @param id the identifier of the execution
     * @return the execution, or {@code null} if there is none
     * @throws DataAccessException if the query fails
     */
    @Override
    public AdmUnitSync findById(Long id) {
        log.debug("Repository: Fetching the synchronization of the administrative units with ID: {}", id);
        try {
            return admUnitSyncJPARepository.findById(id).map(admUnitSyncMapper::toModel).orElse(null);
        } catch (DataAccessException e) {
            log.error("Repository error: Failure fetching the synchronization of the administrative units with ID: {}", id, e);
            throw e;
        }
    }

    /**
     * Finds the execution that was launched last.
     *
     * @return the execution, or {@code null} if none has ever been launched
     * @throws DataAccessException if the query fails
     */
    @Override
    public AdmUnitSync findLast() {
        log.debug("Repository: Fetching the last synchronization of the administrative units");
        try {
            return admUnitSyncJPARepository.findFirstByOrderByStartedAtDescIdDesc().map(admUnitSyncMapper::toModel).orElse(null);
        } catch (DataAccessException e) {
            log.error("Repository error: Failure fetching the last synchronization of the administrative units", e);
            throw e;
        }
    }

    /**
     * Finds the executions that are still running although they were launched before the given moment.
     *
     * @param startedBefore the moment before which they were launched
     * @return the executions
     * @throws DataAccessException if the query fails
     */
    @Override
    public List<AdmUnitSync> findRunningStartedBefore(LocalDateTime startedBefore) {
        log.debug("Repository: Fetching the synchronizations of the administrative units still running since before: {}", startedBefore);
        try {
            return admUnitSyncJPARepository.findByResultAndStartedAtBefore(AdmUnitSyncResult.RUNNING, startedBefore).stream()
                    .map(admUnitSyncMapper::toModel).toList();
        } catch (DataAccessException e) {
            log.error("Repository error: Failure fetching the synchronizations of the administrative units still running", e);
            throw e;
        }
    }

    /**
     * Registers the differences that an execution found.
     *
     * @param diffs the differences, each with the identifier of its execution
     * @throws DataAccessException if the operation fails
     */
    @Override
    public void createDiffs(List<AdmUnitSyncDiff> diffs) {
        log.info("Repository: Registering {} differences of a synchronization of the administrative units", diffs.size());
        try {
            admUnitSyncDiffJPARepository.saveAll(diffs.stream().map(admUnitSyncMapper::toEntity).toList());
        } catch (DataAccessException e) {
            log.error("Repository error: Failure registering the differences of a synchronization of the administrative units", e);
            throw e;
        }
    }

    /**
     * Finds a page of the differences that an execution found.
     *
     * @param syncId   the execution
     * @param type     the kind of difference to return, or {@code null} for every kind
     * @param pageable page and sort requested
     * @return the page of differences
     * @throws DataAccessException if the query fails
     */
    @Override
    public Page<AdmUnitSyncDiff> findDiffs(Long syncId, AdmUnitDiffType type, Pageable pageable) {
        log.debug("Repository: Fetching a page of the differences of the synchronization with ID: {}", syncId);
        try {
            return (Objects.isNull(type)
                    ? admUnitSyncDiffJPARepository.findBySyncId(syncId, pageable)
                    : admUnitSyncDiffJPARepository.findBySyncIdAndType(syncId, type, pageable)).map(admUnitSyncMapper::toModel);
        } catch (DataAccessException e) {
            log.error("Repository error: Failure fetching the differences of the synchronization with ID: {}", syncId, e);
            throw e;
        }
    }
}
