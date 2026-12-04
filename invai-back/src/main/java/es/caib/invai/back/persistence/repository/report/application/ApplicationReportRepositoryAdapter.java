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
import es.caib.invai.back.persistence.repository.application.core.ApplicationJPARepository;
import es.caib.invai.back.persistence.repository.application.documentation.attachment.AppDocumentationAttachmentVersionRepository;
import es.caib.invai.back.service.mapper.application.accessibility.AppAccessibilityMapper;
import es.caib.invai.back.service.mapper.application.core.ApplicationMapper;
import es.caib.invai.back.service.mapper.application.data.AppDataMapper;
import es.caib.invai.back.service.mapper.application.development.core.AppDevelopmentMapper;
import es.caib.invai.back.service.mapper.application.development.provider.AppProviderMapper;
import es.caib.invai.back.service.mapper.application.development.technology.AppTechnologyMapper;
import es.caib.invai.back.service.mapper.application.documentation.attachment.AppDocumentationAttachmentMapper;
import es.caib.invai.back.service.mapper.application.documentation.link.AppLinkMapper;
import es.caib.invai.back.service.mapper.application.integration.connection.AppIntegrationConnectionMapper;
import es.caib.invai.back.service.mapper.application.integration.core.AppIntegrationMapper;
import es.caib.invai.back.service.mapper.application.responsibleAuthorized.authorized.AppAuthorizedMapper;
import es.caib.invai.back.service.mapper.application.responsibleAuthorized.responsible.AppResponsibleMapper;
import es.caib.invai.back.service.mapper.application.security.core.AppSecurityMapper;
import es.caib.invai.back.service.mapper.application.security.ensClassification.AppEnsClassificationMapper;
import es.caib.invai.back.service.mapper.application.security.measure.AppSecurityMeasureMapper;
import es.caib.invai.back.service.mapper.application.security.risk.AppSecurityRiskMapper;
import es.caib.invai.back.service.mapper.application.security.role.AppRoleMapper;
import es.caib.invai.back.service.mapper.application.security.webContext.AppWebContextMapper;
import es.caib.invai.back.service.mapper.application.system_database.core.AppInformationSystemDbMapper;
import es.caib.invai.back.service.mapper.application.system_database.database.AppDatabaseMapper;
import es.caib.invai.back.service.mapper.application.system_database.system.AppSystemMapper;
import es.caib.invai.back.service.mapper.maintenance.responsible.authorizationType.AuthorizationTypeMapper;
import es.caib.invai.back.service.model.application.documentation.attachment.AppDocumentationAttachment;
import es.caib.invai.back.service.model.application.documentation.attachment.AppDocumentationAttachmentVersion;
import es.caib.invai.back.service.model.report.application.ApplicationReport;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Root;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;

/**
 * Infrastructure adapter of the {@link ApplicationReportRepository} port. It pages the
 * applications with the filters of the report and then reads the active records of every tab for
 * the applications of the page with one query per tab (Criteria API), so the cost does not grow
 * with the number of rows.
 *
 * @since 1.0.8
 */
@Repository
@Slf4j
public class ApplicationReportRepositoryAdapter implements ApplicationReportRepository {

    @PersistenceContext
    private EntityManager entityManager;

    @Autowired
    private ApplicationJPARepository applicationJPARepository;

    /** Gives the current file of each document, without its content. */
    @Autowired
    private AppDocumentationAttachmentVersionRepository appDocumentationAttachmentVersionRepository;

    // Mappers from the entities of each tab to their domain models
    @Autowired
    private ApplicationMapper applicationMapper;
    @Autowired
    private AppResponsibleMapper appResponsibleMapper;
    @Autowired
    private AppAuthorizedMapper appAuthorizedMapper;
    @Autowired
    private AuthorizationTypeMapper authorizationTypeMapper;
    @Autowired
    private AppInformationSystemDbMapper appInformationSystemDbMapper;
    @Autowired
    private AppSystemMapper appSystemMapper;
    @Autowired
    private AppDatabaseMapper appDatabaseMapper;
    @Autowired
    private AppDevelopmentMapper appDevelopmentMapper;
    @Autowired
    private AppProviderMapper appProviderMapper;
    @Autowired
    private AppTechnologyMapper appTechnologyMapper;
    @Autowired
    private AppSecurityMapper appSecurityMapper;
    @Autowired
    private AppEnsClassificationMapper appEnsClassificationMapper;
    @Autowired
    private AppSecurityMeasureMapper appSecurityMeasureMapper;
    @Autowired
    private AppSecurityRiskMapper appSecurityRiskMapper;
    @Autowired
    private AppRoleMapper appRoleMapper;
    @Autowired
    private AppWebContextMapper appWebContextMapper;
    @Autowired
    private AppAccessibilityMapper appAccessibilityMapper;
    @Autowired
    private AppDataMapper appDataMapper;
    @Autowired
    private AppIntegrationMapper appIntegrationMapper;
    @Autowired
    private AppIntegrationConnectionMapper appIntegrationConnectionMapper;
    @Autowired
    private AppDocumentationAttachmentMapper appDocumentationAttachmentMapper;
    @Autowired
    private AppLinkMapper appLinkMapper;

