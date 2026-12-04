package es.caib.invai.back.ejb.admUnit;

import es.caib.invai.back.exception.BusinessRuleException;
import es.caib.invai.back.exception.UserSessionTokenException;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncDiffOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncOutputDTO;
import es.caib.invai.back.persistence.repository.admUnit.AdmUnitRepository;
import es.caib.invai.back.persistence.repository.admUnit.AdmUnitSyncRepository;
import es.caib.invai.back.rest.dir3.Dir3CaibClient;
import es.caib.invai.back.rest.dir3.UnidadRest;
import es.caib.invai.back.service.facade.admUnit.AdmUnitSyncService;
import es.caib.invai.back.service.mapper.admUnit.AdmUnitMapper;
import es.caib.invai.back.service.mapper.admUnit.AdmUnitSyncMapper;
import es.caib.invai.back.service.model.admUnit.AdmUnit;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffType;
import es.caib.invai.back.service.model.admUnit.AdmUnitSync;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncResult;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncType;
import es.caib.invai.back.utils.Constants;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

/**
 * Facade service implementation of the synchronization of the organizational (administrative)
 * units with DIR3CAIB.
 * <p>
 * It does not run inside one transaction, because the steps need different ones: the execution is
 * registered and committed first, so that its start time and the check that no other execution is
 * running stand whatever happens next; DIR3CAIB is read with no transaction open, so the database
 * is not held during a call to another system; the changes, the differences and the closing of the
 * execution as {@code OK} are written together, so a failure leaves the units as they were; and a
 * failure is registered in a transaction of its own, because the one of the changes has been
 * rolled back.
 * </p>
 *
 * @since 1.0.8
 */
@Service
@Slf4j
public class AdmUnitSyncServiceFacadeBean implements AdmUnitSyncService {

    /**
     * How long an execution can be running before it is taken as dead (the server stopped in the
     * middle of it). DIR3CAIB is called with timeouts of seconds, so this is far longer than any
     * execution lasts.
     */
    static final Duration STALE_AFTER = Duration.ofMinutes(10);

    /** Longest failure reason the table keeps. */
    private static final int FAILURE_REASON_MAX_LENGTH = 4000;

    /** Persistence port of the local copy of the units. */
    @Autowired
    private AdmUnitRepository admUnitRepository;

    /** Persistence port of the executions and their differences. */
    @Autowired
    private AdmUnitSyncRepository admUnitSyncRepository;

    /** Mapper between the units and the units as DIR3CAIB returns them. */
    @Autowired
    private AdmUnitMapper admUnitMapper;

    /** Mapper of the executions and their differences. */
    @Autowired
    private AdmUnitSyncMapper admUnitSyncMapper;

    /** Works out what to add, update and delete. */
    @Autowired
    private AdmUnitDiffCalculator admUnitDiffCalculator;

    /** Client used to fetch the organizational unit tree from the external DIR3CAIB directory. */
    @Autowired
    private Dir3CaibClient dir3CaibClient;

    /** Transaction manager the transactions of each step are opened with. */
    @Autowired
    private PlatformTransactionManager transactionManager;

    /** DIR3CAIB code of the root unit of the tree, used to read it and to check that it comes back. */
    @Value("${es.caib.invai.dir3caib.root-adm-unit-code}")
    private String rootAdmUnitCode;

    /**
     * Synchronizes the local copy of the units with DIR3CAIB.
     *
     * @param type       who launches it
     * @param executedBy the user, or system process, that launches it
     * @return the execution, closed as {@code OK}
     * @throws BusinessRuleException if another synchronization is running, DIR3CAIB can't be queried,
     * or the synchronization fails
     */
    @Override
    public AdmUnitSyncOutputDTO synchronize(AdmUnitSyncType type, String executedBy) {
        TransactionTemplate ownTransaction = new TransactionTemplate(transactionManager);
        ownTransaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);

