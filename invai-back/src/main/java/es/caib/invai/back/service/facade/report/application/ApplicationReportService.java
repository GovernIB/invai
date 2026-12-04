package es.caib.invai.back.service.facade.report.application;

import es.caib.invai.back.interna.report.application.DTO.ApplicationReportColumnOutputDTO;
import es.caib.invai.back.interna.report.application.DTO.ApplicationReportOutputDTO;
import es.caib.invai.back.persistence.repository.report.application.ApplicationReportCriteria;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.io.IOException;
import java.io.Writer;
import java.util.List;
import java.util.Locale;

/**
 * Service facade boundary of the applications report: every application with the data of all its
 * tabs, filtered by the filters of the applications list and of the tabs.
 *
 * @since 1.0.8
 */
public interface ApplicationReportService {

    /**
     * Gets a page of the applications report.
     *
     * @param criteria the filters
     * @param pageable page and sort requested
     * @return the page of rows
     */
    Page<ApplicationReportOutputDTO> getAll(ApplicationReportCriteria criteria, Pageable pageable);

    /**
     * Writes the whole report, without paging, as CSV. It is read and written in blocks, so its
     * size is not limited by memory. The target is only opened once the filters have been resolved,
     * so a request that is refused has not started a response yet.
     *
     * @param criteria the filters
     * @param columns  keys of the columns to write; {@code null} or empty writes all of them
     * @param sort     order of the rows
     * @param target   opens where the CSV is written
     * @param locale   language of the headers and of the names of the lookups
     * @throws IOException if writing fails
     */
    void exportCsv(ApplicationReportCriteria criteria, List<String> columns, Sort sort, CsvTarget target, Locale locale) throws IOException;

    /**
     * Lists the columns that can be requested in the export.
     *
     * @param locale language of the headers
     * @return the key and the header of each column, in the order of the CSV
     */
    List<ApplicationReportColumnOutputDTO> getColumns(Locale locale);

    /** Opens the place a CSV is written to. */
    @FunctionalInterface
    interface CsvTarget {
        /**
         * Opens the writer.
         *
         * @return the writer; the facade closes it
         * @throws IOException if it can't be opened
         */
        Writer open() throws IOException;
    }
}
