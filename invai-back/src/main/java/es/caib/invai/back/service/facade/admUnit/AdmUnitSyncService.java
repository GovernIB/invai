package es.caib.invai.back.service.facade.admUnit;

import es.caib.invai.back.exception.BusinessRuleException;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncDiffOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncOutputDTO;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffType;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Service Facade boundary interface of the synchronization of the local copy of the organizational
 * (administrative) units with DIR3CAIB: it compares both, registers the differences and leaves the
 * local copy equal to DIR3CAIB.
 *
 * @since 1.0.8
 */
public interface AdmUnitSyncService {

    /**
     * Synchronizes the local copy of the units with DIR3CAIB. The execution is registered, with its
     * start time, as soon as it is launched, and closed with its end time and the result whether it
     * goes well or not. The tree is read from DIR3CAIB without any transaction open; if it can't be
     * read, comes back empty or does not have the root unit, or if the changes can't be applied, the
     * units are left as they were and the execution is closed as {@code KO} with the reason.
     *
     * @param type       who launches it
     * @param executedBy the user, or system process, that launches it
     * @return the execution, closed as {@code OK}, with how many units it added, modified and removed
     * @throws BusinessRuleException if another synchronization is running, DIR3CAIB can't be queried,
     * or the synchronization fails; the failed execution is registered as {@code KO}
     */
    AdmUnitSyncOutputDTO synchronize(AdmUnitSyncType type, String executedBy);

    /**
     * Gets the synchronization that was launched last, whatever its result.
     *
     * @return the execution, or {@code null} if none has ever been launched
     */
    AdmUnitSyncOutputDTO getLast();

    /**
     * Gets a page of the differences that a synchronization found. Without a sort, they are in the
     * order they were found.
     *
     * @param syncId   the execution
     * @param type     the kind of difference to return, or {@code null} for every kind
     * @param pageable pagination and sorting parameters
     * @return a page of differences
     * @throws BusinessRuleException if there is no execution with that identifier
     */
    Page<AdmUnitSyncDiffOutputDTO> getDifferences(Long syncId, AdmUnitDiffType type, Pageable pageable);
}
