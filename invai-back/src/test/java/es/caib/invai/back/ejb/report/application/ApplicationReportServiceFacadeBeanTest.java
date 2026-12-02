package es.caib.invai.back.ejb.report.application;

import es.caib.invai.back.exception.BusinessRuleException;
import es.caib.invai.back.interna.application.responsibleAuthorized.authorized.DTO.AppAuthorizedOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitOutputDTO;
import es.caib.invai.back.interna.maintenance.responsible.authorizationType.DTO.AuthorizationTypeOutputDTO;
import es.caib.invai.back.interna.report.application.DTO.ApplicationReportColumnOutputDTO;
import es.caib.invai.back.interna.report.application.DTO.ApplicationReportOutputDTO;
import es.caib.invai.back.persistence.repository.report.application.ApplicationReportCriteria;
import es.caib.invai.back.persistence.repository.report.application.ApplicationReportRepository;
import es.caib.invai.back.service.facade.application.core.ApplicationService;
import es.caib.invai.back.service.facade.maintenance.documentation.documentRolePermission.DocumentRolePermissionService;
import es.caib.invai.back.service.facade.admUnit.AdmUnitService;
import es.caib.invai.back.service.facade.report.application.ApplicationReportService;
import es.caib.invai.back.service.mapper.maintenance.responsible.authorizationType.AuthorizationTypeMapper;
import es.caib.invai.back.service.mapper.report.application.ApplicationReportMapper;
import es.caib.invai.back.service.model.application.core.Application;
import es.caib.invai.back.service.model.maintenance.responsible.authorizationType.AuthorizationType;
import es.caib.invai.back.service.model.report.application.ApplicationReport;
import es.caib.invai.back.service.model.report.application.ReportSection;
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
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.PlatformTransactionManager;

import java.io.IOException;
import java.io.StringWriter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.doThrow;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** Unit tests for {@link ApplicationReportServiceFacadeBean}. */
@ExtendWith(MockitoExtension.class)
class ApplicationReportServiceFacadeBeanTest {

    private static final Pageable FIRST_PAGE = PageRequest.of(0, 10);

    @Mock
    private ApplicationReportRepository applicationReportRepository;
    @Mock
    private ApplicationReportMapper applicationReportMapper;
    @Mock
    private ApplicationService applicationService;
    @Mock
    private AdmUnitService admUnitService;
    @Mock
    private AuthorizationTypeMapper authorizationTypeMapper;
    @Mock
    private ApplicationReportCsvWriter csvWriter;
    @Mock
    private PlatformTransactionManager transactionManager;
    @Mock
    private ApplicationReportPermissions applicationReportPermissions;
    @Mock
    private DocumentRolePermissionService documentRolePermissionService;

    @InjectMocks
    private ApplicationReportServiceFacadeBean facade;

    /** The sections of a user who can read everything. */
    private static final Set<ReportSection> EVERYTHING = EnumSet.allOf(ReportSection.class);

    /** The columns a page shows to a user who can read everything. */
    private static final List<String> SHOWN = List.of("id", "name");

    @BeforeEach
    void setUp() {
        lenient().when(applicationReportPermissions.getAllowedSections()).thenReturn(EVERYTHING);
        lenient().when(csvWriter.resolveColumns(null, EVERYTHING)).thenReturn(SHOWN);
        lenient().when(csvWriter.project(any(), any())).thenAnswer(invocation -> invocation.getArgument(0));
        lenient().when(applicationReportMapper.toResponse(any())).thenAnswer(invocation -> {
            ApplicationReport report = invocation.getArgument(0);
            ApplicationReportOutputDTO row = new ApplicationReportOutputDTO();
            row.setId(report.getApplication().getId());
            row.setAuthorizeds(new ArrayList<>());
            return row;
        });
    }

    private static ApplicationReport report(Long applicationId, String admUnitCode) {
        Application application = new Application();
        application.setId(applicationId);
        application.setAdmUnitCode(admUnitCode);
        ApplicationReport report = new ApplicationReport();
        report.setApplication(application);
        return report;
    }

    private void pageOf(ApplicationReport... reports) {
        when(applicationReportRepository.findAll(any(), any())).thenReturn(new PageImpl<>(List.of(reports), FIRST_PAGE, reports.length));
    }

    @Test
    void getAll_withoutFilters_returnsThePageRequested() {
        Pageable third = PageRequest.of(2, 10);
        when(applicationReportRepository.findAll(any(), any())).thenReturn(new PageImpl<>(List.of(report(21L, null)), third, 21));

        Page<ApplicationReportOutputDTO> page = facade.getAll(new ApplicationReportCriteria(), third);

        assertEquals(21, page.getTotalElements());
        assertEquals(2, page.getNumber());
        assertEquals(21L, page.getContent().get(0).getId());
        verify(applicationReportRepository).findAll(any(), eq(third));
        verifyNoInteractions(applicationService);
    }

    @Test
    void getAll_aNullCriteriaFiltersNothing() {
        pageOf(report(1L, null));

        assertEquals(1, facade.getAll(null, FIRST_PAGE).getTotalElements());
    }

