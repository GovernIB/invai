package es.caib.invai.back.interna.report.application.DTO;

import es.caib.invai.back.service.model.report.application.ReportSection;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * A column of the CSV of the applications report: the key to request it in the {@code columns} of
 * the export, and its header in the language of the request.
 *
 * @since 1.0.8
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ApplicationReportColumnOutputDTO {

    /** Key of the column, as it is written in the {@code columns} of the export. */
    private String key;

    /** Header of the column in the language of the request. */
    private String name;
    /** Section of the report (the application or a tab) the column belongs to, to group the columns. */
    private ReportSection section;
}
