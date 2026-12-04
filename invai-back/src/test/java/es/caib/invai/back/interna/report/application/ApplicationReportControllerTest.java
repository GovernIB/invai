package es.caib.invai.back.interna.report.application;

import es.caib.invai.back.interna.report.application.DTO.ApplicationReportColumnOutputDTO;
import es.caib.invai.back.service.model.report.application.ReportSection;
import es.caib.invai.back.interna.report.application.DTO.ApplicationReportExportInputDTO;
import es.caib.invai.back.persistence.repository.report.application.ApplicationReportCriteria;
import es.caib.invai.back.service.facade.report.application.ApplicationReportService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import java.io.IOException;
import java.io.Writer;
import java.lang.reflect.Method;
import java.lang.reflect.Parameter;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.verify;

/** Unit tests for {@link ApplicationReportController}. */
@ExtendWith(MockitoExtension.class)
class ApplicationReportControllerTest {

    @Mock
    private ApplicationReportService service;

    private ApplicationReportController controller() {
        return new ApplicationReportController(service);
    }

    /** Makes the mocked service write a CSV into the target the controller gives it, as the real one does. */
    private void serviceWrites(String csv) throws IOException {
        doAnswer(invocation -> {
            ApplicationReportService.CsvTarget target = invocation.getArgument(3);
            try (Writer out = target.open()) {
                out.write(csv);
            }
            return null;
        }).when(service).exportCsv(any(), any(), any(), any(), any());
    }

    @Test
    void export_isAPostThatTakesTheFiltersFromTheBodyAndAllowsNone() throws NoSuchMethodException {
        Method export = ApplicationReportController.class.getMethod("export", ApplicationReportExportInputDTO.class, Pageable.class,
                jakarta.servlet.http.HttpServletResponse.class);

        PostMapping post = export.getAnnotation(PostMapping.class);
        assertNotNull(post);
        assertArrayEquals(new String[]{"/export"}, post.value());
        assertNull(export.getAnnotation(GetMapping.class));

        Parameter criteria = export.getParameters()[0];
        RequestBody body = criteria.getAnnotation(RequestBody.class);
        assertNotNull(body);
        assertEquals(false, body.required());
    }

    private static ApplicationReportExportInputDTO body(ApplicationReportCriteria filters, List<String> columns) {
        ApplicationReportExportInputDTO body = new ApplicationReportExportInputDTO();
        body.setFilters(filters);
        body.setColumns(columns);
        return body;
    }

    @Test
    void body_separatesTheFiltersFromTheColumns() throws Exception {
        String json = "{\"filters\": {\"statusIds\": [1, 2], \"technologySearch\": \"java\", \"hasData\": true, \"responsibleTypeIds\": [3]},"
                + " \"columns\": [\"id\", \"name\"]}";

        ApplicationReportExportInputDTO body = com.fasterxml.jackson.databind.json.JsonMapper.builder().build()
                .readValue(json, ApplicationReportExportInputDTO.class);
        ApplicationReportCriteria criteria = body.getFilters();

        assertEquals(List.of("id", "name"), body.getColumns());

        assertEquals(List.of(1L, 2L), criteria.getStatusIds());
        assertEquals("java", criteria.getTechnologySearch());
        assertEquals(Boolean.TRUE, criteria.getHasData());
        assertEquals(List.of(3L), criteria.getResponsibleTypeIds());
        assertNull(criteria.getHasIntegration());
    }

