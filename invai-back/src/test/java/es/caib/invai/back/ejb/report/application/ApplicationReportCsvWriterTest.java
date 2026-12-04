package es.caib.invai.back.ejb.report.application;

import es.caib.invai.back.exception.BusinessRuleException;
import es.caib.invai.back.interna.report.application.DTO.ApplicationReportColumnOutputDTO;
import es.caib.invai.back.interna.application.development.technology.DTO.AppTechnologyOutputDTO;
import es.caib.invai.back.interna.maintenance.development.layer.DTO.LayerOutputDTO;
import es.caib.invai.back.interna.maintenance.development.technology.DTO.TechnologyOutputDTO;
import es.caib.invai.back.interna.maintenance.general.category.DTO.CategoryOutputDTO;
import es.caib.invai.back.interna.application.documentation.attachment.DTO.AppDocumentationAttachmentSimpleOutputDTO;
import es.caib.invai.back.interna.application.documentation.link.DTO.AppDocumentationLinkOutputDTO;
import es.caib.invai.back.interna.catalog.mimeType.DTO.MimeTypeOutputDTO;
import es.caib.invai.back.interna.report.application.DTO.ApplicationReportOutputDTO;
import es.caib.invai.back.service.model.report.application.ReportSection;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.support.StaticMessageSource;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.io.StringWriter;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Unit tests for {@link ApplicationReportCsvWriter}. */
class ApplicationReportCsvWriterTest {

    private static final Locale ES = Locale.forLanguageTag("es");
    private static final Locale CA = Locale.forLanguageTag("ca");

    private ApplicationReportCsvWriter writer;

    @BeforeEach
    void setUp() {
        StaticMessageSource messages = new StaticMessageSource();
        messages.addMessage("report.application.csv.code", ES, "Código");
        messages.addMessage("report.application.csv.code", CA, "Codi");
        writer = new ApplicationReportCsvWriter();
        ReflectionTestUtils.setField(writer, "messageSource", messages);
    }

    private String header(Locale locale) throws IOException {
        StringWriter out = new StringWriter();
        writer.writeHeader(out, locale, null);
        return out.toString();
    }

    private String[] row(ApplicationReportOutputDTO dto, Locale locale) throws IOException {
        StringWriter out = new StringWriter();
        writer.writeRow(out, dto, locale, null);
        return out.toString().split(";", -1);
    }

    @Test
    void header_startsWithTheByteOrderMarkAndIsInTheLanguageOfTheRequest() throws IOException {
        assertTrue(header(ES).startsWith("﻿id;Código;"));
        assertTrue(header(CA).startsWith("﻿id;Codi;"));
        assertTrue(header(ES).endsWith("\r\n"));
    }

    @Test
    void header_aColumnWithoutMessageUsesItsKey() throws IOException {
        assertTrue(header(ES).contains(";prefix;"));
    }

    @Test
    void row_writesTheScalarsAndFormatsDatesAndBooleans() throws IOException {
        ApplicationReportOutputDTO dto = new ApplicationReportOutputDTO();
        dto.setId(7L);
        dto.setCode("APP-007");
        dto.setExpirationDate(LocalDate.of(2027, 3, 1));
        dto.setDir3Mismatch(true);

        String[] cells = row(dto, ES);

        assertEquals("7", cells[0]);
        assertEquals("APP-007", cells[1]);
        assertEquals("2027-03-01", cells[6]);
        assertEquals("Sí", cells[7]);
    }

    @Test
    void row_theNameOfALookupFollowsTheLanguage() throws IOException {
        ApplicationReportOutputDTO dto = new ApplicationReportOutputDTO();
        dto.setCategory(new CategoryOutputDTO(1L, "Finances", "Finanzas", null));

        assertEquals("Finanzas", row(dto, ES)[8]);
        assertEquals("Finances", row(dto, CA)[8]);
    }

    @Test
    void row_aListGoesInOneCellItemsSeparatedByAPipe() throws IOException {
        ApplicationReportOutputDTO dto = new ApplicationReportOutputDTO();
        dto.setTechnologies(List.of(
                AppTechnologyOutputDTO.builder()
                        .layer(new LayerOutputDTO(1L, "Backend", null))
                        .technology(new TechnologyOutputDTO(1L, "Java", null, null))
                        .version("21").build(),
                AppTechnologyOutputDTO.builder()
                        .layer(new LayerOutputDTO(2L, "Frontend", null))
                        .technology(new TechnologyOutputDTO(2L, "Angular", null, null))
                        .version("18").build()));

        assertTrue(rowLine(dto).contains(";Backend - Java - 21 | Frontend - Angular - 18;"));
    }

