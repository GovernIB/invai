package es.caib.invai.back.interna.admUnit;

import es.caib.invai.back.interna.admUnit.DTO.AdmUnitDetailOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncDiffOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitSyncOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitTreeListOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitTreeOutputDTO;
import es.caib.invai.back.interna.application.core.DTO.ApplicationOutputDTO;
import es.caib.invai.back.persistence.repository.admUnit.AdmUnitCriteria;
import es.caib.invai.back.persistence.repository.application.core.ApplicationCriteria;
import es.caib.invai.back.service.facade.admUnit.AdmUnitService;
import es.caib.invai.back.service.facade.admUnit.AdmUnitSyncService;
import es.caib.invai.back.service.facade.application.core.ApplicationService;
import es.caib.invai.back.service.model.admUnit.AdmUnitDiffType;
import es.caib.invai.back.service.model.admUnit.AdmUnitSyncType;
import es.caib.invai.back.utils.Constants;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;

import java.lang.reflect.Method;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit tests for {@link AdmUnitController}, verifying that every endpoint delegates to its service,
 * returns the expected HTTP status code, has the route it should and carries the expected permission.
 * <p>
 * {@link AdmUnitController} wires its collaborators via field injection (no constructor is
 * declared), so the mocked services are bound in via {@link ReflectionTestUtils}.
 * </p>
 */
@ExtendWith(MockitoExtension.class)
class AdmUnitControllerTest {

    @Mock
    private AdmUnitService admUnitService;

    @Mock
    private AdmUnitSyncService admUnitSyncService;

    @Mock
    private ApplicationService applicationService;

    private AdmUnitController admUnitController;

    @BeforeEach
    void setUp() {
        admUnitController = new AdmUnitController();
        ReflectionTestUtils.setField(admUnitController, "admUnitService", admUnitService);
        ReflectionTestUtils.setField(admUnitController, "admUnitSyncService", admUnitSyncService);
        ReflectionTestUtils.setField(admUnitController, "applicationService", applicationService);
    }

    private static Method endpoint(String name, Class<?>... parameterTypes) throws NoSuchMethodException {
        return AdmUnitController.class.getMethod(name, parameterTypes);
    }

    @Test
    void getAll_noFilters_returnsOkWithPagedServiceResult() {
        Pageable pageable = Pageable.unpaged();
        AdmUnitCriteria criteria = new AdmUnitCriteria();
        Page<AdmUnitOutputDTO> page = new PageImpl<>(List.of(new AdmUnitOutputDTO()));
        when(admUnitService.getAll(criteria, pageable)).thenReturn(page);

        ResponseEntity<Page<AdmUnitOutputDTO>> response = admUnitController.getAll(criteria, pageable);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertSame(page, response.getBody());
        assertNull(criteria.getSearch());
    }

    @Test
    void getAll_withFilters_passesTheCriteriaToTheService() {
        Pageable pageable = Pageable.unpaged();
        AdmUnitCriteria criteria = new AdmUnitCriteria("Sanidad", "V", "A04003003", 1);
        Page<AdmUnitOutputDTO> page = new PageImpl<>(List.of(new AdmUnitOutputDTO()));
        when(admUnitService.getAll(criteria, pageable)).thenReturn(page);

        ResponseEntity<Page<AdmUnitOutputDTO>> response = admUnitController.getAll(criteria, pageable);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertSame(page, response.getBody());
    }

    @Test
    void getTree_returnsOkWithTheTopUnitsOfTheService() {
        AdmUnitCriteria criteria = new AdmUnitCriteria("Sanidad", "V", null, null);
        AdmUnitTreeListOutputDTO tree = new AdmUnitTreeListOutputDTO(List.of(new AdmUnitTreeOutputDTO()));
        when(admUnitService.getTree(criteria)).thenReturn(tree);

        ResponseEntity<AdmUnitTreeListOutputDTO> response = admUnitController.getTree(criteria);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertSame(tree, response.getBody());
    }

    @Test
    void getByCode_returnsOkWithTheDetail() {
        AdmUnitDetailOutputDTO detail = new AdmUnitDetailOutputDTO();
        when(admUnitService.getByCode("A04019281")).thenReturn(detail);

        ResponseEntity<AdmUnitDetailOutputDTO> response = admUnitController.getByCode("A04019281");

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertSame(detail, response.getBody());
    }

    @Test
    void getApplications_asksForTheApplicationsOfTheUnitOfTheRoute() {
        Pageable pageable = Pageable.unpaged();
        Page<ApplicationOutputDTO> page = new PageImpl<>(List.of(new ApplicationOutputDTO()));
        when(applicationService.getAll(any(ApplicationCriteria.class), eq(pageable))).thenReturn(page);

        ResponseEntity<Page<ApplicationOutputDTO>> response = admUnitController.getApplications("A04026919", new ApplicationCriteria(), pageable);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertSame(page, response.getBody());
        ArgumentCaptor<ApplicationCriteria> sent = ArgumentCaptor.forClass(ApplicationCriteria.class);
        verify(applicationService).getAll(sent.capture(), eq(pageable));
        assertEquals("A04026919", sent.getValue().getAdmUnitCode());
    }

    @Test
    void getApplications_theUnitOfTheRoutePrevailsOverTheOneSentAsAParameter() {
        Pageable pageable = Pageable.unpaged();
        ApplicationCriteria criteria = new ApplicationCriteria();
        criteria.setAdmUnitCode("A04000001");
        criteria.setApplicationName("Registre");
        when(applicationService.getAll(any(ApplicationCriteria.class), eq(pageable))).thenReturn(new PageImpl<>(List.of()));

        admUnitController.getApplications("A04026919", criteria, pageable);

        ArgumentCaptor<ApplicationCriteria> sent = ArgumentCaptor.forClass(ApplicationCriteria.class);
        verify(applicationService).getAll(sent.capture(), eq(pageable));
        assertEquals("A04026919", sent.getValue().getAdmUnitCode());
        assertEquals("Registre", sent.getValue().getApplicationName());
    }

