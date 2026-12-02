package es.caib.invai.back.ejb.report.application;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.fasterxml.jackson.databind.json.JsonMapper;
import es.caib.invai.back.exception.BusinessRuleException;
import es.caib.invai.back.interna.report.application.DTO.ApplicationReportColumnOutputDTO;
import es.caib.invai.back.interna.report.application.DTO.ApplicationReportOutputDTO;
import es.caib.invai.back.service.model.report.application.ReportSection;
import es.caib.invai.back.utils.Constants;
import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.MessageSource;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.Writer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Writes the rows of the applications report as CSV: UTF-8 with a byte order mark and {@code ;} as
 * separator, which is what Excel expects. Each column is read from the row by a path of attributes
 * (for example {@code development.environment.name}); a list is written in one cell, its items
 * separated by {@code " | "} and the fields of each item by {@code " - "}. The names of the
 * lookups are written in the language of the request, and a text a spreadsheet could take for a
 * formula is neutralized with a leading apostrophe.
 *
 * @since 1.0.8
 */
@Component
public class ApplicationReportCsvWriter {

    private static final String SEPARATOR = ";";
    private static final String LINE_END = "\r\n";
    private static final String ITEM_SEPARATOR = " | ";
    private static final String FIELD_SEPARATOR = " - ";
    private static final Pattern MIDNIGHT = Pattern.compile("^(\\d{4}-\\d{2}-\\d{2})T00:00(:00)?(\\.0+)?$");

    private static final JsonMapper MAPPER = JsonMapper.builder()
            .findAndAddModules()
            .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
            .build();

    /**
     * A column: the section of the report it belongs to, the key of its header in the messages, and where in the row its value is. For a
     * list column {@code list} is the attribute holding the list and {@code paths} are the fields
     * read from each item; for the others {@code list} is {@code null} and the only path is read
     * from the row.
     */
    private record Column(ReportSection section, String key, String list, List<String> paths) {
        static Column scalar(ReportSection section, String key, String path) {
            return new Column(section, key, null, List.of(path));
        }

        static Column list(ReportSection section, String key, String list, String... paths) {
            return new Column(section, key, list, List.of(paths));
        }
    }

    /**
     * Lists that a page of the report gives whole, with all the fields of the documentation tab, although the export
     * writes only some of them (the title and the extension of a document, the title and the URL of a link): the
     * front shows the category, the status or the version of each one.
     */
    private static final Set<String> LISTS_WHOLE_IN_PAGE = Set.of("documents", "links");

