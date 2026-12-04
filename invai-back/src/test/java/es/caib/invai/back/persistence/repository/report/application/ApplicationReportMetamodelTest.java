package es.caib.invai.back.persistence.repository.report.application;

import es.caib.invai.back.persistence.model.application.accessibility.AppAccessibilityEntity;
import es.caib.invai.back.persistence.model.application.core.ApplicationEntity;
import es.caib.invai.back.persistence.model.application.data.AppDataEntity;
import es.caib.invai.back.persistence.model.application.development.core.AppDevelopmentEntity;
import es.caib.invai.back.persistence.model.application.development.provider.AppProviderEntity;
import es.caib.invai.back.persistence.model.application.development.technology.AppTechnologyEntity;
import es.caib.invai.back.persistence.model.application.documentation.attachment.AppDocumentationAttachmentEntity;
import es.caib.invai.back.persistence.model.application.documentation.link.AppLinkEntity;
import es.caib.invai.back.persistence.model.application.integration.connection.AppIntegrationConnectionEntity;
import es.caib.invai.back.persistence.model.application.integration.core.AppIntegrationEntity;
import es.caib.invai.back.persistence.model.application.responsibleAuthorized.authorized.AppAuthorizedEntity;
import es.caib.invai.back.persistence.model.application.responsibleAuthorized.responsible.AppResponsibleEntity;
import es.caib.invai.back.persistence.model.application.responsibleAuthorized.type.AppAuthorizedTypeLinkEntity;
import es.caib.invai.back.persistence.model.application.security.core.AppSecurityEntity;
import es.caib.invai.back.persistence.model.application.security.ensClassification.AppEnsClassificationEntity;
import es.caib.invai.back.persistence.model.application.security.measure.AppSecurityMeasureEntity;
import es.caib.invai.back.persistence.model.application.security.risk.AppSecurityRiskEntity;
import es.caib.invai.back.persistence.model.application.security.role.AppRoleEntity;
import es.caib.invai.back.persistence.model.application.security.webContext.AppWebContextEntity;
import es.caib.invai.back.persistence.model.application.system_database.core.AppInformationSystemDbEntity;
import es.caib.invai.back.persistence.model.application.system_database.database.AppDatabaseEntity;
import es.caib.invai.back.persistence.model.application.system_database.system.AppSystemEntity;
import jakarta.persistence.Converter;
import jakarta.persistence.Embeddable;
import jakarta.persistence.Entity;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Root;
import org.hibernate.Session;
import org.hibernate.SessionFactory;
import org.hibernate.boot.MetadataSources;
import org.hibernate.boot.registry.StandardServiceRegistry;
import org.hibernate.boot.registry.StandardServiceRegistryBuilder;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.config.BeanDefinition;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.type.filter.AnnotationTypeFilter;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertNotNull;

/**
 * Checks the report against the real Hibernate metamodel of the entities (no database needed):
 * every attribute path the filters and the readers of the tabs use must exist. A wrong name would
 * otherwise only show when the report is first asked for in a running server.
 */
class ApplicationReportMetamodelTest {

    private static StandardServiceRegistry registry;
    private static SessionFactory sessionFactory;

    @BeforeAll
    static void boot() throws ClassNotFoundException {
        registry = new StandardServiceRegistryBuilder()
                .applySetting("hibernate.dialect", "org.hibernate.dialect.OracleDialect")
                .applySetting("hibernate.boot.allow_jdbc_metadata_access", "false")
                .applySetting("hibernate.temp.use_jdbc_metadata_defaults", "false")
                .build();
        MetadataSources sources = new MetadataSources(registry);
        ClassPathScanningCandidateComponentProvider scanner = new ClassPathScanningCandidateComponentProvider(false);
        scanner.addIncludeFilter(new AnnotationTypeFilter(Entity.class));
        scanner.addIncludeFilter(new AnnotationTypeFilter(MappedSuperclass.class));
        scanner.addIncludeFilter(new AnnotationTypeFilter(Embeddable.class));
        scanner.addIncludeFilter(new AnnotationTypeFilter(Converter.class));
        for (BeanDefinition definition : scanner.findCandidateComponents("es.caib.invai.back.persistence.model")) {
            sources.addAnnotatedClass(Class.forName(definition.getBeanClassName()));
        }
        sessionFactory = sources.buildMetadata().buildSessionFactory();
    }

    @AfterAll
    static void close() {
        if (sessionFactory != null) {
            sessionFactory.close();
        }
        if (registry != null) {
            StandardServiceRegistryBuilder.destroy(registry);
        }
    }