    @Test
    void getAll_fillsTheAdministrativeUnitOfEachRow() {
        pageOf(report(1L, "A0001"));
        AdmUnitOutputDTO admUnit = new AdmUnitOutputDTO();
        admUnit.setCode("A0001");
        when(admUnitService.getAdmUnitsByCodes(List.of("A0001"))).thenReturn(Map.of("A0001", admUnit));

        Page<ApplicationReportOutputDTO> page = facade.getAll(new ApplicationReportCriteria(), FIRST_PAGE);

        assertEquals(admUnit,page.getContent().get(0).getAdmUnit());
    }

    @Test
    void getAll_fillsTheAuthorizationTypesOfEachAuthorized() {
        ApplicationReport report = report(1L, null);
        AuthorizationType type = new AuthorizationType();
        report.getAuthorizationTypesByAuthorizedId().put(5L, List.of(type));
        pageOf(report);
        AppAuthorizedOutputDTO authorized = new AppAuthorizedOutputDTO();
        authorized.setId(5L);
        when(applicationReportMapper.toResponse(report)).thenAnswer(invocation -> {
            ApplicationReportOutputDTO row = new ApplicationReportOutputDTO();
            row.setId(1L);
            row.setAuthorizeds(List.of(authorized));
            return row;
        });
        AuthorizationTypeOutputDTO typeDto = new AuthorizationTypeOutputDTO();
        when(authorizationTypeMapper.toResponse(type)).thenReturn(typeDto);

        facade.getAll(new ApplicationReportCriteria(), FIRST_PAGE);

        assertEquals(List.of(typeDto), authorized.getAuthorizationTypes());
    }

    @Test
    void getAll_theIncompleteFilterAsksForTheIncompleteApplications() {
        pageOf(report(1L, null));
        when(applicationService.findIncompleteApplicationIds()).thenReturn(List.of(4L, 5L));
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setIncomplete(true);

        facade.getAll(criteria, FIRST_PAGE);

        assertEquals(List.of(4L, 5L), criteria.getIncompleteApplicationIds());
    }

    @Test
    void getAll_theQuickSearchResolvesTheMatchingAdministrativeUnits() {
        pageOf(report(1L, null));
        when(admUnitService.findCodesByNameContaining("sanitat")).thenReturn(List.of("A1"));
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setQuickSearch("sanitat");

        facade.getAll(criteria, FIRST_PAGE);

        assertEquals(List.of("A1"), criteria.getQuickSearchAdmUnitCodes());
    }

    @Test
    void export_writesTheHeaderOnceAndEveryRowInBlocks() throws IOException {
        AtomicInteger blocks = new AtomicInteger();
        when(applicationReportRepository.findAll(any(), any())).thenAnswer(invocation -> {
            Pageable pageable = invocation.getArgument(1);
            int first = pageable.getPageNumber() * pageable.getPageSize();
            List<ApplicationReport> reports = new ArrayList<>();
            for (int id = first; id < Math.min(first + pageable.getPageSize(), 450); id++) {
                reports.add(report((long) id, null));
            }
            blocks.incrementAndGet();
            return new PageImpl<>(reports, pageable, 450);
        });
        AtomicInteger opened = new AtomicInteger();
        StringWriter out = new StringWriter();

        facade.exportCsv(new ApplicationReportCriteria(), null, Sort.by("name"), () -> {
            opened.incrementAndGet();
            return out;
        }, Locale.forLanguageTag("es"));

        assertEquals(1, opened.get());
        assertEquals(3, blocks.get()); // 200 + 200 + 50
        verify(csvWriter, times(1)).writeHeader(any(), any(), any());
        verify(csvWriter, times(450)).writeRow(any(), any(), any(), any());
    }

    @Test
    void export_theRequestedColumnsGoToTheWriter() throws IOException {
        pageOf(report(1L, null));
        List<String> columns = List.of("id", "name");
        when(csvWriter.resolveColumns(columns, EVERYTHING)).thenReturn(columns);

        facade.exportCsv(new ApplicationReportCriteria(), columns, Sort.by("id"), StringWriter::new, Locale.forLanguageTag("es"));

        verify(csvWriter).writeHeader(any(), any(), eq(columns));
        verify(csvWriter).writeRow(any(), any(), any(), eq(columns));
    }

    @Test
    void export_aUnknownColumnIsRefusedBeforeTheTargetIsOpened() throws IOException {
        List<String> columns = List.of("nope");
        doThrow(new BusinessRuleException(Constants.ERR_REPORT_UNKNOWN_COLUMN)).when(csvWriter).resolveColumns(columns, EVERYTHING);
        AtomicInteger opened = new AtomicInteger();

        assertThrows(BusinessRuleException.class, () -> facade.exportCsv(new ApplicationReportCriteria(), columns, Sort.by("id"), () -> {
            opened.incrementAndGet();
            return new StringWriter();
        }, Locale.forLanguageTag("es")));

        assertEquals(0, opened.get());
        verifyNoInteractions(applicationReportRepository);
    }