    /** {@inheritDoc} */
    @Override
    public Page<ApplicationReport> findAll(ApplicationReportCriteria criteria, Pageable pageable) {
        log.debug("Repository: Fetching a page of the applications report");
        try {
            Page<ApplicationEntity> applications = applicationJPARepository.findAll(ApplicationReportSpecification.filterByCriteria(criteria), pageable);
            List<Long> ids = applications.getContent().stream().map(ApplicationEntity::getId).toList();
            if (ids.isEmpty()) {
                return applications.map(application -> new ApplicationReport());
            }

            Map<Long, List<AppResponsibleEntity>> responsibles = group(AppResponsibleEntity.class, "appResponsibleAuthorized.application.id", ids,
                    e -> e.getAppResponsibleAuthorized().getApplication().getId());
            Map<Long, List<AppAuthorizedEntity>> authorizeds = group(AppAuthorizedEntity.class, "appResponsibleAuthorized.application.id", ids,
                    e -> e.getAppResponsibleAuthorized().getApplication().getId());
            Map<Long, List<AppAuthorizedTypeLinkEntity>> typeLinks = group(AppAuthorizedTypeLinkEntity.class,
                    "appAuthorized.appResponsibleAuthorized.application.id", ids, e -> e.getAppAuthorized().getId());
            Map<Long, List<AppInformationSystemDbEntity>> systemDatabases = group(AppInformationSystemDbEntity.class, "application.id", ids,
                    e -> e.getApplication().getId());
            Map<Long, List<AppSystemEntity>> systems = group(AppSystemEntity.class, "informationSystemDb.application.id", ids,
                    e -> e.getInformationSystemDb().getApplication().getId());
            Map<Long, List<AppDatabaseEntity>> databases = group(AppDatabaseEntity.class, "informationSystemDb.application.id", ids,
                    e -> e.getInformationSystemDb().getApplication().getId());
            Map<Long, List<AppDevelopmentEntity>> developments = group(AppDevelopmentEntity.class, "application.id", ids,
                    e -> e.getApplication().getId());
            Map<Long, List<AppProviderEntity>> providers = group(AppProviderEntity.class, "appDevelopment.application.id", ids,
                    e -> e.getAppDevelopment().getApplication().getId());
            Map<Long, List<AppTechnologyEntity>> technologies = group(AppTechnologyEntity.class, "appDevelopment.application.id", ids,
                    e -> e.getAppDevelopment().getApplication().getId());
            Map<Long, List<AppSecurityEntity>> securities = group(AppSecurityEntity.class, "application.id", ids,
                    e -> e.getApplication().getId());
            Map<Long, List<AppEnsClassificationEntity>> ensClassifications = group(AppEnsClassificationEntity.class, "appSecurity.application.id", ids,
                    e -> e.getAppSecurity().getApplication().getId());
            Map<Long, List<AppSecurityMeasureEntity>> measures = group(AppSecurityMeasureEntity.class, "appSecurity.application.id", ids,
                    e -> e.getAppSecurity().getApplication().getId());
            Map<Long, List<AppSecurityRiskEntity>> risks = group(AppSecurityRiskEntity.class, "appSecurity.application.id", ids,
                    e -> e.getAppSecurity().getApplication().getId());
            Map<Long, List<AppRoleEntity>> roles = group(AppRoleEntity.class, "appSecurity.application.id", ids,
                    e -> e.getAppSecurity().getApplication().getId());
            Map<Long, List<AppWebContextEntity>> webContexts = group(AppWebContextEntity.class, "appSecurity.application.id", ids,
                    e -> e.getAppSecurity().getApplication().getId());
            Map<Long, List<AppAccessibilityEntity>> accessibilities = group(AppAccessibilityEntity.class, "application.id", ids,
                    e -> e.getApplication().getId());
            Map<Long, List<AppDataEntity>> data = group(AppDataEntity.class, "application.id", ids, e -> e.getApplication().getId());
            Map<Long, List<AppIntegrationEntity>> integrations = group(AppIntegrationEntity.class, "application.id", ids,
                    e -> e.getApplication().getId());
            Map<Long, List<AppIntegrationConnectionEntity>> connections = group(AppIntegrationConnectionEntity.class, "appIntegration.application.id", ids,
                    e -> e.getAppIntegration().getApplication().getId());
            Map<Long, List<AppDocumentationAttachmentEntity>> documents = group(AppDocumentationAttachmentEntity.class, "application.id", ids,
                    e -> e.getApplication().getId());
            Map<Long, List<AppLinkEntity>> links = group(AppLinkEntity.class, "application.id", ids, e -> e.getApplication().getId());
            List<Long> readableCategoryIds = Objects.isNull(criteria) ? null : criteria.getReadableCategoryIds();
            documents.replaceAll((applicationId, records) -> readable(records, readableCategoryIds, e -> e.getCategory().getId()));
            links.replaceAll((applicationId, records) -> readable(records, readableCategoryIds, e -> e.getCategory().getId()));

            List<Long> documentIds = documents.values().stream().flatMap(List::stream).map(AppDocumentationAttachmentEntity::getId).toList();
            Map<Long, AppDocumentationAttachmentVersion> currentVersions = documentIds.isEmpty()
                    ? Map.of()
                    : appDocumentationAttachmentVersionRepository.findCurrentByDocumentationAttachmentIds(documentIds);

            return applications.map(application -> {
                Long id = application.getId();
                ApplicationReport report = new ApplicationReport();
                report.setApplication(applicationMapper.toModel(application));
                report.setResponsibles(map(responsibles.get(id), appResponsibleMapper::toModel));
                report.setAuthorizeds(map(authorizeds.get(id), appAuthorizedMapper::toModel));
                for (AppAuthorizedEntity authorized : authorizeds.getOrDefault(id, List.of())) {
                    report.getAuthorizationTypesByAuthorizedId().put(authorized.getId(),
                            map(typeLinks.get(authorized.getId()), link -> authorizationTypeMapper.toModel(link.getAuthorizationType())));
                }
                report.setSystemDatabase(first(systemDatabases.get(id), appInformationSystemDbMapper::toModel));
                report.setSystems(map(systems.get(id), appSystemMapper::toModel));
                report.setDatabases(map(databases.get(id), appDatabaseMapper::toModel));
                report.setDevelopment(first(developments.get(id), appDevelopmentMapper::toModel));
                report.setProviders(map(providers.get(id), appProviderMapper::toModel));
                report.setTechnologies(map(technologies.get(id), appTechnologyMapper::toModel));
                report.setSecurity(first(securities.get(id), appSecurityMapper::toModel));
                report.setEnsClassifications(map(ensClassifications.get(id), appEnsClassificationMapper::toModel));
                report.setMeasures(map(measures.get(id), appSecurityMeasureMapper::toModel));
                report.setRisks(map(risks.get(id), appSecurityRiskMapper::toModel));
                report.setRoles(map(roles.get(id), appRoleMapper::toModel));
                report.setWebContexts(map(webContexts.get(id), appWebContextMapper::toModel));
                report.setAccessibility(first(accessibilities.get(id), appAccessibilityMapper::toModel));
                report.setData(first(data.get(id), appDataMapper::toModel));
                report.setIntegration(first(integrations.get(id), appIntegrationMapper::toModel));
                report.setConnections(map(connections.get(id), appIntegrationConnectionMapper::toModel));
                List<AppDocumentationAttachment> reportDocuments = map(documents.get(id), appDocumentationAttachmentMapper::toModel);
                reportDocuments.forEach(document -> document.setCurrentAttachment(currentVersions.get(document.getId())));
                report.setDocuments(reportDocuments);
                report.setLinks(map(links.get(id), appLinkMapper::toModel));
                return report;
            });
        } catch (DataAccessException e) {
            log.error("Repository error: the applications report could not be read", e);
            throw e;
        }
    }

