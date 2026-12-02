package es.caib.invai.back.ejb.admUnit;

import es.caib.invai.back.exception.BusinessRuleException;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitDetailOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitStateOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitTreeOutputDTO;
import es.caib.invai.back.persistence.repository.admUnit.AdmUnitCriteria;
import es.caib.invai.back.persistence.repository.admUnit.AdmUnitRepository;
import es.caib.invai.back.service.mapper.admUnit.AdmUnitMapper;
import es.caib.invai.back.service.model.admUnit.AdmUnit;
import es.caib.invai.back.utils.Constants;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link AdmUnitServiceFacadeBean}, exercising every branch of its business rules
 * with the {@link AdmUnitRepository} collaborator fully mocked. The units are read from the local
 * copy of the DIR3CAIB tree: the facade never queries DIR3CAIB.
 */
@ExtendWith(MockitoExtension.class)
class AdmUnitServiceFacadeBeanTest {

    @Mock
    private AdmUnitRepository admUnitRepository;

    @Mock
    private AdmUnitMapper admUnitMapper;

    @InjectMocks
    private AdmUnitServiceFacadeBean admUnitServiceFacadeBean;

    /**
     * {@code @Value}-injected fields are only resolved inside a Spring context, which these plain
     * Mockito unit tests don't start — so the department level is set explicitly here, mirroring what
     * {@code es.caib.invai.dir3caib.department-hierarchy-level} resolves to in production.
     * {@link #admUnitMapper} is stubbed once here to replicate its real, pure mapping logic.
     */
    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(admUnitServiceFacadeBean, "departmentHierarchyLevel", 2);
        lenient().when(admUnitMapper.toResponse(any(AdmUnit.class))).thenAnswer(invocation -> {
            AdmUnit source = invocation.getArgument(0);
            AdmUnitOutputDTO dto = new AdmUnitOutputDTO();
            dto.setCode(source.getCode());
            dto.setName(Objects.nonNull(source.getNameCooficial()) ? source.getNameCooficial() : source.getName());
            dto.setParentCode(source.getParentCode());
            dto.setLevel(source.getLevel());
            dto.setState(new AdmUnitStateOutputDTO(source.getState(), source.getState()));
            dto.setVersion(source.getVersion());
            return dto;
        });
        lenient().when(admUnitMapper.toTree(any(AdmUnit.class))).thenAnswer(invocation -> {
            AdmUnit source = invocation.getArgument(0);
            AdmUnitTreeOutputDTO dto = new AdmUnitTreeOutputDTO();
            dto.setCode(source.getCode());
            dto.setName(Objects.nonNull(source.getNameCooficial()) ? source.getNameCooficial() : source.getName());
            dto.setParentCode(source.getParentCode());
            dto.setLevel(source.getLevel());
            dto.setState(new AdmUnitStateOutputDTO(source.getState(), source.getState()));
            dto.setVersion(source.getVersion());
            return dto;
        });
        lenient().when(admUnitMapper.toDetail(any(AdmUnit.class))).thenAnswer(invocation -> {
            AdmUnit source = invocation.getArgument(0);
            AdmUnitDetailOutputDTO dto = new AdmUnitDetailOutputDTO();
            dto.setCode(source.getCode());
            dto.setName(Objects.nonNull(source.getNameCooficial()) ? source.getNameCooficial() : source.getName());
            dto.setParentCode(source.getParentCode());
            dto.setLevel(source.getLevel());
            dto.setState(new AdmUnitStateOutputDTO(source.getState(), source.getState()));
            dto.setVersion(source.getVersion());
            return dto;
        });
    }

    private static AdmUnit admUnit(String code, String name, String nameCooficial, String parentCode, Integer level) {
        AdmUnit admUnit = new AdmUnit();
        admUnit.setCode(code);
        admUnit.setName(name);
        admUnit.setNameCooficial(nameCooficial);
        admUnit.setParentCode(parentCode);
        admUnit.setLevel(level);
        admUnit.setState("V");
        admUnit.setVersion(1);
        return admUnit;
    }

    @Test
    void resolveByCode_found_returnsMatchingUnit() {
        when(admUnitRepository.findByCode("DGSAN")).thenReturn(admUnit("DGSAN", "Direccion General de Salud", "Direccio General de Salut", "A04003003", 3));

        AdmUnitOutputDTO result = admUnitServiceFacadeBean.resolveByCode("DGSAN");

        assertNotNull(result);
        assertEquals("DGSAN", result.getCode());
        assertEquals("Direccio General de Salut", result.getName());
        assertEquals("V", result.getState().getCode());
        assertEquals(1, result.getVersion());
    }

    @Test
    void resolveByCode_withoutCooficialName_showsTheDenomination() {
        when(admUnitRepository.findByCode("DGSAN")).thenReturn(admUnit("DGSAN", "Direccion General de Salud", null, "A04003003", 3));

        assertEquals("Direccion General de Salud", admUnitServiceFacadeBean.resolveByCode("DGSAN").getName());
    }

    @Test
    void resolveByCode_notFound_returnsNull() {
        when(admUnitRepository.findByCode("UNKNOWN")).thenReturn(null);

        assertNull(admUnitServiceFacadeBean.resolveByCode("UNKNOWN"));
    }

    @Test
    void resolveByCode_blankCode_returnsNullWithoutQueryingTheRepository() {
        assertNull(admUnitServiceFacadeBean.resolveByCode(null));
        assertNull(admUnitServiceFacadeBean.resolveByCode(""));
        assertNull(admUnitServiceFacadeBean.resolveByCode("  "));
        verify(admUnitRepository, never()).findByCode(any());
    }

    @Test
    void validateAdmUnitCode_departmentLevelOrBelow_doesNotThrow() {
        when(admUnitRepository.findByCode("DGSAN")).thenReturn(admUnit("DGSAN", "Direccion General de Salud", null, "A04003003", 3));
        when(admUnitRepository.findByCode("CONS")).thenReturn(admUnit("CONS", "Consejeria", null, "A04003003", 2));

        assertDoesNotThrow(() -> admUnitServiceFacadeBean.validateAdmUnitCode("DGSAN"));
        assertDoesNotThrow(() -> admUnitServiceFacadeBean.validateAdmUnitCode("CONS"));
    }

    @Test
    void validateAdmUnitCode_blankCode_doesNotThrowWithoutQueryingTheRepository() {
        assertDoesNotThrow(() -> admUnitServiceFacadeBean.validateAdmUnitCode(null));
        assertDoesNotThrow(() -> admUnitServiceFacadeBean.validateAdmUnitCode(""));
        assertDoesNotThrow(() -> admUnitServiceFacadeBean.validateAdmUnitCode("   "));
        verify(admUnitRepository, never()).findByCode(any());
    }

    @Test
    void validateAdmUnitCode_notFound_throwsBusinessRuleException() {
        when(admUnitRepository.findByCode("UNKNOWN")).thenReturn(null);

        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> admUnitServiceFacadeBean.validateAdmUnitCode("UNKNOWN"));
        assertEquals(Constants.ERR_ADMUNIT_NOT_FOUND, ex.getMessage());
    }

    @Test
    void validateAdmUnitCode_aboveDepartmentLevel_throwsBusinessRuleException() {
        when(admUnitRepository.findByCode("A04003003")).thenReturn(admUnit("A04003003", "Gobierno", "Govern", "A99999999", 1));

        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> admUnitServiceFacadeBean.validateAdmUnitCode("A04003003"));
        assertEquals(Constants.ERR_ADMUNIT_ABOVE_DEPARTMENT_LEVEL, ex.getMessage());
    }

    @Test
    void validateAdmUnitCode_unitWithoutLevel_throwsBusinessRuleException() {
        when(admUnitRepository.findByCode("NOLEVEL")).thenReturn(admUnit("NOLEVEL", "Sin nivel", null, null, null));

        BusinessRuleException ex = assertThrows(BusinessRuleException.class,
                () -> admUnitServiceFacadeBean.validateAdmUnitCode("NOLEVEL"));
        assertEquals(Constants.ERR_ADMUNIT_ABOVE_DEPARTMENT_LEVEL, ex.getMessage());
    }

    @Test
    void getAdmUnitsByCodes_mixOfFoundAndUnknownCodes_returnsOnlyMatchesInASingleQuery() {
        when(admUnitRepository.findByCodes(anyCollection())).thenReturn(List.of(
                admUnit("DGSAN", "Direccion General de Salud", null, "A04003003", 3)));

        Map<String, AdmUnitOutputDTO> result = admUnitServiceFacadeBean.getAdmUnitsByCodes(List.of("DGSAN", "UNKNOWN"));

        assertEquals(1, result.size());
        assertEquals("Direccion General de Salud", result.get("DGSAN").getName());
        verify(admUnitRepository).findByCodes(List.of("DGSAN", "UNKNOWN"));
    }

    @Test
    void getAdmUnitsByCodes_blankAndDuplicatedEntries_areIgnoredBeforeQuerying() {
        when(admUnitRepository.findByCodes(anyCollection())).thenReturn(List.of());

        admUnitServiceFacadeBean.getAdmUnitsByCodes(Arrays.asList("DGSAN", "", null, "  ", "DGSAN"));

        verify(admUnitRepository).findByCodes(List.of("DGSAN"));
    }

    @Test
    void getAdmUnitsByCodes_onlyBlankEntries_returnsEmptyMapWithoutQueryingTheRepository() {
        assertTrue(admUnitServiceFacadeBean.getAdmUnitsByCodes(Arrays.asList(null, "", " ")).isEmpty());
        assertTrue(admUnitServiceFacadeBean.getAdmUnitsByCodes(List.of()).isEmpty());
        verify(admUnitRepository, never()).findByCodes(anyCollection());
    }

    @Test
    void findCodesByNameContaining_delegatesToTheRepository() {
        when(admUnitRepository.findCodesByNameContaining("salud")).thenReturn(List.of("DGSAN", "CONS"));

        assertEquals(List.of("DGSAN", "CONS"), admUnitServiceFacadeBean.findCodesByNameContaining("salud"));
    }

    @Test
    void findCodesByNameContaining_blankPattern_returnsEmptyListWithoutQueryingTheRepository() {
        assertTrue(admUnitServiceFacadeBean.findCodesByNameContaining(null).isEmpty());
        assertTrue(admUnitServiceFacadeBean.findCodesByNameContaining("").isEmpty());
        assertTrue(admUnitServiceFacadeBean.findCodesByNameContaining("   ").isEmpty());
        verify(admUnitRepository, never()).findCodesByNameContaining(anyString());
    }

    @Test
    void getAll_withoutMinLevel_listsFromTheDepartmentLevel() {
        when(admUnitRepository.findAll(any(AdmUnitCriteria.class), any(Pageable.class))).thenReturn(new PageImpl<>(List.of(
                admUnit("CONS", "Consejeria", "Conselleria", "A04003003", 2))));
        AdmUnitCriteria criteria = new AdmUnitCriteria();
        criteria.setSearch("cons");

        Page<AdmUnitOutputDTO> result = admUnitServiceFacadeBean.getAll(criteria, PageRequest.of(0, 20));

        assertEquals(1, result.getTotalElements());
        assertEquals("Conselleria", result.getContent().get(0).getName());
        ArgumentCaptor<AdmUnitCriteria> captor = ArgumentCaptor.forClass(AdmUnitCriteria.class);
        verify(admUnitRepository).findAll(captor.capture(), any(Pageable.class));
        assertEquals(2, captor.getValue().getMinLevel());
        assertEquals("cons", captor.getValue().getSearch());
    }

    @Test
    void getAll_withMinLevel_keepsIt() {
        when(admUnitRepository.findAll(any(AdmUnitCriteria.class), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));
        AdmUnitCriteria criteria = new AdmUnitCriteria();
        criteria.setMinLevel(1);

        admUnitServiceFacadeBean.getAll(criteria, PageRequest.of(0, 20));

        ArgumentCaptor<AdmUnitCriteria> captor = ArgumentCaptor.forClass(AdmUnitCriteria.class);
        verify(admUnitRepository).findAll(captor.capture(), any(Pageable.class));
        assertEquals(1, captor.getValue().getMinLevel());
    }

    private AdmUnitCriteria criteriaPassedToTheRepository() {
        ArgumentCaptor<AdmUnitCriteria> captor = ArgumentCaptor.forClass(AdmUnitCriteria.class);
        verify(admUnitRepository).findAll(captor.capture(), any(Pageable.class));
        return captor.getValue();
    }

    @Test
    void getAll_withoutState_listsTheUnitsOfEveryState() {
        when(admUnitRepository.findAll(any(AdmUnitCriteria.class), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));

        admUnitServiceFacadeBean.getAll(new AdmUnitCriteria(), PageRequest.of(0, 20));

        assertNull(criteriaPassedToTheRepository().getState());
    }

    @Test
    void getAll_aStateOfItsOwn_isKept() {
        when(admUnitRepository.findAll(any(AdmUnitCriteria.class), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));
        AdmUnitCriteria criteria = new AdmUnitCriteria();
        criteria.setState("E");

        admUnitServiceFacadeBean.getAll(criteria, PageRequest.of(0, 20));

        assertEquals("E", criteriaPassedToTheRepository().getState());
    }

    @Test
    void getAll_nullCriteria_isTreatedAsNoFiltersExceptTheDepartmentLevel() {
        when(admUnitRepository.findAll(any(AdmUnitCriteria.class), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));

        admUnitServiceFacadeBean.getAll(null, PageRequest.of(0, 20));

        ArgumentCaptor<AdmUnitCriteria> captor = ArgumentCaptor.forClass(AdmUnitCriteria.class);
        verify(admUnitRepository).findAll(captor.capture(), any(Pageable.class));
        assertEquals(2, captor.getValue().getMinLevel());
        assertNull(captor.getValue().getSearch());
    }

    @Test
    void getAll_withoutSort_ordersByName() {
        when(admUnitRepository.findAll(any(AdmUnitCriteria.class), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));

        admUnitServiceFacadeBean.getAll(new AdmUnitCriteria(), PageRequest.of(3, 15));

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(admUnitRepository).findAll(any(AdmUnitCriteria.class), captor.capture());
        assertEquals(3, captor.getValue().getPageNumber());
        assertEquals(15, captor.getValue().getPageSize());
        assertEquals(Sort.by("name"), captor.getValue().getSort());
    }

    @Test
    void getAll_withSort_keepsTheSortOfTheRequest() {
        when(admUnitRepository.findAll(any(AdmUnitCriteria.class), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));
        Pageable requested = PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "level"));

        admUnitServiceFacadeBean.getAll(new AdmUnitCriteria(), requested);

        verify(admUnitRepository).findAll(any(AdmUnitCriteria.class), org.mockito.ArgumentMatchers.same(requested));
    }

    @Test
    void getAll_unpagedRequest_isPassedAsItIs() {
        when(admUnitRepository.findAll(any(AdmUnitCriteria.class), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));

        admUnitServiceFacadeBean.getAll(new AdmUnitCriteria(), Pageable.unpaged());

        verify(admUnitRepository).findAll(any(AdmUnitCriteria.class), org.mockito.ArgumentMatchers.same(Pageable.unpaged()));
    }

    /** The units of the tree used by the tests of {@code getTree}: a root, two departments (the second one with a deep branch) and an extinct unit. */
    private final AdmUnit treeRoot = admUnit("ROOT", "Govern", null, "OUT", 1);
    private final AdmUnit departmentB = admUnit("DEP_B", "Conselleria B", null, "ROOT", 2);
    private final AdmUnit departmentA = admUnit("DEP_A", "Agencia A", "Àgència A", "ROOT", 2);
    private final AdmUnit directorate = admUnit("DIR", "Direccio", null, "DEP_B", 3);
    private final AdmUnit service = admUnit("SERV", "Servei", null, "DIR", 4);
    private final AdmUnit extinct = admUnit("EXT", "Extingida", null, "DEP_A", 3);

    private void stubTree(List<AdmUnit> whole, List<AdmUnit> matches) {
        when(admUnitRepository.findAll(any(AdmUnitCriteria.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(whole), new PageImpl<>(matches));
    }

    /** The units from the department level down, which is what the repository returns when the minimum level is the default one. */
    private List<AdmUnit> wholeTree() {
        return List.of(departmentA, departmentB, directorate, service, extinct);
    }

    private static List<String> codes(List<AdmUnitTreeOutputDTO> nodes) {
        return nodes.stream().map(AdmUnitOutputDTO::getCode).toList();
    }

    @Test
    void getTree_withoutFilters_hangsEveryUnitFromItsParentAndTheTopOnesAreTheDepartments() {
        stubTree(wholeTree(), List.of(departmentA, departmentB, directorate, service, extinct));

        List<AdmUnitTreeOutputDTO> result = admUnitServiceFacadeBean.getTree(new AdmUnitCriteria()).getAdmUnit();

        assertEquals(2, result.size());
        assertEquals(List.of("DEP_A", "DEP_B"), codes(result));
        AdmUnitTreeOutputDTO departmentBNode = result.get(1);
        assertEquals(List.of("DIR"), codes(departmentBNode.getChildren()));
        assertEquals(List.of("SERV"), codes(departmentBNode.getChildren().get(0).getChildren()));
        assertEquals(List.of("EXT"), codes(result.get(0).getChildren()));
        assertTrue(departmentBNode.getChildren().get(0).getChildren().get(0).getChildren().isEmpty());
    }

    private static AdmUnitCriteria searching(String text) {
        AdmUnitCriteria criteria = new AdmUnitCriteria();
        criteria.setSearch(text);
        return criteria;
    }

    @Test
    void getTree_withoutFilters_asksTheRepositoryOnlyOnceBecauseEveryUnitOfTheScopeMeetsThem() {
        stubTree(wholeTree(), List.of());

        List<AdmUnitTreeOutputDTO> result = admUnitServiceFacadeBean.getTree(new AdmUnitCriteria()).getAdmUnit();

        verify(admUnitRepository, times(1)).findAll(any(AdmUnitCriteria.class), any(Pageable.class));
        assertEquals(List.of("DEP_A", "DEP_B"), codes(result));
    }

    @Test
    void getTree_withAFilter_asksForTheUnitsOfTheScopeAndForTheOnesThatMeetIt() {
        stubTree(wholeTree(), List.of(departmentA));

        admUnitServiceFacadeBean.getTree(searching("agencia"));

        verify(admUnitRepository, times(2)).findAll(any(AdmUnitCriteria.class), any(Pageable.class));
    }

    @Test
    void getTree_withoutMinLevel_usesTheDepartmentLevelInBothQueries() {
        stubTree(wholeTree(), List.of());

        admUnitServiceFacadeBean.getTree(searching("x"));

        ArgumentCaptor<AdmUnitCriteria> captor = ArgumentCaptor.forClass(AdmUnitCriteria.class);
        verify(admUnitRepository, times(2)).findAll(captor.capture(), any(Pageable.class));
        assertEquals(2, captor.getAllValues().get(0).getMinLevel());
        assertEquals(2, captor.getAllValues().get(1).getMinLevel());
    }

    @Test
    void getTree_withMinLevelOne_theRootIsTheOnlyTopUnit() {
        List<AdmUnit> withRoot = List.of(treeRoot, departmentA, departmentB, directorate, service, extinct);
        stubTree(withRoot, withRoot);
        AdmUnitCriteria criteria = new AdmUnitCriteria();
        criteria.setMinLevel(1);

        List<AdmUnitTreeOutputDTO> result = admUnitServiceFacadeBean.getTree(criteria).getAdmUnit();

        assertEquals(List.of("ROOT"), codes(result));
        assertEquals(List.of("DEP_A", "DEP_B"), codes(result.get(0).getChildren()));
    }

    @Test
    void getTree_aDeepUnitMeetsTheFilters_isReturnedWithTheUnitsAboveItAndNothingElse() {
        stubTree(wholeTree(), List.of(service));
        AdmUnitCriteria criteria = new AdmUnitCriteria();
        criteria.setSearch("servei");

        List<AdmUnitTreeOutputDTO> result = admUnitServiceFacadeBean.getTree(criteria).getAdmUnit();

        assertEquals(List.of("DEP_B"), codes(result));
        assertEquals(List.of("DIR"), codes(result.get(0).getChildren()));
        assertEquals(List.of("SERV"), codes(result.get(0).getChildren().get(0).getChildren()));
    }

    @Test
    void getTree_theUnitsAboveAMatchStopAtTheMinimumLevel() {
        stubTree(wholeTree(), List.of(departmentA));

        List<AdmUnitTreeOutputDTO> result = admUnitServiceFacadeBean.getTree(searching("agencia")).getAdmUnit();

        assertEquals(List.of("DEP_A"), codes(result));
        assertTrue(result.get(0).getChildren().isEmpty());
    }

    @Test
    void getTree_noUnitMeetsTheFilters_isEmpty() {
        stubTree(wholeTree(), List.of());

        List<AdmUnitTreeOutputDTO> result = admUnitServiceFacadeBean.getTree(searching("nothing")).getAdmUnit();

        assertTrue(result.isEmpty());
    }

    @Test
    void getTree_nullCriteria_isTreatedAsNoFilters() {
        stubTree(wholeTree(), List.of());

        List<AdmUnitTreeOutputDTO> result = admUnitServiceFacadeBean.getTree(null).getAdmUnit();

        assertEquals(List.of("DEP_A", "DEP_B"), codes(result));
    }

    @Test
    void getTree_keepsTheOrderOfTheRepositoryAtEveryLevel() {
        AdmUnit first = admUnit("C1", "Alfa", null, "DEP_B", 3);
        AdmUnit second = admUnit("C2", "Beta", null, "DEP_B", 3);
        AdmUnit third = admUnit("C3", "Zeta", null, "DEP_B", 3);
        stubTree(List.of(departmentA, departmentB, first, second, third), List.of(departmentA, departmentB, first, second, third));

        List<AdmUnitTreeOutputDTO> result = admUnitServiceFacadeBean.getTree(new AdmUnitCriteria()).getAdmUnit();

        assertEquals(List.of("DEP_A", "DEP_B"), codes(result));
        assertEquals(List.of("C1", "C2", "C3"), codes(result.get(1).getChildren()));
    }

    @Test
    void getTree_aUnitThatIsItsOwnParent_isATopUnitAndDoesNotNestInItself() {
        AdmUnit looped = admUnit("LOOP", "Bucle", null, "LOOP", 2);
        stubTree(List.of(looped), List.of(looped));

        List<AdmUnitTreeOutputDTO> result = admUnitServiceFacadeBean.getTree(new AdmUnitCriteria()).getAdmUnit();

        assertEquals(List.of("LOOP"), codes(result));
        assertTrue(result.get(0).getChildren().isEmpty());
    }

    @Test
    void getTree_aLoopBetweenTwoUnits_doesNotWalkForeverNorReturnThem() {
        AdmUnit one = admUnit("ONE", "Uno", null, "TWO", 2);
        AdmUnit two = admUnit("TWO", "Dos", null, "ONE", 2);
        stubTree(List.of(one, two), List.of(one, two));

        List<AdmUnitTreeOutputDTO> result = admUnitServiceFacadeBean.getTree(new AdmUnitCriteria()).getAdmUnit();

        assertTrue(result.isEmpty());
    }

    @Test
    void getByCode_returnsTheUnitWithItsAncestorsFromTheRootDownAndItsChildren() {
        AdmUnit root = admUnit("A04003003", "Gobierno", "Govern", "A99999999", 1);
        AdmUnit department = admUnit("A04026911", "Consejeria", "Conselleria", "A04003003", 2);
        AdmUnit unit = admUnit("A04027063", "Instituto", "Institut", "A04026911", 3);
        AdmUnit child = admUnit("A04999999", "Servicio", "Servei", "A04027063", 4);
        when(admUnitRepository.findByCode("A04027063")).thenReturn(unit);
        when(admUnitRepository.findByCode("A04026911")).thenReturn(department);
        when(admUnitRepository.findByCode("A04003003")).thenReturn(root);
        when(admUnitRepository.findByCode("A99999999")).thenReturn(null);
        when(admUnitRepository.findChildren("A04027063")).thenReturn(List.of(child));

        AdmUnitDetailOutputDTO result = admUnitServiceFacadeBean.getByCode("A04027063");

        assertEquals("A04027063", result.getCode());
        assertEquals("Institut", result.getName());
        assertEquals(List.of("A04003003", "A04026911"), result.getAncestors().stream().map(AdmUnitOutputDTO::getCode).toList());
        assertEquals(List.of("A04999999"), result.getChildren().stream().map(AdmUnitOutputDTO::getCode).toList());
    }

    @Test
    void getByCode_onlyTheValidChildrenAreListed() {
        AdmUnit unit = admUnit("A04027063", "Instituto", "Institut", "A04003003", 3);
        AdmUnit valid = admUnit("A04000001", "Servicio vigente", "Servei vigent", "A04027063", 4);
        AdmUnit extinct = admUnit("A04000002", "Servicio extinguido", "Servei extingit", "A04027063", 4);
        extinct.setState("E");
        AdmUnit annulled = admUnit("A04000003", "Servicio anulado", "Servei anul·lat", "A04027063", 4);
        annulled.setState("A");
        AdmUnit transitory = admUnit("A04000004", "Servicio transitorio", "Servei transitori", "A04027063", 4);
        transitory.setState("T");
        when(admUnitRepository.findByCode("A04027063")).thenReturn(unit);
        when(admUnitRepository.findByCode("A04003003")).thenReturn(null);
        when(admUnitRepository.findChildren("A04027063")).thenReturn(List.of(valid, extinct, annulled, transitory));

        AdmUnitDetailOutputDTO result = admUnitServiceFacadeBean.getByCode("A04027063");

        assertEquals(List.of("A04000001"), result.getChildren().stream().map(AdmUnitOutputDTO::getCode).toList());
    }

    @Test
    void getByCode_theRoot_hasNoAncestorsBecauseItsParentIsNotInTheTree() {
        when(admUnitRepository.findByCode("A04003003")).thenReturn(admUnit("A04003003", "Gobierno", "Govern", "A99999999", 1));
        when(admUnitRepository.findByCode("A99999999")).thenReturn(null);
        when(admUnitRepository.findChildren("A04003003")).thenReturn(List.of());

        AdmUnitDetailOutputDTO result = admUnitServiceFacadeBean.getByCode("A04003003");

        assertTrue(result.getAncestors().isEmpty());
        assertTrue(result.getChildren().isEmpty());
    }

    @Test
    void getByCode_aLoopInTheData_doesNotWalkForever() {
        when(admUnitRepository.findByCode("A")).thenReturn(admUnit("A", "Uno", null, "B", 3));
        when(admUnitRepository.findByCode("B")).thenReturn(admUnit("B", "Dos", null, "A", 2));
        when(admUnitRepository.findChildren("A")).thenReturn(List.of());

        AdmUnitDetailOutputDTO result = admUnitServiceFacadeBean.getByCode("A");

        assertEquals(1, result.getAncestors().size());
        assertEquals("B", result.getAncestors().get(0).getCode());
    }

    @Test
    void getByCode_unknownCode_throwsNotFound() {
        when(admUnitRepository.findByCode("UNKNOWN")).thenReturn(null);

        BusinessRuleException ex = assertThrows(BusinessRuleException.class, () -> admUnitServiceFacadeBean.getByCode("UNKNOWN"));

        assertEquals(Constants.ERR_ADMUNIT_NOT_FOUND, ex.getMessage());
        verify(admUnitRepository, never()).findChildren(any());
    }

    @Test
    void getDepartmentHierarchyLevel_returnsConfiguredValue() {
        assertEquals(2, admUnitServiceFacadeBean.getDepartmentHierarchyLevel());
    }
}