    @Test
    void row_aCellWithTheSeparatorQuotesOrLineBreaksIsQuoted() throws IOException {
        ApplicationReportOutputDTO dto = new ApplicationReportOutputDTO();
        dto.setDescription("one; \"two\"\nthree");

        StringWriter out = new StringWriter();
        writer.writeRow(out, dto, ES, null);

        assertTrue(out.toString().contains(";\"one; \"\"two\"\"\nthree\";"));
    }

    @Test
    void row_aTextThatLooksLikeAFormulaIsNeutralized() throws IOException {
        ApplicationReportOutputDTO dto = new ApplicationReportOutputDTO();
        dto.setName("=HYPERLINK(\"http://x\")");
        dto.setPrefix("+34");
        dto.setCode("@SUM(1)");

        String line = rowLine(dto);

        assertTrue(line.contains(";'@SUM(1);"));
        assertTrue(line.contains(";'+34;"));
        assertTrue(line.contains(";\"'=HYPERLINK(\"\"http://x\"\")\";"));
    }

    @Test
    void row_aMissingTabIsAnEmptyCell() throws IOException {
        String[] cells = row(new ApplicationReportOutputDTO(), ES);

        assertEquals("", cells[1]);
        assertEquals("", cells[18]); // development.environment.name
    }

    @Test
    void columns_onlyTheRequestedOnesAreWrittenInTheOrderOfTheReport() throws IOException {
        ApplicationReportOutputDTO dto = new ApplicationReportOutputDTO();
        dto.setId(7L);
        dto.setCode("APP-007");
        dto.setName("Name");
        List<String> columns = List.of("name", "id");

        StringWriter header = new StringWriter();
        writer.writeHeader(header, ES, columns);
        StringWriter row = new StringWriter();
        writer.writeRow(row, dto, ES, columns);

        assertEquals("﻿id;name\r\n", header.toString());
        assertEquals("7;Name\r\n", row.toString());
    }

    @Test
    void columns_withoutThemEveryColumnIsWritten() throws IOException {
        StringWriter none = new StringWriter();
        writer.writeHeader(none, ES, null);
        StringWriter empty = new StringWriter();
        writer.writeHeader(empty, ES, List.of());

        assertEquals(header(ES), none.toString());
        assertEquals(header(ES), empty.toString());
    }

    @Test
    void validateColumns_aUnknownKeyIsRefusedAndNoneOrKnownOnesPass() {
        writer.validateColumns(null);
        writer.validateColumns(List.of());
        writer.validateColumns(List.of("id", "links"));

        assertThrows(BusinessRuleException.class, () -> writer.validateColumns(List.of("id", "nope")));
    }

    @Test
    void row_documentsGiveTheTitleAndTheExtensionAndLinksTheTitleAndTheUrl() throws IOException {
        AppDocumentationAttachmentSimpleOutputDTO document = new AppDocumentationAttachmentSimpleOutputDTO();
        document.setTitle("Manual");
        document.setMimeType(new MimeTypeOutputDTO(1L, "pdf", "application/pdf", "PDF"));
        document.setVersionLabel("v2");
        AppDocumentationLinkOutputDTO link = new AppDocumentationLinkOutputDTO();
        link.setTitle("Portal");
        link.setUrl("https://portal.example");
        ApplicationReportOutputDTO dto = new ApplicationReportOutputDTO();
        dto.setDocuments(List.of(document));
        dto.setLinks(List.of(link));
        StringWriter out = new StringWriter();

        writer.writeRow(out, dto, ES, List.of("documents", "links"));

        assertEquals("Manual - pdf;Portal - https://portal.example\r\n", out.toString());
    }

    private static ApplicationReportOutputDTO richRow() {
        ApplicationReportOutputDTO row = new ApplicationReportOutputDTO();
        row.setId(7L);
        row.setCode("APP-007");
        row.setName("Application");
        row.setDir3Mismatch(true);
        row.setCategory(new CategoryOutputDTO(1L, "Finances", "Finanzas", null));
        row.setTechnologies(List.of(
                AppTechnologyOutputDTO.builder().id(10L)
                        .layer(new LayerOutputDTO(1L, "Backend", null))
                        .technology(new TechnologyOutputDTO(1L, "Java", null, null))
                        .version("21").architecture("hexagonal").build(),
                AppTechnologyOutputDTO.builder().id(11L)
                        .layer(new LayerOutputDTO(2L, "Frontend", null))
                        .technology(new TechnologyOutputDTO(2L, "Angular", null, null))
                        .version("18").build()));
        return row;
    }