        AdmUnitSync sync = start(ownTransaction, type, executedBy);
        try {
            List<UnidadRest> tree = fetchTree();
            AdmUnitSync finished = ownTransaction.execute(status -> applyAndClose(sync, tree));
            log.info("Facade: Synchronization {} of the administrative units finished OK", sync.getId());
            return admUnitSyncMapper.toResponse(finished);
        } catch (RuntimeException e) {
            log.error("Facade: Synchronization {} of the administrative units failed", sync.getId(), e);
            close(ownTransaction, sync, failureReason(e));
            throw e instanceof BusinessRuleException ? e : new BusinessRuleException(Constants.ERR_ADMUNIT_SYNC_FAILED);
        }
    }

    /**
     * Gets the synchronization that was launched last.
     *
     * @return the execution, or {@code null} if none has ever been launched
     */
    @Override
    public AdmUnitSyncOutputDTO getLast() {
        AdmUnitSync sync = admUnitSyncRepository.findLast();
        return Objects.isNull(sync) ? null : admUnitSyncMapper.toResponse(sync);
    }

    /**
     * Gets a page of the differences that a synchronization found.
     *
     * @param syncId   the execution
     * @param type     the kind of difference to return, or {@code null} for every kind
     * @param pageable pagination and sorting parameters
     * @return a page of differences
     * @throws BusinessRuleException if there is no execution with that identifier
     */
    @Override
    public Page<AdmUnitSyncDiffOutputDTO> getDifferences(Long syncId, AdmUnitDiffType type, Pageable pageable) {
        if (Objects.isNull(admUnitSyncRepository.findById(syncId))) {
            throw new BusinessRuleException(Constants.ERR_ADMUNIT_SYNC_NOT_FOUND);
        }
        Pageable sorted = pageable.isPaged() && pageable.getSort().isUnsorted()
                ? PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by("id"))
                : pageable;
        return admUnitSyncRepository.findDiffs(syncId, type, sorted).map(admUnitSyncMapper::toResponse);
    }

    /**
     * Registers the execution as running, with its start time, and commits it. First it closes as
     * {@code KO} the executions that have been running for too long, which are dead and would
     * otherwise stop this one from starting.
     */
    private AdmUnitSync start(TransactionTemplate ownTransaction, AdmUnitSyncType type, String executedBy) {
        try {
            return ownTransaction.execute(status -> {
                LocalDateTime now = LocalDateTime.now();
                admUnitSyncRepository.findRunningStartedBefore(now.minus(STALE_AFTER)).forEach(dead -> {
                    log.warn("Facade: Closing the synchronization {} of the administrative units, running since {}", dead.getId(), dead.getStartedAt());
                    dead.setFinishedAt(now);
                    dead.setResult(AdmUnitSyncResult.KO);
                    dead.setFailureReason("Interrupted: it did not finish (the server may have stopped while it was running)");
                    admUnitSyncRepository.update(dead);
                });
                AdmUnitSync sync = new AdmUnitSync();
                sync.setType(type);
                sync.setStartedAt(now);
                sync.setResult(AdmUnitSyncResult.RUNNING);
                sync.setExecutedBy(executedBy);
                return admUnitSyncRepository.create(sync);
            });
        } catch (DataIntegrityViolationException e) {
            log.warn("Facade: A synchronization of the administrative units was refused because another one is running");
            throw new BusinessRuleException(Constants.ERR_ADMUNIT_SYNC_IN_PROGRESS);
        }
    }

    /** Reads the tree from DIR3CAIB, and refuses one that is empty or does not have the root unit. */
    private List<UnidadRest> fetchTree() {
        List<UnidadRest> tree = dir3CaibClient.getTree(rootAdmUnitCode, true);
        if (tree.isEmpty()) {
            throw new IllegalStateException("DIR3CAIB returned no units");
        }
        if (tree.stream().noneMatch(unit -> rootAdmUnitCode.equals(unit.getCodigo()))) {
            throw new IllegalStateException("DIR3CAIB did not return the root unit " + rootAdmUnitCode);
        }
        return tree;
    }

    /** Applies the changes, registers the differences and closes the execution as {@code OK}, all in one transaction. */
    private AdmUnitSync applyAndClose(AdmUnitSync sync, List<UnidadRest> tree) {
        List<AdmUnit> fetched = tree.stream()
                .filter(unit -> StringUtils.isNotBlank(unit.getCodigo()))
                .map(admUnitMapper::toModelFromDir3)
                .toList();
        AdmUnitChanges changes = admUnitDiffCalculator.calculate(admUnitRepository.findAll(), fetched);

        admUnitRepository.insertAll(changes.toInsert());
        admUnitRepository.updateAll(changes.toUpdate());
        admUnitRepository.deleteByCodes(changes.toDeleteCodes());
        changes.diffs().forEach(diff -> diff.setSyncId(sync.getId()));
        admUnitSyncRepository.createDiffs(changes.diffs());

        sync.setAddedCount(changes.toInsert().size());
        sync.setModifiedCount(changes.toUpdate().size());
        sync.setRemovedCount(changes.toDeleteCodes().size());
        sync.setFinishedAt(LocalDateTime.now());
        sync.setResult(AdmUnitSyncResult.OK);
        return admUnitSyncRepository.update(sync);
    }

    /**
     * Closes the execution with its end time, in a transaction of its own. If even that fails, it is
     * only logged: the original failure is the one that matters to the caller, and the execution is
     * closed as dead by the next one.
     */
    private void close(TransactionTemplate ownTransaction, AdmUnitSync sync, String failureReason) {
        try {
            ownTransaction.executeWithoutResult(status -> {
                // the counters of a failed attempt are not registered: nothing was changed
                sync.setAddedCount(null);
                sync.setModifiedCount(null);
                sync.setRemovedCount(null);
                sync.setFinishedAt(LocalDateTime.now());
                sync.setResult(AdmUnitSyncResult.KO);
                sync.setFailureReason(failureReason);
                admUnitSyncRepository.update(sync);
            });
        } catch (RuntimeException e) {
            log.error("Facade: The synchronization {} of the administrative units could not be closed as {}", sync.getId(), AdmUnitSyncResult.KO, e);
        }
    }

    /** Why a synchronization failed, as it is registered: what was wrong, in a text that fits the column. */
    private static String failureReason(RuntimeException e) {
        String reason = e instanceof BusinessRuleException
                ? "DIR3CAIB could not be queried (" + e.getMessage() + ")"
                : e instanceof UserSessionTokenException
                ? "The token to call DIR3CAIB could not be obtained (" + e.getMessage() + ")"
                : e instanceof IllegalStateException
                ? e.getMessage()
                : "Applying the changes failed: " + e.getClass().getSimpleName() + (Objects.isNull(e.getMessage()) ? "" : ": " + e.getMessage());
        return StringUtils.abbreviate(reason, FAILURE_REASON_MAX_LENGTH);
    }
}