    /**
     * Reads the active records (not logically deleted) of a tab for the given applications, with one
     * query, grouped by the key {@code keyOf} gives (the identifier of the application, or of the
     * record they hang from).
     *
     * @param type              the entity of the tab
     * @param applicationIdPath path, from the entity, to the identifier of its application
     * @param applicationIds    the applications
     * @param keyOf             gives the key a record is grouped under
     */
    private <E> Map<Long, List<E>> group(Class<E> type, String applicationIdPath, Collection<Long> applicationIds, Function<E, Long> keyOf) {
        CriteriaBuilder cb = entityManager.getCriteriaBuilder();
        CriteriaQuery<E> query = cb.createQuery(type);
        Root<E> root = query.from(type);
        Path<Object> path = null;
        for (String attribute : applicationIdPath.split("\\.")) {
            path = Objects.isNull(path) ? root.get(attribute) : path.get(attribute);
        }
        query.select(root)
                .where(path.in(applicationIds), cb.isNull(root.get("deletedAt")))
                .orderBy(cb.asc(root.get("id")));
        Map<Long, List<E>> grouped = new HashMap<>();
        for (E record : entityManager.createQuery(query).getResultList()) {
            grouped.computeIfAbsent(keyOf.apply(record), key -> new ArrayList<>()).add(record);
        }
        return grouped;
    }

    /** Keeps the records filed under a category the user can read; {@code null} means every category. */
    private static <E> List<E> readable(List<E> records, List<Long> readableCategoryIds, Function<E, Long> categoryOf) {
        return Objects.isNull(readableCategoryIds) ? records
                : records.stream().filter(record -> readableCategoryIds.contains(categoryOf.apply(record))).toList();
    }

    private static <E, M> List<M> map(List<E> entities, Function<E, M> mapper) {
        List<M> models = new ArrayList<>();
        if (Objects.nonNull(entities)) {
            entities.forEach(entity -> models.add(mapper.apply(entity)));
        }
        return models;
    }

    private static <E, M> M first(List<E> entities, Function<E, M> mapper) {
        return Objects.isNull(entities) || entities.isEmpty() ? null : mapper.apply(entities.get(0));
    }
}