    @Test
    void project_keepsOnlyTheFieldsOfTheGivenColumns() {
        ApplicationReportOutputDTO projected = writer.project(richRow(), List.of("id", "category"));

        assertEquals(7L, projected.getId());
        assertEquals("Finances", projected.getCategory().getName());
        assertNull(projected.getCode());
        assertNull(projected.getName());
        assertFalse(projected.isDir3Mismatch());
    }

    @Test
    void project_aNameKeepsItsSpanishNameToo() {
        ApplicationReportOutputDTO projected = writer.project(richRow(), List.of("category"));

        assertEquals("Finanzas", projected.getCategory().getNameEs());
        assertNull(projected.getCategory().getId()); // only the name is a column
    }

    @Test
    void project_aListKeepsEveryItemWithOnlyTheFieldsOfItsColumn() {
        ApplicationReportOutputDTO projected = writer.project(richRow(), List.of("technologies"));

        assertEquals(2, projected.getTechnologies().size());
        AppTechnologyOutputDTO first = projected.getTechnologies().get(0);
        assertEquals("Backend", first.getLayer().getName());
        assertEquals("Java", first.getTechnology().getName());
        assertEquals("21", first.getVersion());
        assertEquals("hexagonal", first.getArchitecture());
        assertNull(first.getId());
        assertEquals("Angular", projected.getTechnologies().get(1).getTechnology().getName());
    }

    @Test
    void project_documentsAndLinksComeWholeEvenThoughTheExportWritesOnlySomeOfTheirFields() {
        AppDocumentationAttachmentSimpleOutputDTO document = new AppDocumentationAttachmentSimpleOutputDTO();
        document.setId(5L);
        document.setTitle("Manual");
        document.setMimeType(new MimeTypeOutputDTO(1L, "pdf", "application/pdf", "PDF"));
        document.setVersionLabel("v2");
        document.setCurrentAttachmentId(9L);
        AppDocumentationLinkOutputDTO link = new AppDocumentationLinkOutputDTO();
        link.setId(6L);
        link.setTitle("Portal");
        link.setDescription("Main portal");
        link.setUrl("https://portal.example");
        ApplicationReportOutputDTO row = richRow();
        row.setDocuments(List.of(document));
        row.setLinks(List.of(link));

        ApplicationReportOutputDTO projected = writer.project(row, List.of("id", "documents", "links"));

        assertEquals(5L, projected.getDocuments().get(0).getId());
        assertEquals("v2", projected.getDocuments().get(0).getVersionLabel());
        assertEquals(9L, projected.getDocuments().get(0).getCurrentAttachmentId());
        assertEquals("pdf", projected.getDocuments().get(0).getMimeType().getExtension());
        assertEquals("application/pdf", projected.getDocuments().get(0).getMimeType().getMimeType());
        assertEquals(6L, projected.getLinks().get(0).getId());
        assertEquals("Main portal", projected.getLinks().get(0).getDescription());
        assertNull(projected.getCode());
    }

    @Test
    void project_theDocumentsOfAColumnTheUserCannotReadAreNotKept() {
        AppDocumentationAttachmentSimpleOutputDTO document = new AppDocumentationAttachmentSimpleOutputDTO();
        document.setTitle("Manual");
        ApplicationReportOutputDTO row = richRow();
        row.setDocuments(List.of(document));

        ApplicationReportOutputDTO projected = writer.project(row, List.of("id"));

        assertTrue(projected.getDocuments().isEmpty());
    }

    @Test
    void project_aListThatNoColumnReadsIsEmptyNotMissing() {
        ApplicationReportOutputDTO projected = writer.project(richRow(), List.of("id"));

        assertTrue(projected.getTechnologies().isEmpty());
        assertTrue(projected.getResponsibles().isEmpty());
        assertTrue(projected.getLinks().isEmpty());
    }

    @Test
    void project_doesNotChangeTheRowItIsGiven() {
        ApplicationReportOutputDTO row = richRow();

        writer.project(row, List.of("id"));

        assertEquals("APP-007", row.getCode());
        assertEquals(2, row.getTechnologies().size());
    }

    @Test
    void project_noColumnsGivenKeepsTheFieldsOfEveryColumn() {
        ApplicationReportOutputDTO projected = writer.project(richRow(), null);

        assertEquals("APP-007", projected.getCode());
        assertEquals("Finances", projected.getCategory().getName());
        assertEquals(2, projected.getTechnologies().size());
    }

    @Test
    void project_whatItKeepsIsWhatTheExportWrites() throws IOException {
        List<String> columns = List.of("id", "code", "category", "technologies");
        ApplicationReportOutputDTO row = richRow();
        StringWriter exported = new StringWriter();
        StringWriter paged = new StringWriter();

        writer.writeRow(exported, row, ES, columns);
        writer.writeRow(paged, writer.project(row, columns), ES, columns);

        assertEquals(exported.toString(), paged.toString());
    }