    /** Reads the body as the application does: unknown properties are ignored unless the class refuses them. */
    private static ApplicationReportExportInputDTO read(String json) throws Exception {
        return com.fasterxml.jackson.databind.json.JsonMapper.builder()
                .disable(com.fasterxml.jackson.databind.DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
                .build().readValue(json, ApplicationReportExportInputDTO.class);
    }

    @Test
    void body_aMisspelledFilterIsRefusedInsteadOfExportingEverything() {
        // the old singular name, a typo and a filter placed at the top level of the body
        assertThrows(com.fasterxml.jackson.databind.JsonMappingException.class, () -> read("{\"filters\": {\"statusId\": 1}}"));
        assertThrows(com.fasterxml.jackson.databind.JsonMappingException.class, () -> read("{\"filters\": {\"technologySerch\": \"java\"}}"));
        assertThrows(com.fasterxml.jackson.databind.JsonMappingException.class, () -> read("{\"statusIds\": [1]}"));
        assertThrows(com.fasterxml.jackson.databind.JsonMappingException.class, () -> read("{\"filter\": {}}"));
    }

    @Test
    void body_everyKnownPropertyIsStillAccepted() throws Exception {
        ApplicationReportExportInputDTO body = read("{\"filters\": {\"statusIds\": [1], \"incompleteApplicationIds\": [2]}, \"columns\": [\"id\"]}");

        assertEquals(List.of(1L), body.getFilters().getStatusIds());
        assertEquals(List.of("id"), body.getColumns());
    }

    @Test
    void getColumns_isAGetThatReturnsTheColumnsInTheLanguageOfTheRequest() throws NoSuchMethodException {
        GetMapping get = ApplicationReportController.class.getMethod("getColumns").getAnnotation(GetMapping.class);
        assertArrayEquals(new String[]{"/columns"}, get.value());

        List<ApplicationReportColumnOutputDTO> columns = List.of(new ApplicationReportColumnOutputDTO("id", "Id", ReportSection.APPLICATION));
        org.mockito.Mockito.when(service.getColumns(any(Locale.class))).thenReturn(columns);

        assertSame(columns, controller().getColumns().getBody());
    }

    @Test
    void body_eachPartIsOptional() throws Exception {
        com.fasterxml.jackson.databind.json.JsonMapper mapper = com.fasterxml.jackson.databind.json.JsonMapper.builder().build();

        ApplicationReportExportInputDTO onlyColumns = mapper.readValue("{\"columns\": [\"id\"]}", ApplicationReportExportInputDTO.class);
        ApplicationReportExportInputDTO empty = mapper.readValue("{}", ApplicationReportExportInputDTO.class);

        assertNull(onlyColumns.getFilters());
        assertEquals(List.of("id"), onlyColumns.getColumns());
        assertNull(empty.getFilters());
        assertNull(empty.getColumns());
    }

    @Test
    void export_theCsvGoesToTheResponseAsAnAttachmentInUtf8() throws IOException {
        serviceWrites("﻿id;code\r\n1;APP-001\r\n");
        MockHttpServletResponse response = new MockHttpServletResponse();

        controller().export(body(new ApplicationReportCriteria(), null), PageRequest.of(0, 20, Sort.by("id")), response);

        assertTrue(response.getContentType().startsWith("text/csv"));
        assertEquals("UTF-8", response.getCharacterEncoding());
        assertTrue(response.getHeader("Content-Disposition").contains("attachment"));
        assertTrue(response.getHeader("Content-Disposition").contains("informe-aplicacions.csv"));
        assertEquals("﻿id;code\r\n1;APP-001\r\n", response.getContentAsString(StandardCharsets.UTF_8));
    }

    @Test
    void export_passesTheFiltersAndTheSortToTheService() throws IOException {
        serviceWrites("");
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setTechnologySearch("java");

        controller().export(body(criteria, null), PageRequest.of(0, 20, Sort.by("name")), new MockHttpServletResponse());

        ArgumentCaptor<Sort> sort = ArgumentCaptor.forClass(Sort.class);
        ArgumentCaptor<ApplicationReportCriteria> sent = ArgumentCaptor.forClass(ApplicationReportCriteria.class);
        verify(service).exportCsv(sent.capture(), any(), sort.capture(), any(), any(Locale.class));
        assertSame(criteria, sent.getValue());
        assertEquals(Sort.by("name"), sort.getValue());
    }

    @Test
    void export_theColumnsOfTheBodyGoToTheService() throws IOException {
        serviceWrites("");
        List<String> columns = List.of("id", "name");

        controller().export(body(new ApplicationReportCriteria(), columns), PageRequest.of(0, 20, Sort.by("id")), new MockHttpServletResponse());

        verify(service).exportCsv(any(), eq(columns), any(), any(), any(Locale.class));
    }

    @Test
    void export_aBodyWithoutColumnsWritesThemAll() throws IOException {
        serviceWrites("");

        controller().export(body(new ApplicationReportCriteria(), null), PageRequest.of(0, 20, Sort.by("id")), new MockHttpServletResponse());

        verify(service).exportCsv(any(), eq(null), any(), any(), any(Locale.class));
    }

    @Test
    void export_withoutBodyFiltersNothing() throws IOException {
        serviceWrites("");

        controller().export(null, PageRequest.of(0, 20, Sort.by("id")), new MockHttpServletResponse());

        verify(service).exportCsv(eq(null), eq(null), any(), any(), any(Locale.class));
    }

    @Test
    void export_theResponseIsNotStartedUntilTheServiceOpensTheTarget() throws IOException {
        // A refused request (the service throws before opening the target) must leave the response untouched
        doAnswer(invocation -> {
            throw new IllegalStateException("refused");
        }).when(service).exportCsv(any(), any(), any(), any(), any());
        MockHttpServletResponse response = new MockHttpServletResponse();

        try {
            controller().export(body(new ApplicationReportCriteria(), null), PageRequest.of(0, 20, Sort.by("id")), response);
        } catch (IllegalStateException expected) {
            // the error handler of the application answers it
        }

        assertNull(response.getContentType());
        assertNull(response.getHeader("Content-Disposition"));
    }
}
