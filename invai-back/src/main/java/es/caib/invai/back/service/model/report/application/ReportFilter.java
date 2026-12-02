package es.caib.invai.back.service.model.report.application;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Marks a filter of the applications report with the {@link ReportSection} it belongs to: only a user who can
 * read that section can use it. A filter without it is internal, filled in by the facade.
 *
 * @since 1.0.8
 */
@Documented
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.FIELD)
public @interface ReportFilter {

    /**
     * @return the section the filter belongs to
     */
    ReportSection value();
}