    @Test
    void project_theTypesOfEveryColumnCanBeBuiltAgain() {
        // the row is rebuilt from what the columns read, so every type along those paths needs a default constructor
        List<String> withoutConstructor = new ArrayList<>();
        collectWithoutConstructor(ApplicationReportOutputDTO.class, new HashSet<>(), withoutConstructor);

        assertTrue(withoutConstructor.isEmpty(), "without a default constructor: " + withoutConstructor);
    }

    private static void collectWithoutConstructor(Class<?> type, Set<Class<?>> seen, List<String> missing) {
        if (!type.getName().startsWith("es.caib.invai.back") || type.isEnum() || !seen.add(type)) {
            return;
        }
        try {
            type.getDeclaredConstructor();
        } catch (NoSuchMethodException e) {
            missing.add(type.getSimpleName());
        }
        for (java.lang.reflect.Field field : type.getDeclaredFields()) {
            collectWithoutConstructor(field.getType(), seen, missing);
            if (field.getGenericType() instanceof java.lang.reflect.ParameterizedType parameterized) {
                for (java.lang.reflect.Type argument : parameterized.getActualTypeArguments()) {
                    if (argument instanceof Class<?> argumentClass) {
                        collectWithoutConstructor(argumentClass, seen, missing);
                    }
                }
            }
        }
    }

    @Test
    void resolveColumns_noneRequested_isEveryColumnOfTheSectionsTheUserCanRead() {
        List<String> columns = writer.resolveColumns(null, EnumSet.of(ReportSection.APPLICATION, ReportSection.RESPONSIBLES));

        assertTrue(columns.containsAll(List.of("id", "name", "admUnit", "responsibles", "authorizeds")));
        assertFalse(columns.contains("systems"));
        assertFalse(columns.contains("documents"));
        assertEquals(columns, writer.resolveColumns(List.of(), EnumSet.of(ReportSection.APPLICATION, ReportSection.RESPONSIBLES)));
    }

    @Test
    void resolveColumns_requested_keepsTheOrderOfTheReport() {
        List<String> columns = writer.resolveColumns(List.of("name", "id"), EnumSet.allOf(ReportSection.class));

        assertEquals(List.of("id", "name"), columns);
    }

    @Test
    void resolveColumns_aColumnOfASectionTheUserCannotReadIsRefused() {
        assertThrows(AccessDeniedException.class,
                () -> writer.resolveColumns(List.of("id", "systems"), EnumSet.of(ReportSection.APPLICATION)));
    }

    @Test
    void resolveColumns_aUnknownKeyIsRefusedAsBefore() {
        assertThrows(BusinessRuleException.class,
                () -> writer.resolveColumns(List.of("nope"), EnumSet.allOf(ReportSection.class)));
    }

    @Test
    void getColumns_everyColumnSaysItsSection() {
        List<ApplicationReportColumnOutputDTO> columns = writer.getColumns(ES);

        assertTrue(columns.stream().allMatch(column -> column.getSection() != null));
        assertEquals(ReportSection.APPLICATION, columns.stream().filter(column -> "id".equals(column.getKey())).findFirst().orElseThrow().getSection());
        assertEquals(ReportSection.DOCUMENTATION, columns.stream().filter(column -> "links".equals(column.getKey())).findFirst().orElseThrow().getSection());
    }

    @Test
    void getColumns_listsTheKeyAndTheHeaderOfEveryColumnInTheOrderOfTheCsv() throws IOException {
        List<ApplicationReportColumnOutputDTO> es = writer.getColumns(ES);
        List<ApplicationReportColumnOutputDTO> ca = writer.getColumns(CA);

        assertEquals("id", es.get(0).getKey());
        assertEquals("code", es.get(1).getKey());
        assertEquals("Código", es.get(1).getName());
        assertEquals("Codi", ca.get(1).getName());
        assertEquals("prefix", es.get(2).getName()); // no message: the key is the header
        // the keys are the ones the export accepts, and the headers are the ones it writes
        writer.validateColumns(es.stream().map(ApplicationReportColumnOutputDTO::getKey).toList());
        assertEquals(header(ES), "﻿" + String.join(";", es.stream().map(ApplicationReportColumnOutputDTO::getName).toList()) + "\r\n");
    }

    private String rowLine(ApplicationReportOutputDTO dto) throws IOException {
        StringWriter out = new StringWriter();
        writer.writeRow(out, dto, ES, null);
        return out.toString();
    }
}
