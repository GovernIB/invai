package es.caib.invai.back.interna.report.application.DTO;

import es.caib.invai.back.persistence.repository.report.application.ApplicationReportCriteria;
import com.fasterxml.jackson.annotation.JsonAnySetter;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.List;

/**
 * Body of the export of the applications report: which applications ({@code filters}) and which
 * columns of the CSV ({@code columns}). Both are optional: without filters every application is
 * written, and without columns every column is.
 *
 * @since 1.0.8
 */
@Getter
@Setter
@NoArgsConstructor
public class ApplicationReportExportInputDTO {

    /** Filters of the applications; the same ones the page of the report takes as parameters. */
    private ApplicationReportCriteria filters;

    /** Keys of the columns to write, for example {@code ["id", "code", "name"]}; none means all of them. */
    private List<String> columns;

    /**
     * Refuses any property that is not a filter: the application ignores unknown properties, and a
     * misspelled filter would export everything unfiltered.
     */
    @JsonAnySetter
    void rejectUnknownProperty(String name, Object value) {
        throw new IllegalArgumentException("Unknown property: " + name);
    }
}
