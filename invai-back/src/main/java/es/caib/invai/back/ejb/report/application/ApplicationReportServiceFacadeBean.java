package es.caib.invai.back.ejb.report.application;

import es.caib.invai.back.interna.admUnit.DTO.AdmUnitOutputDTO;
import es.caib.invai.back.interna.report.application.DTO.ApplicationReportColumnOutputDTO;
import es.caib.invai.back.interna.report.application.DTO.ApplicationReportOutputDTO;
import es.caib.invai.back.persistence.repository.report.application.ApplicationReportCriteria;
import es.caib.invai.back.persistence.repository.report.application.ApplicationReportRepository;
import es.caib.invai.back.service.facade.application.core.ApplicationService;
import es.caib.invai.back.service.facade.admUnit.AdmUnitService;
import es.caib.invai.back.service.facade.maintenance.documentation.documentRolePermission.DocumentRolePermissionService;
import es.caib.invai.back.service.facade.report.application.ApplicationReportService;
import es.caib.invai.back.service.mapper.maintenance.responsible.authorizationType.AuthorizationTypeMapper;
import es.caib.invai.back.service.mapper.report.application.ApplicationReportMapper;
import es.caib.invai.back.service.model.report.application.ApplicationReport;
import es.caib.invai.back.service.model.report.application.ReportSection;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.io.IOException;
import java.io.Writer;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * Facade of the applications report. Each read of the database runs in its own short, read-only
 * transaction, so the export does not hold one open while it writes the response.
 *
 * @since 1.0.8
 */
@Service
@Slf4j
public class ApplicationReportServiceFacadeBean implements ApplicationReportService {

    /**
     * Applications read and written at a time when the report is exported.
     */
    private static final int EXPORT_BLOCK_SIZE = 200;

    @Autowired
    private ApplicationReportRepository applicationReportRepository;

    @Autowired
    private ApplicationReportMapper applicationReportMapper;

    /**
     * Gives the identifiers of the incomplete applications, for the {@code incomplete} filter.
     */
    @Autowired
    private ApplicationService applicationService;

    /**
     * Resolves the administrative unit of each application, live against DIR3CAIB.
     */
    @Autowired
    private AdmUnitService admUnitService;

    @Autowired
    private AuthorizationTypeMapper authorizationTypeMapper;

    @Autowired
    private ApplicationReportCsvWriter csvWriter;

    /**
     * What the user can filter, see and export, by the rules of the tabs.
     */
    @Autowired
    private ApplicationReportPermissions applicationReportPermissions;

    /**
     * Gives the categories of documents and links the user can read.
     */
    @Autowired
    private DocumentRolePermissionService documentRolePermissionService;

    @Autowired
    private PlatformTransactionManager transactionManager;

    /**
     * {@inheritDoc}
     */
    @Override
    public Page<ApplicationReportOutputDTO> getAll(ApplicationReportCriteria criteria, Pageable pageable) {
        log.info("Facade: Fetching a page of the applications report");
        Set<ReportSection> allowed = applicationReportPermissions.getAllowedSections();
        ApplicationReportCriteria checked = prepareFilters(criteria, allowed);
        // a page carries the fields of the columns the user can export, no more
        return readPage(checked, pageable, csvWriter.resolveColumns(null, allowed));
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public List<ApplicationReportColumnOutputDTO> getColumns(Locale locale) {
        Set<ReportSection> allowed = applicationReportPermissions.getAllowedSections();
        return csvWriter.getColumns(locale).stream().filter(column -> allowed.contains(column.getSection())).toList();
    }

    /**
     * {@inheritDoc}
     */
    @Override
    public void exportCsv(ApplicationReportCriteria criteria, List<String> columns, Sort sort, CsvTarget target, Locale locale) throws IOException {
        log.info("Facade: Exporting the applications report");
        Set<ReportSection> allowed = applicationReportPermissions.getAllowedSections();
        List<String> exported = csvWriter.resolveColumns(columns, allowed);
        ApplicationReportCriteria checked = prepareFilters(criteria, allowed);
        Sort ordered = sort.and(Sort.by("id"));

        try (Writer out = target.open()) {
            csvWriter.writeHeader(out, locale, exported);
            Page<ApplicationReportOutputDTO> block;
            int number = 0;
            do {
                block = readPage(checked, PageRequest.of(number++, EXPORT_BLOCK_SIZE, ordered), null);
                for (ApplicationReportOutputDTO row : block.getContent()) {
                    csvWriter.writeRow(out, row, locale, exported);
                }
                out.flush();
            } while (block.hasNext());
        }
    }

    /**
     * Checks that the user can use the filters, and completes them with what is resolved before the query: the
     * categories of documents and links the user can read (the same for every block of an export).
     *
     * @return the filters, or empty ones if there were none
     */
    private ApplicationReportCriteria prepareFilters(ApplicationReportCriteria criteria, Set<ReportSection> allowed) {
        ApplicationReportCriteria prepared = Objects.nonNull(criteria) ? criteria : new ApplicationReportCriteria();
        applicationReportPermissions.checkFilters(prepared, allowed);
        resolveFilters(prepared);
        Set<Long> readableCategoryIds = documentRolePermissionService.getReadableCategoryIds();
        prepared.setReadableCategoryIds(Objects.isNull(readableCategoryIds) ? null : List.copyOf(readableCategoryIds));
        return prepared;
    }

    /**
     * Prepares the filters that cannot be sent to the database as they come: the administrative
     * units that match the quick search and the incomplete applications.
     */
    private void resolveFilters(ApplicationReportCriteria criteria) {
        if (StringUtils.isNotBlank(criteria.getQuickSearch())) {
            criteria.setQuickSearchAdmUnitCodes(admUnitService.findCodesByNameContaining(criteria.getQuickSearch()));
        }
        if (Objects.nonNull(criteria.getIncomplete())) {
            criteria.setIncompleteApplicationIds(applicationService.findIncompleteApplicationIds());
        }
    }

    /**
     * Reads a page of rows. The rows are built inside the transaction, as mapping them reads lazy associations.
     * When {@code shownColumns} is given the rows keep only the fields of those columns; the export gives {@code null},
     * as it writes only the columns it needs.
     */
    private Page<ApplicationReportOutputDTO> readPage(ApplicationReportCriteria criteria, Pageable pageable, List<String> shownColumns) {
        TransactionTemplate template = new TransactionTemplate(transactionManager);
        template.setReadOnly(true);
        return template.execute(status -> {
            Page<ApplicationReport> page = applicationReportRepository.findAll(criteria, pageable);
            Map<String, AdmUnitOutputDTO> admUnits = admUnitService.getAdmUnitsByCodes(
                    page.getContent().stream().map(report -> report.getApplication().getAdmUnitCode()).toList());
            return page.map(report -> {
                ApplicationReportOutputDTO row = toRow(report, admUnits);
                return Objects.isNull(shownColumns) ? row : csvWriter.project(row, shownColumns);
            });
        });
    }

    private ApplicationReportOutputDTO toRow(ApplicationReport report, Map<String, AdmUnitOutputDTO> admUnits) {
        ApplicationReportOutputDTO row = applicationReportMapper.toResponse(report);
        row.setAdmUnit(admUnits.get(report.getApplication().getAdmUnitCode()));
        row.getAuthorizeds().forEach(authorized -> authorized.setAuthorizationTypes(
                report.getAuthorizationTypesByAuthorizedId().getOrDefault(authorized.getId(), List.of()).stream()
                        .map(authorizationTypeMapper::toResponse)
                        .toList()));
        return row;
    }
}