    private static final List<Column> COLUMNS = List.of(
            Column.scalar(ReportSection.APPLICATION, "id", "id"),
            Column.scalar(ReportSection.APPLICATION, "code", "code"),
            Column.scalar(ReportSection.APPLICATION, "prefix", "prefix"),
            Column.scalar(ReportSection.APPLICATION, "name", "name"),
            Column.scalar(ReportSection.APPLICATION, "description", "description"),
            Column.scalar(ReportSection.APPLICATION, "status", "status"),
            Column.scalar(ReportSection.APPLICATION, "expirationDate", "expirationDate"),
            Column.scalar(ReportSection.APPLICATION, "dir3Mismatch", "dir3Mismatch"),
            Column.scalar(ReportSection.APPLICATION, "category", "category.name"),
            Column.scalar(ReportSection.APPLICATION, "systemType", "systemType.name"),
            Column.scalar(ReportSection.APPLICATION, "field", "field.name"),
            Column.scalar(ReportSection.APPLICATION, "commission", "commission.name"),
            Column.scalar(ReportSection.APPLICATION, "admUnit", "admUnit.name"),
            Column.list(ReportSection.RESPONSIBLES, "responsibles", "responsibles", "responsibleType.name", "person.firstName", "person.lastName", "person.email", "jobTitle"),
            Column.list(ReportSection.RESPONSIBLES, "authorizeds", "authorizeds", "person.firstName", "person.lastName", "person.email", "authorizationTypes.name"),
            Column.scalar(ReportSection.SYSTEMS, "systemDatabaseObservation", "systemDatabase.observation"),
            Column.list(ReportSection.SYSTEMS, "systems", "systems", "system.server.name", "system.instance", "system.version"),
            Column.list(ReportSection.SYSTEMS, "databases", "databases", "database.service", "database.server.name", "database.server.environment.name"),
            Column.scalar(ReportSection.DEVELOPMENT, "developmentEnvironment", "development.environment.name"),
            Column.scalar(ReportSection.DEVELOPMENT, "developmentModality", "development.modality.name"),
            Column.scalar(ReportSection.DEVELOPMENT, "developmentCode", "development.code"),
            Column.scalar(ReportSection.DEVELOPMENT, "developmentStandardAdaption", "development.standardAdaption.name"),
            Column.scalar(ReportSection.DEVELOPMENT, "developmentRevisionDate", "development.revisionDate"),
            Column.scalar(ReportSection.DEVELOPMENT, "developmentObservation", "development.observation"),
            Column.list(ReportSection.DEVELOPMENT, "providers", "providers", "companyName", "role.name", "startDate", "expireDate"),
            Column.list(ReportSection.DEVELOPMENT, "technologies", "technologies", "layer.name", "technology.name", "version", "architecture"),
            Column.scalar(ReportSection.SECURITY, "securityObservation", "security.observation"),
            Column.list(ReportSection.SECURITY, "ensClassifications", "ensClassifications", "identityProvider.name", "ensSubject.name", "personalDataProcessing.name", "overallGrade.name", "approvalDate"),
            Column.list(ReportSection.SECURITY, "measures", "measures", "type.name", "ensRequirement.name", "description"),
            Column.list(ReportSection.SECURITY, "risks", "risks", "level.name", "field.name", "description"),
            Column.list(ReportSection.SECURITY, "roles", "roles", "securityRole.name", "securityRole.system", "validationStatus"),
            Column.list(ReportSection.SECURITY, "webContexts", "webContexts", "webContext.name", "field.name", "url", "validated"),
            Column.scalar(ReportSection.ACCESSIBILITY, "accessibilityCompliance", "accessibility.compliance.name"),
            Column.scalar(ReportSection.ACCESSIBILITY, "accessibilitySegment", "accessibility.classificationSegment.name"),
            Column.scalar(ReportSection.ACCESSIBILITY, "accessibilityPublicUrl", "accessibility.publicUrl"),
            Column.scalar(ReportSection.ACCESSIBILITY, "accessibilityMobileApplication", "accessibility.mobileApplication"),
            Column.scalar(ReportSection.ACCESSIBILITY, "accessibilityMobileApplicationName", "accessibility.mobileApplicationName"),
            Column.scalar(ReportSection.ACCESSIBILITY, "accessibilityNonAccessibleContent", "accessibility.nonAccessibleContent"),
            Column.scalar(ReportSection.ACCESSIBILITY, "accessibilityObservations", "accessibility.observations"),
            Column.scalar(ReportSection.ACCESSIBILITY, "accessibilityExpireDate", "accessibility.expireDate"),
            Column.scalar(ReportSection.DATA, "dataObservation", "data.observation"),
            Column.scalar(ReportSection.DATA, "dataOpenDataUrl", "data.openDataUrl"),
            Column.scalar(ReportSection.DATA, "dataReuseUrl", "data.reuseUrl"),
            Column.scalar(ReportSection.INTEGRATION, "integrationObservation", "integration.observation"),
            Column.list(ReportSection.INTEGRATION, "connections", "connections", "externalSystem.name", "application.name", "technology.name", "username"),
            Column.list(ReportSection.DOCUMENTATION, "documents", "documents", "title", "mimeType.extension"),
            Column.list(ReportSection.DOCUMENTATION, "links", "links", "title", "url"));

    /** Source of the headers of the columns. */
    @Autowired
    private MessageSource messageSource;

    /**
     * Checks that every requested column exists.
     *
     * @param columns keys of the requested columns; {@code null} or empty means all of them
     * @throws BusinessRuleException if some key is not a column of the report
     */
    public void validateColumns(List<String> columns) {
        if (Objects.isNull(columns)) {
            return;
        }
        List<String> known = COLUMNS.stream().map(Column::key).toList();
        if (!known.containsAll(columns)) {
            throw new BusinessRuleException(Constants.ERR_REPORT_UNKNOWN_COLUMN);
        }
    }

