package es.caib.invai.back.persistence.repository.admUnit;

import es.caib.invai.back.persistence.model.admUnit.AdmUnitSyncEntity;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA repository of {@link AdmUnitSyncEntity}.
 *
 * @since 1.0.8
 */
@Repository
public interface AdmUnitSyncJPARepository extends JpaRepository<AdmUnitSyncEntity, Long> {

    /**
     * Finds the synchronization that was launched last.
     *
     * @return the synchronization, or empty if none has ever been launched
     */
    Optional<AdmUnitSyncEntity> findFirstByOrderByStartedAtDescIdDesc();

    /**
     * Finds the synchronizations in the given state that were launched before the given moment.
     *
     * @param result    the state
     * @param startedAt the moment before which they were launched
     * @return the synchronizations
     */
    List<AdmUnitSyncEntity> findByResultAndStartedAtBefore(AdmUnitSyncResult result, LocalDateTime startedAt);
}