    @Test
    void getColumns_comesFromTheWriter() {
        List<ApplicationReportColumnOutputDTO> columns = List.of(new ApplicationReportColumnOutputDTO("id", "Id", ReportSection.APPLICATION));
        when(csvWriter.getColumns(Locale.forLanguageTag("ca"))).thenReturn(columns);

        assertEquals(columns, facade.getColumns(Locale.forLanguageTag("ca")));
    }

    @Test
    void getColumns_listsOnlyTheColumnsOfTheSectionsTheUserCanRead() {
        ApplicationReportColumnOutputDTO own = new ApplicationReportColumnOutputDTO("id", "Id", ReportSection.APPLICATION);
        ApplicationReportColumnOutputDTO responsibles = new ApplicationReportColumnOutputDTO("responsibles", "Responsables", ReportSection.RESPONSIBLES);
        when(csvWriter.getColumns(any())).thenReturn(List.of(own, responsibles));
        when(applicationReportPermissions.getAllowedSections()).thenReturn(EnumSet.of(ReportSection.APPLICATION, ReportSection.DOCUMENTATION));

        assertEquals(List.of(own), facade.getColumns(Locale.forLanguageTag("es")));
    }

    @Test
    void getAll_aFilterOfASectionTheUserCannotReadIsRefusedBeforeReadingAnything() {
        doThrow(new AccessDeniedException("no")).when(applicationReportPermissions).checkFilters(any(), any());

        assertThrows(AccessDeniedException.class, () -> facade.getAll(new ApplicationReportCriteria(), FIRST_PAGE));

        verifyNoInteractions(applicationReportRepository);
    }

    @Test
    void getAll_theRowsCarryOnlyTheFieldsOfTheColumnsTheUserCanRead() {
        pageOf(report(1L, null));
        Set<ReportSection> allowed = EnumSet.of(ReportSection.APPLICATION, ReportSection.DOCUMENTATION);
        List<String> columns = List.of("id", "name", "documents");
        ApplicationReportOutputDTO projected = new ApplicationReportOutputDTO();
        projected.setId(1L);
        when(applicationReportPermissions.getAllowedSections()).thenReturn(allowed);
        when(csvWriter.resolveColumns(null, allowed)).thenReturn(columns);
        when(csvWriter.project(any(ApplicationReportOutputDTO.class), eq(columns))).thenReturn(projected);

        Page<ApplicationReportOutputDTO> page = facade.getAll(new ApplicationReportCriteria(), FIRST_PAGE);

        assertEquals(List.of(projected), page.getContent());
    }

    @Test
    void export_theRowsAreNotProjected_theWriterTakesTheColumnsItNeeds() throws IOException {
        pageOf(report(1L, null));

        facade.exportCsv(new ApplicationReportCriteria(), null, Sort.by("id"), StringWriter::new, Locale.forLanguageTag("es"));

        verify(csvWriter, never()).project(any(), any());
    }

    @Test
    void getAll_theFiltersCarryTheCategoriesOfDocumentsTheUserCanRead() {
        pageOf(report(1L, null));
        when(documentRolePermissionService.getReadableCategoryIds()).thenReturn(Set.of(3L));
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();

        facade.getAll(criteria, FIRST_PAGE);

        assertEquals(List.of(3L), criteria.getReadableCategoryIds());
    }

    @Test
    void getAll_whoCanReadEveryCategoryHasNoRestriction() {
        pageOf(report(1L, null));
        when(documentRolePermissionService.getReadableCategoryIds()).thenReturn(null);
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setReadableCategoryIds(List.of(9L)); // a value sent by the client is overwritten

        facade.getAll(criteria, FIRST_PAGE);

        assertNull(criteria.getReadableCategoryIds());
    }

    @Test
    void export_aColumnOfASectionTheUserCannotReadIsRefusedBeforeTheTargetIsOpened() throws IOException {
        List<String> columns = List.of("responsibles");
        doThrow(new AccessDeniedException("no")).when(csvWriter).resolveColumns(columns, EVERYTHING);
        AtomicInteger opened = new AtomicInteger();

        assertThrows(AccessDeniedException.class, () -> facade.exportCsv(new ApplicationReportCriteria(), columns, Sort.by("id"), () -> {
            opened.incrementAndGet();
            return new StringWriter();
        }, Locale.forLanguageTag("es")));

        assertEquals(0, opened.get());
        verifyNoInteractions(applicationReportRepository);
    }

    @Test
    void export_theSortIsKeptAndTheIdBreaksTies() throws IOException {
        pageOf(report(1L, null));
        ArgumentCaptor<Pageable> pageable = ArgumentCaptor.forClass(Pageable.class);

        facade.exportCsv(new ApplicationReportCriteria(), null, Sort.by("name"), StringWriter::new, Locale.forLanguageTag("ca"));

        verify(applicationReportRepository).findAll(any(), pageable.capture());
        assertEquals(Sort.by("name").and(Sort.by("id")), pageable.getValue().getSort());
    }

}
