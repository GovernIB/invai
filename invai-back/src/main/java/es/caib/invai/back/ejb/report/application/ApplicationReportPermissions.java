package es.caib.invai.back.ejb.report.application;

import es.caib.invai.back.persistence.repository.report.application.ApplicationReportCriteria;
import es.caib.invai.back.service.model.report.application.ReportFilter;
import es.caib.invai.back.service.model.report.application.ReportSection;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.StringUtils;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;
import org.springframework.util.ReflectionUtils;

import java.lang.reflect.Field;
import java.util.Arrays;
import java.util.Collection;
import java.util.EnumSet;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * What the logged-in user can do in the applications report, by the same rules as the tabs (see
 * {@link ReportSection}): which sections they can read, and that they use no filter of a section they can't. What a
 * row carries is decided by the columns of those sections, which the CSV writer knows.
 *
 * @since 1.0.8
 */
@Component
@Slf4j
public class ApplicationReportPermissions {

    /** Filters of the report with the section each one belongs to. */
    private static final Map<Field, ReportSection> FILTERS = Arrays.stream(ApplicationReportCriteria.class.getDeclaredFields())
            .filter(field -> field.isAnnotationPresent(ReportFilter.class))
            .peek(ReflectionUtils::makeAccessible)
            .collect(Collectors.toUnmodifiableMap(field -> field, field -> field.getAnnotation(ReportFilter.class).value()));

    /**
     * Gives the sections of the report the logged-in user can read.
     *
     * @return the sections
     */
    public Set<ReportSection> getAllowedSections() {
        EnumSet<ReportSection> allowed = EnumSet.noneOf(ReportSection.class);
        for (ReportSection section : ReportSection.values()) {
            if (section.isAllowed()) {
                allowed.add(section);
            }
        }
        return allowed;
    }

    /**
     * Checks that no filter in use belongs to a section the user can't read: used as a filter it would reveal what
     * the user can't see.
     *
     * @param criteria the filters
     * @param allowed  the sections the user can read
     * @throws AccessDeniedException if a filter of another section is in use
     */
    public void checkFilters(ApplicationReportCriteria criteria, Set<ReportSection> allowed) {
        FILTERS.forEach((field, section) -> {
            if (!allowed.contains(section) && isGiven(ReflectionUtils.getField(field, criteria))) {
                log.warn("Facade: The current user cannot use the report filter {}, of the section {}", field.getName(), section);
                throw new AccessDeniedException("Access denied: the user can't use the report filter " + field.getName());
            }
        });
    }

    /** A filter is in use when it has a value: not {@code null}, nor an empty list, nor a blank text. */
    private static boolean isGiven(Object value) {
        if (value instanceof Collection<?> collection) {
            return !collection.isEmpty();
        }
        if (value instanceof CharSequence text) {
            return StringUtils.isNotBlank(text);
        }
        return Objects.nonNull(value);
    }
}
