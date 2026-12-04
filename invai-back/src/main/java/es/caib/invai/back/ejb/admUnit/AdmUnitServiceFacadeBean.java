package es.caib.invai.back.ejb.admUnit;

import es.caib.invai.back.exception.BusinessRuleException;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitDetailOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitTreeListOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitTreeOutputDTO;
import es.caib.invai.back.persistence.repository.admUnit.AdmUnitCriteria;
import es.caib.invai.back.persistence.repository.admUnit.AdmUnitRepository;
import es.caib.invai.back.service.facade.admUnit.AdmUnitService;
import es.caib.invai.back.service.mapper.admUnit.AdmUnitMapper;
import es.caib.invai.back.service.model.admUnit.AdmUnit;
import es.caib.invai.back.utils.Constants;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Facade service implementation for Administrative Units (AdmUnit): reads the local copy of the
 * DIR3CAIB tree, which the synchronization keeps in line with DIR3CAIB, and handles the hierarchical
 * browsing and the department (Conselleria) derivation. It never queries DIR3CAIB.
 *
 * @since 1.0.4
 */
@Service
@Slf4j
@Transactional
public class AdmUnitServiceFacadeBean implements AdmUnitService {

    /** State code of a valid unit in DIR3CAIB: the only children that the detail of a unit lists. */
    private static final String VALID_STATE = "V";

    /** Most levels the tree of DIR3CAIB is taken to have when walking up it; the real one has eight. */
    private static final int MAX_TREE_DEPTH = 20;

    /** Every unit, without paging, ordered by name: the order of the tree at every level. */
    private static final Pageable BY_NAME = Pageable.unpaged(Sort.by("name"));

    /** Persistence port of the local copy of the units. */
    @Autowired
    private AdmUnitRepository admUnitRepository;

    /** Mapper converting a unit into its outbound {@link AdmUnitOutputDTO}. */
    @Autowired
    private AdmUnitMapper admUnitMapper;

    /**
     * DIR3CAIB hierarchy level identifying a department (Conselleria, as opposed to a Direcció
     * General, Servei, or any deeper administrative unit level).
     */
    @Value("${es.caib.invai.dir3caib.department-hierarchy-level}")
    private int departmentHierarchyLevel;

    /**
     * Resolves a single administrative unit by its DIR3CAIB code.
     *
     * @param admUnitCode the DIR3CAIB code to resolve may be blank or {@code null}
     * @return the matching unit, or {@code null} if blank or no unit has that code
     */
    @Override
    @Transactional(readOnly = true)
    public AdmUnitOutputDTO resolveByCode(String admUnitCode) {
        if (StringUtils.isBlank(admUnitCode)) {
            return null;
        }
        AdmUnit admUnit = admUnitRepository.findByCode(admUnitCode);
        return Objects.isNull(admUnit) ? null : admUnitMapper.toResponse(admUnit);
    }

    /**
     * Bulk variant of {@link #resolveByCode}, resolving every code in a single query.
     *
     * @param admUnitCodes the DIR3CAIB codes to resolve; blank entries are ignored
     * @return the matching units keyed by code; a code with no match is simply absent from the result
     */
    @Override
    @Transactional(readOnly = true)
    public Map<String, AdmUnitOutputDTO> getAdmUnitsByCodes(Collection<String> admUnitCodes) {
        List<String> codes = admUnitCodes.stream().filter(StringUtils::isNotBlank).distinct().toList();
        if (codes.isEmpty()) {
            return Map.of();
        }
        return admUnitRepository.findByCodes(codes).stream()
                .map(admUnitMapper::toResponse)
                .collect(Collectors.toMap(AdmUnitOutputDTO::getCode, dto -> dto, (first, duplicate) -> first));
    }

