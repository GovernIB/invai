package es.caib.invai.back.persistence.repository.admUnit;

import es.caib.invai.back.persistence.model.admUnit.AdmUnitSyncDiffEntity;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository of {@link AdmUnitSyncDiffEntity}.
 *
 * @since 1.0.8
 */
@Repository
public interface AdmUnitSyncDiffJPARepository extends JpaRepository<AdmUnitSyncDiffEntity, Long> {

    /**
     * Finds a page of the differences that a synchronization found.
     *
     * @param syncId   the synchronization
     * @param pageable page and sort requested
     * @return the page of differences
     */
    Page<AdmUnitSyncDiffEntity> findBySyncId(Long syncId, Pageable pageable);

    /**
     * Finds a page of the differences of one kind that a synchronization found.
     *
     * @param syncId   the synchronization
     * @param type     the kind of difference
     * @param pageable page and sort requested
     * @return the page of differences
     */
    Page<AdmUnitSyncDiffEntity> findBySyncIdAndType(Long syncId, AdmUnitDiffType type, Pageable pageable);
}