    /** A criteria with every filter of the report set. */
    private static ApplicationReportCriteria everyFilter() {
        ApplicationReportCriteria c = new ApplicationReportCriteria();
        c.setPrefix("p");
        c.setApplicationName("n");
        c.setCategoryIds(List.of(1L));
        c.setSystemTypeIds(List.of(1L));
        c.setFieldIds(List.of(1L));
        c.setCommissionIds(List.of(1L));
        c.setAdmUnitCodes(List.of("A"));
        c.setStatusIds(List.of(1L));
        c.setDescription("d");
        c.setResponsibleIds(List.of(1L));
        c.setDatabaseIds(List.of(1L));
        c.setServerIds(List.of(1L));
        c.setEnvironmentIds(List.of(1L));
        c.setQuickSearch("q");
        c.setQuickSearchAdmUnitCodes(List.of("A"));
        c.setResponsibleTypeIds(List.of(1L));
        c.setResponsibleSearch("r");
        c.setAuthorizedPersonIds(List.of(1L));
        c.setAuthorizedSearch("a");
        c.setSystemIds(List.of(1L));
        c.setSystemSearch("s");
        c.setDatabaseSearch("d");
        c.setHasDevelopment(true);
        c.setProviderSearch("p");
        c.setTechnologySearch("t");
        c.setIdentityProviderIds(List.of(1L));
        c.setEnsSubjectIds(List.of(1L));
        c.setPersonalDataProcessingIds(List.of(1L));
        c.setMeasureTypeIds(List.of(1L));
        c.setEnsRequirementIds(List.of(1L));
        c.setMeasureSearch("m");
        c.setRiskLevelIds(List.of(1L));
        c.setRiskFieldIds(List.of(1L));
        c.setRiskSearch("r");
        c.setSecurityRoleIds(List.of(1L));
        c.setSecurityRoleName("n");
        c.setSecurityRoleSystem("s");
        c.setSecurityRoleSearch("s");
        c.setWebContextIds(List.of(1L));
        c.setWebContextFieldIds(List.of(1L));
        c.setWebContextUrl("u");
        c.setWebContextSearch("w");
        c.setHasAccessibility(false);
        c.setHasData(true);
        c.setHasIntegration(false);
        c.setIntegrationExternalSystemIds(List.of(1L));
        c.setIntegrationTechnologyIds(List.of(1L));
        c.setDocumentSearch("d");
        c.setDocumentCategoryIds(List.of(1L));
        c.setDocumentSubcategoryIds(List.of(1L));
        c.setDocumentStatusIds(List.of(1L));
        c.setDocumentMimeTypeIds(List.of(1L));
        c.setLinkTitle("t");
        c.setLinkDescription("d");
        c.setLinkCategoryIds(List.of(1L));
        c.setLinkUrl("u");
        return c;
    }

    @Test
    void everyFilterOfTheReport_resolvesAgainstTheRealEntities() {
        try (Session session = sessionFactory.openSession()) {
            CriteriaBuilder cb = session.getCriteriaBuilder();
            CriteriaQuery<ApplicationEntity> query = cb.createQuery(ApplicationEntity.class);
            Root<ApplicationEntity> root = query.from(ApplicationEntity.class);
            query.select(root).where(ApplicationReportSpecification.filterByCriteria(everyFilter()).toPredicate(root, query, cb));

            assertNotNull(session.createQuery(query));
        }
    }

    /** The tab entities the adapter reads with one query each, and the path to the identifier it groups them by. */
    private static final Map<Class<?>, String> SECTION_PATHS = Map.ofEntries(
            Map.entry(AppResponsibleEntity.class, "appResponsibleAuthorized.application.id"),
            Map.entry(AppAuthorizedEntity.class, "appResponsibleAuthorized.application.id"),
            Map.entry(AppAuthorizedTypeLinkEntity.class, "appAuthorized.appResponsibleAuthorized.application.id"),
            Map.entry(AppInformationSystemDbEntity.class, "application.id"),
            Map.entry(AppSystemEntity.class, "informationSystemDb.application.id"),
            Map.entry(AppDatabaseEntity.class, "informationSystemDb.application.id"),
            Map.entry(AppDevelopmentEntity.class, "application.id"),
            Map.entry(AppProviderEntity.class, "appDevelopment.application.id"),
            Map.entry(AppTechnologyEntity.class, "appDevelopment.application.id"),
            Map.entry(AppSecurityEntity.class, "application.id"),
            Map.entry(AppEnsClassificationEntity.class, "appSecurity.application.id"),
            Map.entry(AppSecurityMeasureEntity.class, "appSecurity.application.id"),
            Map.entry(AppSecurityRiskEntity.class, "appSecurity.application.id"),
            Map.entry(AppRoleEntity.class, "appSecurity.application.id"),
            Map.entry(AppWebContextEntity.class, "appSecurity.application.id"),
            Map.entry(AppAccessibilityEntity.class, "application.id"),
            Map.entry(AppDataEntity.class, "application.id"),
            Map.entry(AppIntegrationEntity.class, "application.id"),
            Map.entry(AppIntegrationConnectionEntity.class, "appIntegration.application.id"),
            Map.entry(AppDocumentationAttachmentEntity.class, "application.id"),
            Map.entry(AppLinkEntity.class, "application.id"));

    @Test
    void everySectionTheAdapterReads_hasItsApplicationPathAndItsSoftDeleteColumn() {
        try (Session session = sessionFactory.openSession()) {
            CriteriaBuilder cb = session.getCriteriaBuilder();
            SECTION_PATHS.forEach((type, applicationIdPath) -> {
                CriteriaQuery<?> query = cb.createQuery(type);
                Root<?> root = query.from(type);
                Path<Object> path = null;
                for (String attribute : applicationIdPath.split("\\.")) {
                    path = path == null ? root.get(attribute) : path.get(attribute);
                }
                query.where(path.in(List.of(1L)), cb.isNull(root.get("deletedAt")));
                assertNotNull(session.createQuery(query), type.getSimpleName());
            });
        }
    }
}