    /**
     * Works out the columns to write: the requested ones, or every column of the sections the user can read when
     * none is requested.
     *
     * @param columns keys of the requested columns; {@code null} or empty means all the ones the user can read
     * @param allowed the sections the user can read
     * @return the keys of the columns to write, in the order of the report
     * @throws BusinessRuleException if some key is not a column of the report
     * @throws AccessDeniedException if some column belongs to a section the user can't read
     */
    public List<String> resolveColumns(List<String> columns, Set<ReportSection> allowed) {
        validateColumns(columns);
        if (Objects.isNull(columns) || columns.isEmpty()) {
            return COLUMNS.stream().filter(column -> allowed.contains(column.section())).map(Column::key).toList();
        }
        COLUMNS.stream().filter(column -> columns.contains(column.key()) && !allowed.contains(column.section())).findFirst().ifPresent(column -> {
            throw new AccessDeniedException("Access denied: the user can't export the report column " + column.key());
        });
        return COLUMNS.stream().map(Column::key).filter(columns::contains).toList();
    }

    /** The columns to write, in the order of the report: the requested ones, or all when none is requested. */
    private static List<Column> selected(List<String> columns) {
        if (Objects.isNull(columns) || columns.isEmpty()) {
            return COLUMNS;
        }
        return COLUMNS.stream().filter(column -> columns.contains(column.key())).toList();
    }

    /**
     * Writes the byte order mark and the header line.
     *
     * @param out     where to write
     * @param locale  language of the headers and of the names of the lookups
     * @param columns keys of the columns to write; {@code null} or empty means all of them
     * @throws IOException if writing fails
     */
    public void writeHeader(Writer out, Locale locale, List<String> columns) throws IOException {
        out.write('﻿');
        List<String> headers = new ArrayList<>();
        for (Column column : selected(columns)) {
            headers.add(header(column, locale));
        }
        writeLine(out, headers);
    }

    /**
     * Lists the columns of the CSV, in the order they are written.
     *
     * @param locale language of the headers
     * @return the key and the header of each column
     */
    public List<ApplicationReportColumnOutputDTO> getColumns(Locale locale) {
        return COLUMNS.stream().map(column -> new ApplicationReportColumnOutputDTO(column.key(), header(column, locale), column.section())).toList();
    }

    private String header(Column column, Locale locale) {
        return messageSource.getMessage("report.application.csv." + column.key(), null, column.key(), locale);
    }

    /**
     * Writes the line of a row.
     *
     * @param out     where to write
     * @param row     the row
     * @param locale  language of the names of the lookups
     * @param columns keys of the columns to write; {@code null} or empty means all of them
     * @throws IOException if writing fails
     */
    public void writeRow(Writer out, ApplicationReportOutputDTO row, Locale locale, List<String> columns) throws IOException {
        JsonNode node = MAPPER.valueToTree(row);
        boolean spanish = "es".equals(locale.getLanguage());
        List<String> cells = new ArrayList<>();
        for (Column column : selected(columns)) {
            cells.add(Objects.isNull(column.list()) ? text(node, column.paths().getFirst(), spanish) : list(node.path(column.list()), column.paths(), spanish));
        }
        writeLine(out, cells);
    }

    /**
     * Gives a row with only the fields that the given columns write, so that a page of the report carries the same
     * data as its export (except the documents and the links, which come whole): everything else is {@code null}, and a
     * list that no column reads is empty. The row is
     * copied, not changed. Next to a {@code name} that is kept goes its {@code nameEs}, as the language is chosen by
     * whoever reads it.
     *
     * @param row     the complete row
     * @param columns keys of the columns whose fields are kept; {@code null} or empty means all of them
     * @return the row with those fields
     */
    public ApplicationReportOutputDTO project(ApplicationReportOutputDTO row, List<String> columns) {
        JsonNode source = MAPPER.valueToTree(row);
        ObjectNode target = MAPPER.createObjectNode();
        for (Column column : COLUMNS) {
            if (Objects.nonNull(column.list()) && !target.has(column.list())) {
                target.putArray(column.list()); // a list nobody reads is empty, not missing
            }
        }
        for (Column column : selected(columns)) {
            if (Objects.isNull(column.list())) {
                copy(source, target, column.paths().getFirst().split("\\."), 0);
            } else {
                JsonNode items = source.path(column.list());
                if (LISTS_WHOLE_IN_PAGE.contains(column.list())) {
                    target.set(column.list(), items);
                    continue;
                }
                ArrayNode kept = (ArrayNode) target.get(column.list());
                for (int i = 0; i < items.size(); i++) {
                    ObjectNode item = kept.size() > i ? (ObjectNode) kept.get(i) : kept.addObject();
                    for (String path : column.paths()) {
                        copy(items.get(i), item, path.split("\\."), 0);
                    }
                }
            }
        }
        try {
            return MAPPER.treeToValue(target, ApplicationReportOutputDTO.class);
        } catch (IOException e) {
            throw new IllegalStateException("The row of the report could not be built", e);
        }
    }