    @Test
    void getApplications_aUnitWithoutApplications_returnsAnEmptyPage() {
        Pageable pageable = Pageable.unpaged();
        when(applicationService.getAll(any(ApplicationCriteria.class), eq(pageable))).thenReturn(new PageImpl<>(List.of()));

        ResponseEntity<Page<ApplicationOutputDTO>> response = admUnitController.getApplications("A04026919", new ApplicationCriteria(), pageable);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertEquals(0, response.getBody().getTotalElements());
    }

    @Test
    void sync_launchesAManualSynchronizationAndReturnsOkWithItsExecution() {
        AdmUnitSyncOutputDTO execution = new AdmUnitSyncOutputDTO();
        when(admUnitSyncService.synchronize(eq(AdmUnitSyncType.MANUAL), anyString())).thenReturn(execution);

        ResponseEntity<AdmUnitSyncOutputDTO> response = admUnitController.sync();

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertSame(execution, response.getBody());
        verify(admUnitSyncService).synchronize(eq(AdmUnitSyncType.MANUAL), anyString());
    }

    @Test
    void getLastSync_returnsOkWithTheExecution() {
        AdmUnitSyncOutputDTO execution = new AdmUnitSyncOutputDTO();
        when(admUnitSyncService.getLast()).thenReturn(execution);

        ResponseEntity<AdmUnitSyncOutputDTO> response = admUnitController.getLastSync();

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertSame(execution, response.getBody());
    }

    @Test
    void getLastSync_noneEverLaunched_returnsNoContent() {
        when(admUnitSyncService.getLast()).thenReturn(null);

        ResponseEntity<AdmUnitSyncOutputDTO> response = admUnitController.getLastSync();

        assertEquals(HttpStatus.NO_CONTENT, response.getStatusCode());
        assertNull(response.getBody());
    }

    @Test
    void getSyncDifferences_returnsOkWithThePageOfTheTypeAsked() {
        Pageable pageable = Pageable.unpaged();
        Page<AdmUnitSyncDiffOutputDTO> page = new PageImpl<>(List.of(new AdmUnitSyncDiffOutputDTO()));
        when(admUnitSyncService.getDifferences(5L, AdmUnitDiffType.MODIFIED, pageable)).thenReturn(page);

        ResponseEntity<Page<AdmUnitSyncDiffOutputDTO>> response = admUnitController.getSyncDifferences(5L, AdmUnitDiffType.MODIFIED, pageable);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertSame(page, response.getBody());
    }

    @Test
    void getSyncDifferences_withoutType_asksForEveryKind() {
        Pageable pageable = Pageable.unpaged();
        Page<AdmUnitSyncDiffOutputDTO> page = new PageImpl<>(List.of());
        when(admUnitSyncService.getDifferences(5L, null, pageable)).thenReturn(page);

        assertSame(page, admUnitController.getSyncDifferences(5L, null, pageable).getBody());
    }

    @Test
    void permissions_theListIsOpenToEveryRoleBecauseTheApplicationFormPickerUsesIt() throws NoSuchMethodException {
        PreAuthorize preAuthorize = AdmUnitController.class.getAnnotation(PreAuthorize.class);

        assertEquals(Constants.PRE_AUTH_ANY_ROLE, preAuthorize.value());
        assertNull(endpoint("getAll", AdmUnitCriteria.class, Pageable.class).getAnnotation(PreAuthorize.class));
    }

    @Test
    void permissions_theTreeTheDetailTheApplicationsAndEverythingOfTheSynchronizationAreOnlyForSuper() throws NoSuchMethodException {
        List<Method> endpoints = List.of(
                endpoint("getTree", AdmUnitCriteria.class),
                endpoint("getByCode", String.class),
                endpoint("getApplications", String.class, ApplicationCriteria.class, Pageable.class),
                endpoint("sync"),
                endpoint("getLastSync"),
                endpoint("getSyncDifferences", Long.class, AdmUnitDiffType.class, Pageable.class));

        for (Method endpoint : endpoints) {
            PreAuthorize preAuthorize = endpoint.getAnnotation(PreAuthorize.class);
            assertEquals(Constants.PRE_AUTH_SUPER, preAuthorize.value(), endpoint.getName());
        }
    }

    @Test
    void routes_areTheOnesTheFrontCalls() throws NoSuchMethodException {
        assertArrayEquals(new String[]{"adm-unit"}, AdmUnitController.class.getAnnotation(org.springframework.web.bind.annotation.RequestMapping.class).value());
        assertArrayEquals(new String[]{"/tree"}, endpoint("getTree", AdmUnitCriteria.class).getAnnotation(GetMapping.class).value());
        assertArrayEquals(new String[]{"/{code}"}, endpoint("getByCode", String.class).getAnnotation(GetMapping.class).value());
        assertArrayEquals(new String[]{"/{code}/applications"},
                endpoint("getApplications", String.class, ApplicationCriteria.class, Pageable.class).getAnnotation(GetMapping.class).value());
        assertArrayEquals(new String[]{"/sync"}, endpoint("sync").getAnnotation(PostMapping.class).value());
        assertArrayEquals(new String[]{"/sync/last"}, endpoint("getLastSync").getAnnotation(GetMapping.class).value());
        assertArrayEquals(new String[]{"/sync/{syncId}/differences"},
                endpoint("getSyncDifferences", Long.class, AdmUnitDiffType.class, Pageable.class).getAnnotation(GetMapping.class).value());
    }
}
