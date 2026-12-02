package es.caib.invai.back.persistence.repository.admUnit;

import es.caib.invai.back.persistence.model.admUnit.AdmUnitEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA repository of {@link AdmUnitEntity}.
 *
 * @since 1.0.8
 */
@Repository
public interface AdmUnitJPARepository extends JpaRepository<AdmUnitEntity, Long>, JpaSpecificationExecutor<AdmUnitEntity> {

    /**
     * Finds the active unit with the given DIR3CAIB code.
     *
     * @param code the DIR3CAIB code
     * @return the unit, or empty if there is none
     */
    Optional<AdmUnitEntity> findByCodeAndDeletedAtIsNull(String code);

    /**
     * Finds the active units with any of the given DIR3CAIB codes.
     *
     * @param codes the DIR3CAIB codes
     * @return the units found; a code that matches no unit is simply not in the list
     */
    List<AdmUnitEntity> findByCodeInAndDeletedAtIsNull(Collection<String> codes);

    /**
     * Finds every active unit.
     *
     * @return the units
     */
    List<AdmUnitEntity> findByDeletedAtIsNull();

    /**
     * Finds the active units whose superior unit has the given code, ordered by name.
     *
     * @param parentCode the DIR3CAIB code of the superior unit
     * @return the direct children of the unit
     */
    List<AdmUnitEntity> findByParentCodeAndDeletedAtIsNullOrderByName(String parentCode);

    /**
     * Deletes the units with any of the given DIR3CAIB codes.
     *
     * @param codes the DIR3CAIB codes
     */
    void deleteByCodeIn(Collection<String> codes);
}
