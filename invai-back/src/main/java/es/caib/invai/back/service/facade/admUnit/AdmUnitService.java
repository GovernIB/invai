package es.caib.invai.back.service.facade.admUnit;

import es.caib.invai.back.exception.BusinessRuleException;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitDetailOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitTreeListOutputDTO;
import es.caib.invai.back.persistence.repository.admUnit.AdmUnitCriteria;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.Collection;
import java.util.List;
import java.util.Map;

/**
 * Service Facade boundary interface declaring the use cases of the organizational (administrative)
 * units ({@code AdmUnit}). The units are read from the local copy of the DIR3CAIB tree, which the
 * synchronization keeps in line with DIR3CAIB: no query goes to DIR3CAIB. Acts as the primary
 * application service boundary exposed to external API web controllers.
 *
 * @since 1.0.4
 */
public interface AdmUnitService {

    /**
     * Resolves a single administrative unit by its DIR3CAIB code. Use this for read paths that
     * enrich a response with an already-valid record (e.g., an {@code Application}'s admin unit);
     * for write-path validation, use {@link #validateAdmUnitCode} instead.
     *
     * @param admUnitCode the DIR3CAIB code to resolve, may be blank or {@code null}
     * @return the matching unit, or {@code null} if {@code admUnitCode} is blank or no unit has that code
     */
    AdmUnitOutputDTO resolveByCode(String admUnitCode);

    /**
     * Bulk variant of {@link #resolveByCode}: resolves every administrative unit matching any of
     * the given DIR3CAIB codes in a single query, instead of one query per code. Intended for read
     * paths enriching a paginated listing (e.g. {@code Application}'s {@code getAll}).
     *
     * @param admUnitCodes the DIR3CAIB codes to resolve; blank entries are ignored
     * @return the matching units keyed by code; a code with no match is simply absent from the result
     */
    Map<String, AdmUnitOutputDTO> getAdmUnitsByCodes(Collection<String> admUnitCodes);

    /**
     * Validates that {@code admUnitCode}, when provided, matches a unit at department (Conselleria)
     * level or below — a caller can link to a department itself, or to any of its descendants, but
     * never to a unit above department level (i.e., the DIR3CAIB root). Blank/{@code null} is
     * valid: the administrative unit is optional.
     *
     * @param admUnitCode the DIR3CAIB code to validate, may be blank or {@code null}
     * @throws BusinessRuleException if {@code admUnitCode} is non-blank and no unit has that code,
     * or the unit is above department level
     */
    void validateAdmUnitCode(String admUnitCode);

    /**
     * Resolves the DIR3CAIB codes of every administrative unit whose name contains the given text
     * (case-insensitive). Used to translate a free-text search term into a set of codes that can be
     * matched against the {@code admUnitCode} stored on an {@code Application}, since the names are
     * not stored with the applications.
     *
     * @param pattern the text to search for, may be blank or {@code null}
     * @return the matching codes, or an empty list if {@code pattern} is blank
     */
    List<String> findCodesByNameContaining(String pattern);

    /**
     * Lists a page of administrative units. Without a minimum level in the criteria it lists the
     * units valid for direct selection on an {@code Application} — every unit at department
     * (Conselleria) hierarchy level or below (property
     * {@code es.caib.invai.dir3caib.department-hierarchy-level}) — which backs the single
     * administrative-unit picker on the Application form. Without a state it lists the units in
     * every state (the local copy also keeps the extinct, annulled and transitory ones); a state
     * ({@code V}, {@code E}, {@code A} or {@code T}) lists only that one.
     * Without a sort it is ordered by name.
     *
     * @param criteria the filters: free text, state, superior unit and minimum level; each one that
     *                 is {@code null} or blank does not filter
     * @param pageable pagination threshold constraints and structural sorting rules
     * @return a page wrapper grouping every unit that meets the filters
     */
    Page<AdmUnitOutputDTO> getAll(AdmUnitCriteria criteria, Pageable pageable);

    /**
     * Lists the tree of administrative units: the top units (the ones with no superior unit in the
     * tree), each one carrying all the units below it, nested. The filters are the ones of
     * {@link #getAll}: a unit that meets them is listed together with the units above it (down to the
     * minimum level, which defaults to the department level), so that it always hangs from its
     * parents; the units below it are listed only if they meet the filters too. Every level is
     * ordered by name. It is not paged. The top units come inside an object, under {@code admUnit}.
     *
     * @param criteria the filters; each one that is {@code null} or blank does not filter
     * @return an object with the top units and their descendants
     */
    AdmUnitTreeListOutputDTO getTree(AdmUnitCriteria criteria);

    /**
     * Gets the detail of a unit: its own data, the units above it in the tree (from the root down to
     * its superior unit) and its valid direct children, ordered by name.
     *
     * @param code the DIR3CAIB code of the unit
     * @return the detail of the unit
     * @throws BusinessRuleException if no unit has that code
     */
    AdmUnitDetailOutputDTO getByCode(String code);

    /**
     * The configured DIR3CAIB hierarchy level identifying a department (Conselleria) — the
     * property {@code es.caib.invai.dir3caib.department-hierarchy-level}. Exposed so callers can
     * validate an administrative unit's position relative to department level (e.g. rejecting
     * anything above it) without duplicating that configuration.
     *
     * @return the department hierarchy level
     */
    int getDepartmentHierarchyLevel();
}
