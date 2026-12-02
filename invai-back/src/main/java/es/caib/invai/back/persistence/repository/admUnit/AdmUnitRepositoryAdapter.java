package es.caib.invai.back.persistence.repository.admUnit;

import es.caib.invai.back.persistence.model.admUnit.AdmUnitEntity;
import es.caib.invai.back.service.mapper.admUnit.AdmUnitMapper;
import es.caib.invai.back.service.model.admUnit.AdmUnit;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Infrastructure adapter that implements {@link AdmUnitRepository} on top of {@link AdmUnitJPARepository}.
 *
 * @since 1.0.8
 */
@Repository
@Slf4j
public class AdmUnitRepositoryAdapter implements AdmUnitRepository {

    /** Spring Data JPA repository of the units. */
    @Autowired
    private AdmUnitJPARepository admUnitJPARepository;

    /** Mapper between the units' entities and domain models. */
    @Autowired
    private AdmUnitMapper admUnitMapper;

    /**
     * Finds the unit with the given DIR3CAIB code.
     *
     * @param code the DIR3CAIB code
     * @return the unit, or {@code null} if there is none
     * @throws DataAccessException if the query fails
     */
    @Override
    public AdmUnit findByCode(String code) {
        log.debug("Repository: Fetching the administrative unit with code: {}", code);
        try {
            return admUnitJPARepository.findByCodeAndDeletedAtIsNull(code).map(admUnitMapper::toModel).orElse(null);
        } catch (DataAccessException e) {
            log.error("Repository error: Failure fetching the administrative unit with code: {}", code, e);
            throw e;
        }
    }

    /**
     * Finds the units with any of the given DIR3CAIB codes in a single query.
     *
     * @param codes the DIR3CAIB codes
     * @return the units found
     * @throws DataAccessException if the query fails
     */
    @Override
    public List<AdmUnit> findByCodes(Collection<String> codes) {
        log.debug("Repository: Fetching the administrative units of {} codes", codes.size());
        try {
            return admUnitJPARepository.findByCodeInAndDeletedAtIsNull(codes).stream().map(admUnitMapper::toModel).toList();
        } catch (DataAccessException e) {
            log.error("Repository error: Failure fetching the administrative units by code", e);
            throw e;
        }
    }

    /**
     * Finds the codes of the units whose shown name contains the text, ignoring case.
     *
     * @param text the text to look for, not blank
     * @return the codes of the units that match
     * @throws DataAccessException if the query fails
     */
    @Override
    public List<String> findCodesByNameContaining(String text) {
        log.debug("Repository: Fetching the codes of the administrative units whose name contains: {}", text);
        try {
            return admUnitJPARepository.findAll(AdmUnitSpecification.nameContaining(text)).stream().map(AdmUnitEntity::getCode).toList();
        } catch (DataAccessException e) {
            log.error("Repository error: Failure fetching the administrative unit codes by name", e);
            throw e;
        }
    }

    /**
     * Finds a page of the units that meet the filters.
     *
     * @param criteria the filters
     * @param pageable page and sort requested
     * @return the page of units
     * @throws DataAccessException if the query fails
     */
    @Override
    public Page<AdmUnit> findAll(AdmUnitCriteria criteria, Pageable pageable) {
        log.debug("Repository: Fetching a page of administrative units");
        try {
            return admUnitJPARepository.findAll(AdmUnitSpecification.filterByCriteria(criteria), pageable).map(admUnitMapper::toModel);
        } catch (DataAccessException e) {
            log.error("Repository error: Failure fetching a page of administrative units", e);
            throw e;
        }
    }

    /**
     * Finds every unit.
     *
     * @return the units
     * @throws DataAccessException if the query fails
     */
    @Override
    public List<AdmUnit> findAll() {
        log.debug("Repository: Fetching every administrative unit");
        try {
            return admUnitJPARepository.findByDeletedAtIsNull().stream().map(admUnitMapper::toModel).toList();
        } catch (DataAccessException e) {
            log.error("Repository error: Failure fetching every administrative unit", e);
            throw e;
        }
    }

    /**
     * Finds the units whose superior unit has the given code, ordered by name.
     *
     * @param parentCode the DIR3CAIB code of the superior unit
     * @return the direct children of the unit
     * @throws DataAccessException if the query fails
     */
    @Override
    public List<AdmUnit> findChildren(String parentCode) {
        log.debug("Repository: Fetching the children of the administrative unit with code: {}", parentCode);
        try {
            return admUnitJPARepository.findByParentCodeAndDeletedAtIsNullOrderByName(parentCode).stream().map(admUnitMapper::toModel).toList();
        } catch (DataAccessException e) {
            log.error("Repository error: Failure fetching the children of the administrative unit with code: {}", parentCode, e);
            throw e;
        }
    }

    /**
     * Adds units that the local copy did not have.
     *
     * @param admUnits the new units
     * @throws DataAccessException if the operation fails
     */
    @Override
    public void insertAll(Collection<AdmUnit> admUnits) {
        log.info("Repository: Inserting {} administrative units", admUnits.size());
        try {
            admUnitJPARepository.saveAll(admUnits.stream().map(admUnitMapper::toEntity).toList());
        } catch (DataAccessException e) {
            log.error("Repository error: Failure inserting administrative units", e);
            throw e;
        }
    }

    /**
     * Updates the fields of units that the local copy already had, found by their code.
     *
     * @param admUnits the units with their new values
     * @throws DataAccessException if the operation fails
     */
    @Override
    public void updateAll(Collection<AdmUnit> admUnits) {
        log.info("Repository: Updating {} administrative units", admUnits.size());
        try {
            Map<String, AdmUnitEntity> entitiesByCode = admUnitJPARepository
                    .findByCodeInAndDeletedAtIsNull(admUnits.stream().map(AdmUnit::getCode).toList()).stream()
                    .collect(Collectors.toMap(AdmUnitEntity::getCode, Function.identity()));
            admUnits.forEach(admUnit -> admUnitMapper.updateEntity(admUnit, entitiesByCode.get(admUnit.getCode())));
            admUnitJPARepository.saveAll(entitiesByCode.values());
        } catch (DataAccessException e) {
            log.error("Repository error: Failure updating administrative units", e);
            throw e;
        }
    }

    /**
     * Deletes the units with the given codes.
     *
     * @param codes the DIR3CAIB codes of the units to delete
     * @throws DataAccessException if the operation fails
     */
    @Override
    public void deleteByCodes(Collection<String> codes) {
        log.info("Repository: Deleting {} administrative units", codes.size());
        try {
            admUnitJPARepository.deleteByCodeIn(codes);
        } catch (DataAccessException e) {
            log.error("Repository error: Failure deleting administrative units", e);
            throw e;
        }
    }
}
