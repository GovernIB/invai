package es.caib.invai.back.interna.report.application;

import es.caib.invai.back.interna.report.application.DTO.ApplicationReportColumnOutputDTO;
import es.caib.invai.back.interna.report.application.DTO.ApplicationReportExportInputDTO;
import es.caib.invai.back.interna.report.application.DTO.ApplicationReportOutputDTO;
import es.caib.invai.back.persistence.repository.report.application.ApplicationReportCriteria;
import es.caib.invai.back.service.facade.report.application.ApplicationReportService;
import es.caib.invai.back.utils.Constants;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Objects;

/**
 * Internal REST controller of the applications report: one row per application with the data of
 * all its tabs, filtered by the filters of the applications list and of the tabs. Every role can use
 * it, but each one only gets, filters by and exports the sections it can read in the tabs (see
 * {@code ReportSection}): the columns it can't read are not listed, and asking for one of them, or for
 * a filter of them, is refused with a 403.
 *
 * @since 1.0.8
 */
@Tag(name = "Informes", description = "Informes de l'inventari d'aplicacions.")
@RestController
@Slf4j
@RequestMapping("report/application")
@PreAuthorize(Constants.PRE_AUTH_ANY_ROLE)
public class ApplicationReportController {

    /** Facade service that builds the report. */
    private final ApplicationReportService applicationReportService;

    /**
     * Creates a controller instance with the given service dependency injected.
     *
     * @param applicationReportService the facade service that builds the report
     */
    @Autowired
    public ApplicationReportController(ApplicationReportService applicationReportService) {
        this.applicationReportService = applicationReportService;
    }

    /**
     * Retrieves a page of the report: every application with the active records of all its tabs, but only
     * with the fields the export writes as columns (see {@link #getColumns}); the documents and the links come
     * with all their fields.
     * It filters by the filters of the application and by the ones of the tabs (see {@link
     * ApplicationReportCriteria}); a filter by identifier takes several values, such as
     * {@code ?statusIds=1,2}.
     *
     * @param criteria the filters
     * @param pageable page and sort requested (by default the first page sorted by {@code id})
     * @return HTTP 200 with the page of rows
     */
    @GetMapping("/all")
    public ResponseEntity<Page<ApplicationReportOutputDTO>> getAll(
            ApplicationReportCriteria criteria,
            @PageableDefault(sort = "id") Pageable pageable) {
        log.debug("REST: Fetching a page of the applications report");
        return ResponseEntity.ok(applicationReportService.getAll(criteria, pageable));
    }

    /**
     * Lists the columns of the CSV that the user can request in the {@code columns} of the export: only
     * the ones of the sections they can read.
     *
     * @return HTTP 200 with the key, the header (in the language of the request) and the section of each column
     */
    @GetMapping("/columns")
    public ResponseEntity<List<ApplicationReportColumnOutputDTO>> getColumns() {
        log.debug("REST: Fetching the columns of the applications report");
        return ResponseEntity.ok(applicationReportService.getColumns(LocaleContextHolder.getLocale()));
    }

    /**
     * Downloads the whole report, without paging, as a CSV that Excel opens (UTF-8 with a byte order
     * mark, {@code ;} as separator). The body is a JSON object with two optional parts: {@code filters},
     * the same filters {@link #getAll} takes as parameters (so a long list of them doesn't have to fit
     * in the URL), and {@code columns}, the keys of the columns to write (for example
     * {@code ["id", "name", "status"]}). Without a body, or without a part, nothing is filtered and
     * every column is written ({@link #getColumns} lists the keys). A property that is not a filter
     * or {@code columns} is refused with a 400, so a misspelled filter does not export everything.
     * Only the sort of the page parameters is used.
     *
     * @param body     the filters and the columns; may be absent
     * @param pageable only its sort is used (by default {@code id})
     * @param response the response the CSV is written to
     * @throws IOException if writing fails
     */
    @PostMapping("/export")
    public void export(
            @RequestBody(required = false) ApplicationReportExportInputDTO body,
            @PageableDefault(sort = "id") Pageable pageable,
            HttpServletResponse response) throws IOException {
        log.debug("REST: Exporting the applications report as CSV");
        ApplicationReportCriteria criteria = Objects.nonNull(body) ? body.getFilters() : null;
        List<String> columns = Objects.nonNull(body) ? body.getColumns() : null;
        applicationReportService.exportCsv(criteria, columns, pageable.getSort(), () -> {
            response.setContentType("text/csv; charset=UTF-8");
            response.setHeader(HttpHeaders.CONTENT_DISPOSITION,
                    ContentDisposition.attachment().filename("informe-aplicacions.csv", StandardCharsets.UTF_8).build().toString());
            return new OutputStreamWriter(response.getOutputStream(), StandardCharsets.UTF_8);
        }, LocaleContextHolder.getLocale());
    }
}
