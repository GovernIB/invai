package es.caib.invai.back.service.mapper.report.application;

import es.caib.invai.back.interna.report.application.DTO.ApplicationReportOutputDTO;
import es.caib.invai.back.service.model.application.core.Application;
import es.caib.invai.back.service.model.application.development.core.AppDevelopment;
import es.caib.invai.back.service.model.application.development.technology.AppTechnology;
import es.caib.invai.back.service.model.application.documentation.link.AppLink;
import es.caib.invai.back.service.model.application.data.AppData;
import es.caib.invai.back.service.model.application.system_database.core.AppInformationSystemDb;
import es.caib.invai.back.service.model.catalog.status.StatusEnum;
import es.caib.invai.back.service.model.maintenance.general.category.Category;
import es.caib.invai.back.service.model.report.application.ApplicationReport;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Checks, with the real MapStruct mappers wired by Spring, that a report is turned into its row:
 * the application fields are flattened, each tab goes through the mapper of the tab, and a tab
 * with no record comes back empty.
 */
class ApplicationReportMapperTest {

    private static AnnotationConfigApplicationContext context;
    private static ApplicationReportMapper mapper;

    @BeforeAll
    static void boot() {
        context = new AnnotationConfigApplicationContext("es.caib.invai.back.service.mapper");
        mapper = context.getBean(ApplicationReportMapper.class);
    }

    @AfterAll
    static void close() {
        context.close();
    }

    @Test
    void theApplicationIsFlattenedIntoTheRow() {
        Application application = new Application();
        application.setId(7L);
        application.setCode("APP-007");
        application.setPrefix("ADIS");
        application.setName("Name");
        application.setDescription("Description");
        application.setStatus(StatusEnum.ACTIVE);
        application.setExpirationDate(LocalDateTime.of(2027, 3, 1, 0, 0));
        application.setDir3Mismatch(true);
        Category category = new Category();
        category.setId(2L);
        category.setName("Finances");
        application.setCategory(category);
        ApplicationReport report = new ApplicationReport();
        report.setApplication(application);

        ApplicationReportOutputDTO row = mapper.toResponse(report);

        assertEquals(7L, row.getId());
        assertEquals("APP-007", row.getCode());
        assertEquals("ADIS", row.getPrefix());
        assertEquals("Name", row.getName());
        assertEquals("Description", row.getDescription());
        assertEquals(StatusEnum.ACTIVE, row.getStatus());
        assertEquals(java.time.LocalDate.of(2027, 3, 1), row.getExpirationDate());
        assertTrue(row.isDir3Mismatch());
        assertEquals("Finances", row.getCategory().getName());
        assertNull(row.getAdmUnit());
    }

    @Test
    void eachTabGoesThroughItsOwnMapper() {
        Application application = new Application();
        application.setId(7L);
        ApplicationReport report = new ApplicationReport();
        report.setApplication(application);

        AppTechnology technology = new AppTechnology();
        technology.setId(1L);
        technology.setVersion("21");
        report.setTechnologies(List.of(technology));

        AppLink link = new AppLink();
        link.setId(2L);
        link.setTitle("Manual");
        link.setUrl("https://example.org");
        report.setLinks(List.of(link));

        AppDevelopment development = new AppDevelopment();
        development.setId(3L);
        development.setCode("DEV-1");
        report.setDevelopment(development);

        AppData data = new AppData();
        data.setId(4L);
        data.setObservation("An observation");
        report.setData(data);

        AppInformationSystemDb systemDatabase = new AppInformationSystemDb();
        systemDatabase.setId(5L);
        systemDatabase.setObservation("Systems");
        report.setSystemDatabase(systemDatabase);

        ApplicationReportOutputDTO row = mapper.toResponse(report);

        assertEquals("21", row.getTechnologies().get(0).getVersion());
        assertEquals("Manual", row.getLinks().get(0).getTitle());
        assertEquals("https://example.org", row.getLinks().get(0).getUrl());
        assertEquals("DEV-1", row.getDevelopment().getCode());
        assertEquals("An observation", row.getData().getObservation());
        assertEquals("Systems", row.getSystemDatabase().getObservation());
    }

    @Test
    void aTabWithoutRecordsIsEmpty() {
        Application application = new Application();
        application.setId(7L);
        ApplicationReport report = new ApplicationReport();
        report.setApplication(application);

        ApplicationReportOutputDTO row = mapper.toResponse(report);

        assertNotNull(row.getResponsibles());
        assertTrue(row.getResponsibles().isEmpty());
        assertTrue(row.getTechnologies().isEmpty());
        assertTrue(row.getDocuments().isEmpty());
        assertNull(row.getDevelopment());
        assertNull(row.getAccessibility());
        assertNull(row.getData());
    }
}