    /** Copies into {@code target} the value at the path from {@code source}, keeping the shape of what is above it. */
    private static void copy(JsonNode source, ObjectNode target, String[] segments, int index) {
        String segment = segments[index];
        JsonNode value = source.path(segment);
        if (value.isMissingNode()) {
            return;
        }
        if (index == segments.length - 1 || value.isNull()) {
            target.set(segment, value);
            if ("name".equals(segment) && source.has("nameEs")) {
                target.set("nameEs", source.get("nameEs"));
            }
        } else if (value.isObject()) {
            ObjectNode inner = target.has(segment) && target.get(segment).isObject() ? (ObjectNode) target.get(segment) : target.putObject(segment);
            copy(value, inner, segments, index + 1);
        } else if (value.isArray()) {
            ArrayNode inner = target.has(segment) && target.get(segment).isArray() ? (ArrayNode) target.get(segment) : target.putArray(segment);
            for (int i = 0; i < value.size(); i++) {
                ObjectNode element = inner.size() > i ? (ObjectNode) inner.get(i) : inner.addObject();
                copy(value.get(i), element, segments, index + 1);
            }
        }
    }

    private static String list(JsonNode items, List<String> paths, boolean spanish) {
        if (!items.isArray()) {
            return "";
        }
        List<String> described = new ArrayList<>();
        for (JsonNode item : items) {
            List<String> fields = new ArrayList<>();
            for (String path : paths) {
                String value = text(item, path, spanish);
                if (StringUtils.isNotBlank(value)) {
                    fields.add(value);
                }
            }
            if (!fields.isEmpty()) {
                described.add(String.join(FIELD_SEPARATOR, fields));
            }
        }
        return String.join(ITEM_SEPARATOR, described);
    }

    /** Reads the text at a path, going through the elements of any list it meets on the way. */
    private static String text(JsonNode node, String path, boolean spanish) {
        JsonNode current = node;
        String[] segments = path.split("\\.");
        for (int i = 0; i < segments.length; i++) {
            if (current.isArray()) {
                String rest = String.join(".", java.util.Arrays.copyOfRange(segments, i, segments.length));
                List<String> values = new ArrayList<>();
                current.forEach(element -> {
                    String value = text(element, rest, spanish);
                    if (StringUtils.isNotBlank(value)) {
                        values.add(value);
                    }
                });
                return String.join(", ", values);
            }
            String segment = segments[i];
            JsonNode next = current.path(segment);
            if (spanish && i == segments.length - 1 && "name".equals(segment) && StringUtils.isNotBlank(current.path("nameEs").asText(null))) {
                next = current.path("nameEs");
            }
            current = next;
        }
        return format(current);
    }

    private static String format(JsonNode value) {
        if (value.isMissingNode() || value.isNull() || value.isContainerNode()) {
            return "";
        }
        if (value.isBoolean()) {
            return value.asBoolean() ? "Sí" : "No";
        }
        String text = value.asText();
        java.util.regex.Matcher midnight = MIDNIGHT.matcher(text);
        return midnight.matches() ? midnight.group(1) : text.replace('T', ' ');
    }

    private static void writeLine(Writer out, List<String> cells) throws IOException {
        List<String> escaped = new ArrayList<>();
        for (String cell : cells) {
            escaped.add(escape(cell));
        }
        out.write(String.join(SEPARATOR, escaped));
        out.write(LINE_END);
    }

    /** Neutralizes what a spreadsheet would take for a formula and quotes what needs it. */
    private static String escape(String cell) {
        String value = StringUtils.defaultString(cell);
        if (!value.isEmpty() && "=+-@\t\r".indexOf(value.charAt(0)) >= 0) {
            value = "'" + value;
        }
        if (value.contains(SEPARATOR) || value.contains("\"") || value.contains("\r") || value.contains("\n")) {
            value = "\"" + value.replace("\"", "\"\"") + "\"";
        }
        return value;
    }
}