    /**
     * Validates that {@code admUnitCode}, when provided, matches a unit at department (Conselleria)
     * level or below. No local record is created or referenced — the code is simply validated, the
     * caller stores it as given.
     *
     * @param admUnitCode the DIR3CAIB code to validate, may be blank or {@code null}
     * @throws BusinessRuleException if {@code admUnitCode} is non-blank and no unit has that code,
     * or the unit is above department level
     */
    @Override
    @Transactional(readOnly = true)
    public void validateAdmUnitCode(String admUnitCode) {
        if (StringUtils.isBlank(admUnitCode)) {
            return;
        }
        AdmUnit admUnit = admUnitRepository.findByCode(admUnitCode);
        if (Objects.isNull(admUnit)) {
            throw new BusinessRuleException(Constants.ERR_ADMUNIT_NOT_FOUND);
        }
        if (Objects.isNull(admUnit.getLevel()) || admUnit.getLevel() < departmentHierarchyLevel) {
            throw new BusinessRuleException(Constants.ERR_ADMUNIT_ABOVE_DEPARTMENT_LEVEL);
        }
    }

    /**
     * Resolves the DIR3CAIB codes of every unit whose name contains the given text (case-insensitive).
     *
     * @param name the text to search for may be blank or {@code null}
     * @return the matching codes, or an empty list if {@code name} is blank
     */
    @Override
    @Transactional(readOnly = true)
    public List<String> findCodesByNameContaining(String name) {
        if (StringUtils.isBlank(name)) {
            return List.of();
        }
        return admUnitRepository.findCodesByNameContaining(name);
    }

