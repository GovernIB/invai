package es.caib.invai.back.persistence.repository.report.application;

import es.caib.invai.back.service.model.report.application.ApplicationReport;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Outbound port of the applications report: finds the applications that match the filters, each
 * one together with the active records of all its tabs.
 *
 * @since 1.0.8
 */
public interface ApplicationReportRepository {

    /**
     * Finds a page of the applications that match the filters, with their tabs loaded. The tabs of
     * the whole page are read with one query each, not one per application.
     *
     * @param criteria the filters
     * @param pageable page and sort requested; {@link Pageable#unpaged()} reads them all
     * @return the page of applications
     */
    Page<ApplicationReport> findAll(ApplicationReportCriteria criteria, Pageable pageable);
}
