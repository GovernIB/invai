package es.caib.invai.back.persistence.repository.admUnit;

import es.caib.invai.back.service.model.admUnit.AdmUnit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Collection;
import java.util.List;

/**
 * Outbound port of the persistence of the local copy of the organizational (administrative) units.
 *
 * @since 1.0.8
 */
public interface AdmUnitRepository {

    /**
     * Finds the unit with the given DIR3CAIB code.
     *
     * @param code the DIR3CAIB code
     * @return the unit, or {@code null} if there is none
     */
    AdmUnit findByCode(String code);

    /**
     * Finds the units with any of the given DIR3CAIB codes in a single query.
     *
     * @param codes the DIR3CAIB codes
     * @return the units found; a code that matches no unit is simply not in the list
     */
    List<AdmUnit> findByCodes(Collection<String> codes);

    /**
     * Finds the codes of the units whose shown name contains the text, ignoring case.
     *
     * @param text the text to look for, not blank
     * @return the codes of the units that match
     */
    List<String> findCodesByNameContaining(String text);

    /**
     * Finds a page of the units that meet the filters.
     *
     * @param criteria the filters
     * @param pageable page and sort requested
     * @return the page of units
     */
    Page<AdmUnit> findAll(AdmUnitCriteria criteria, Pageable pageable);

    /**
     * Finds every unit.
     *
     * @return the units
     */
    List<AdmUnit> findAll();

    /**
     * Finds the units whose superior unit has the given code, ordered by name.
     *
     * @param parentCode the DIR3CAIB code of the superior unit
     * @return the direct children of the unit
     */
    List<AdmUnit> findChildren(String parentCode);

    /**
     * Adds units that the local copy did not have.
     *
     * @param admUnits the new units
     */
    void insertAll(Collection<AdmUnit> admUnits);

    /**
     * Updates the fields of units that the local copy already had, found by their code.
     *
     * @param admUnits the units with their new values
     */
    void updateAll(Collection<AdmUnit> admUnits);

    /**
     * Deletes the units with the given codes.
     *
     * @param codes the DIR3CAIB codes of the units to delete
     */
    void deleteByCodes(Collection<String> codes);
}