    /**
     * Lists a page of units. When the criteria carry no minimum level, only the units at department
     * (Conselleria) hierarchy level or below are listed; the units of every state are listed unless
     * the criteria carry a state; when the request carries no sort, the page is ordered by name.
     *
     * @param criteria the filters; each one that is {@code null} or blank does not filter
     * @param pageable pagination and sorting parameters
     * @return a page of every unit that meets the filters
     */
    @Override
    @Transactional(readOnly = true)
    public Page<AdmUnitOutputDTO> getAll(AdmUnitCriteria criteria, Pageable pageable) {
        AdmUnitCriteria effective = withDefaultMinLevel(criteria);
        Pageable sorted = pageable.isPaged() && pageable.getSort().isUnsorted()
                ? PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by("name"))
                : pageable;
        return admUnitRepository.findAll(effective, sorted).map(admUnitMapper::toResponse);
    }

    /**
     * Lists the tree of units: the units that meet the filters plus the ones above them (down to the
     * minimum level) are hung from their parents, and the ones with no parent in the tree are the top
     * units that it returns, each one with all the units below it. Every level is ordered by name. It
     * takes two queries, one for every unit from the minimum level and one for the ones that meet the
     * filters; with no filter other than the level it takes only the first.
     *
     * @param criteria the filters; each one that is {@code null} or blank does not filter
     * @return the top units, in order of name, with their descendants, inside an object
     */
    @Override
    @Transactional(readOnly = true)
    public AdmUnitTreeListOutputDTO getTree(AdmUnitCriteria criteria) {
        AdmUnitCriteria effective = withDefaultMinLevel(criteria);
        Map<String, AdmUnit> minLevelAdmUnitMap = admUnitRepository.findAll(new AdmUnitCriteria(null, null, null, effective.getMinLevel()), BY_NAME)
                .stream().collect(Collectors.toMap(AdmUnit::getCode, unit -> unit, (first, duplicate) -> first, LinkedHashMap::new));
        Set<String> admUnitCodesSet = StringUtils.isAllBlank(effective.getSearch(), effective.getState(), effective.getParentCode())
                ? minLevelAdmUnitMap.keySet()
                : codesOfMatchesAndAncestors(effective, minLevelAdmUnitMap);
        return new AdmUnitTreeListOutputDTO(buildRoots(minLevelAdmUnitMap, admUnitCodesSet));
    }

    /**
     * The codes of the units that meet the filters and of the ones above each of them, as far as the
     * given units go. The walk-up stops after as many steps as the tree can have levels, as a guard
     * against a loop in the data.
     */
    private Set<String> codesOfMatchesAndAncestors(AdmUnitCriteria criteria, Map<String, AdmUnit> minLevelAdmUnitMap) {
        Set<String> codes = new HashSet<>();
        for (AdmUnit match : admUnitRepository.findAll(criteria, BY_NAME)) {
            codes.add(match.getCode());
            String parentCode = match.getParentCode();
            for (int steps = 0; steps < MAX_TREE_DEPTH && minLevelAdmUnitMap.containsKey(parentCode); steps++) {
                codes.add(parentCode);
                parentCode = minLevelAdmUnitMap.get(parentCode).getParentCode();
            }
        }
        return codes;
    }

    /**
     * Hangs the units with the given codes from their parents and returns the ones that have no parent
     * among them, in the order of the given units. A unit that is its own parent is a top unit too.
     */
    private List<AdmUnitTreeOutputDTO> buildRoots(Map<String, AdmUnit> minLevelAdmUnitMap, Set<String> admUnitCodesSet) {
        Map<String, AdmUnitTreeOutputDTO> nodes = new LinkedHashMap<>();
        minLevelAdmUnitMap.values().stream().filter(unit -> admUnitCodesSet.contains(unit.getCode()))
                .forEach(unit -> nodes.put(unit.getCode(), admUnitMapper.toTree(unit)));
        List<AdmUnitTreeOutputDTO> roots = new ArrayList<>();
        for (AdmUnitTreeOutputDTO node : nodes.values()) {
            AdmUnitTreeOutputDTO parent = nodes.get(node.getParentCode());
            if (Objects.isNull(parent) || parent == node) {
                roots.add(node);
            } else {
                parent.getChildren().add(node);
            }
        }
        return roots;
    }

    /** The criteria to use: the given ones, or empty ones when there are none, with the department level as minimum level when it has none. */
    private AdmUnitCriteria withDefaultMinLevel(AdmUnitCriteria criteria) {
        AdmUnitCriteria effective = Objects.isNull(criteria) ? new AdmUnitCriteria() : criteria;
        if (Objects.isNull(effective.getMinLevel())) {
            effective.setMinLevel(departmentHierarchyLevel);
        }
        return effective;
    }

    /**
     * Gets the detail of a unit: its own data, the units above it in the tree and its direct children that are valid.
     *
     * @param code the DIR3CAIB code of the unit
     * @return the detail of the unit
     * @throws BusinessRuleException if no unit has that code
     */
    @Override
    @Transactional(readOnly = true)
    public AdmUnitDetailOutputDTO getByCode(String code) {
        AdmUnit admUnit = admUnitRepository.findByCode(code);
        if (Objects.isNull(admUnit)) {
            throw new BusinessRuleException(Constants.ERR_ADMUNIT_NOT_FOUND);
        }
        AdmUnitDetailOutputDTO detail = admUnitMapper.toDetail(admUnit);
        detail.setAncestors(ancestorsOf(admUnit).stream().map(admUnitMapper::toResponse).toList());
        detail.setChildren(admUnitRepository.findChildren(code).stream()
                .filter(child -> VALID_STATE.equals(child.getState()))
                .map(admUnitMapper::toResponse)
                .toList());
        return detail;
    }

    /**
     * The units above a unit, from the root of the tree down to its superior unit. The walk stops
     * when a superior unit is not in the tree (the root points to one that never is) or, as a guard
     * against a loop in the data, after as many steps as the tree can have levels.
     */
    private List<AdmUnit> ancestorsOf(AdmUnit admUnit) {
        LinkedList<AdmUnit> ancestors = new LinkedList<>();
        String parentCode = admUnit.getParentCode();
        while (StringUtils.isNotBlank(parentCode) && ancestors.size() < MAX_TREE_DEPTH) {
            AdmUnit parent = admUnitRepository.findByCode(parentCode);
            if (Objects.isNull(parent) || parent.getCode().equals(admUnit.getCode())) {
                break;
            }
            ancestors.addFirst(parent);
            parentCode = parent.getParentCode();
        }
        return ancestors;
    }

    @Override
    public int getDepartmentHierarchyLevel() {
        return departmentHierarchyLevel;
    }
}
