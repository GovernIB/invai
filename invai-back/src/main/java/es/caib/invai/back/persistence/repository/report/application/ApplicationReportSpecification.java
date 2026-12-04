package es.caib.invai.back.persistence.repository.report.application;

import es.caib.invai.back.persistence.model.application.accessibility.AppAccessibilityEntity;
import es.caib.invai.back.persistence.model.application.core.ApplicationEntity;
import es.caib.invai.back.persistence.model.application.data.AppDataEntity;
import es.caib.invai.back.persistence.model.application.development.core.AppDevelopmentEntity;
import es.caib.invai.back.persistence.model.application.development.provider.AppProviderEntity;
import es.caib.invai.back.persistence.model.application.development.technology.AppTechnologyEntity;
import es.caib.invai.back.persistence.model.application.documentation.attachment.AppDocumentationAttachmentEntity;
import es.caib.invai.back.persistence.model.application.documentation.attachment.AppDocumentationAttachmentVersionEntity;
import es.caib.invai.back.persistence.model.application.documentation.link.AppLinkEntity;
import es.caib.invai.back.persistence.model.application.integration.connection.AppIntegrationConnectionEntity;
import es.caib.invai.back.persistence.model.application.responsibleAuthorized.authorized.AppAuthorizedEntity;
import es.caib.invai.back.persistence.model.application.responsibleAuthorized.responsible.AppResponsibleEntity;
import es.caib.invai.back.persistence.model.application.security.ensClassification.AppEnsClassificationEntity;
import es.caib.invai.back.persistence.model.application.security.measure.AppSecurityMeasureEntity;
import es.caib.invai.back.persistence.model.application.security.risk.AppSecurityRiskEntity;
import es.caib.invai.back.persistence.model.application.security.role.AppRoleEntity;
import es.caib.invai.back.persistence.model.application.security.webContext.AppWebContextEntity;
import es.caib.invai.back.persistence.model.application.system_database.database.AppDatabaseEntity;
import es.caib.invai.back.persistence.model.application.system_database.system.AppSystemEntity;
import es.caib.invai.back.persistence.repository.application.core.ApplicationCriteria;
import es.caib.invai.back.persistence.repository.application.core.ApplicationSpecification;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.From;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.apache.commons.lang3.StringUtils;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

/**
 * Builds the {@link Specification} of the applications report: the text filters of the applications
 * list (see {@link ApplicationSpecification}), the filters by identifier of the application (each
 * one takes a list and matches any of its values) and the filters of the tabs. Every filter of a
 * tab is an {@code EXISTS} over the active records (not logically deleted) of the tab that belong
 * to the application, so the report keeps one row per application whatever number of records match.
 *
 * @since 1.0.8
 */
public final class ApplicationReportSpecification {

    private ApplicationReportSpecification() {
    }

    /**
     * Compiles the filters of the report.
     *
     * @param criteria the filters; {@code null} filters nothing
     * @return the specification over the applications
     */
    public static Specification<ApplicationEntity> filterByCriteria(ApplicationReportCriteria criteria) {
        if (Objects.isNull(criteria)) {
            return ApplicationSpecification.filterByCriteria(null);
        }
        return ApplicationSpecification.filterByCriteria(listFilters(criteria))
                .and((root, query, cb) -> cb.and(buildPredicates(criteria, root, query, cb).toArray(new Predicate[0])));
    }

    /**
     * The filters of the report that the applications list also has and that take a single value
     * (the texts, the incomplete flag and the quick search), so its specification is reused for them.
     */
    private static ApplicationCriteria listFilters(ApplicationReportCriteria c) {
        ApplicationCriteria list = new ApplicationCriteria();
        list.setPrefix(c.getPrefix());
        list.setApplicationName(c.getApplicationName());
        list.setDescription(c.getDescription());
        list.setIncomplete(c.getIncomplete());
        list.setIncompleteApplicationIds(c.getIncompleteApplicationIds());
        list.setQuickSearch(c.getQuickSearch());
        list.setQuickSearchAdmUnitCodes(c.getQuickSearchAdmUnitCodes());
        return list;
    }

    private static List<Predicate> buildPredicates(ApplicationReportCriteria c, Root<ApplicationEntity> app, CriteriaQuery<?> query, CriteriaBuilder cb) {
        List<Predicate> predicates = new ArrayList<>();

        // Aplicació
        inIfGiven(predicates, app.get("category").get("id"), c.getCategoryIds());
        inIfGiven(predicates, app.get("systemType").get("id"), c.getSystemTypeIds());
        inIfGiven(predicates, app.get("field").get("id"), c.getFieldIds());
        inIfGiven(predicates, app.get("csCommission").get("id"), c.getCommissionIds());
        if (Objects.nonNull(c.getCommissionApprovalDateFrom())) {
            predicates.add(cb.greaterThanOrEqualTo(app.get("csCommission").<LocalDate>get("approvalDate"), c.getCommissionApprovalDateFrom()));
        }
        if (Objects.nonNull(c.getCommissionApprovalDateTo())) {
            predicates.add(cb.lessThanOrEqualTo(app.get("csCommission").<LocalDate>get("approvalDate"), c.getCommissionApprovalDateTo()));
        }
        inIfGiven(predicates, app.get("admUnitCode"), c.getAdmUnitCodes());
        inIfGiven(predicates, app.get("status").get("id"), c.getStatusIds());
        if (given(c.getResponsibleIds())) {
            predicates.add(exists(query, cb, app, AppResponsibleEntity.class, "appResponsibleAuthorized.application.id", (r, extra) ->
                    in(extra, r, "person.id", c.getResponsibleIds())));
        }
        if (given(c.getDatabaseIds())) {
            predicates.add(exists(query, cb, app, AppDatabaseEntity.class, "informationSystemDb.application.id", (r, extra) ->
                    in(extra, r, "database.id", c.getDatabaseIds())));
        }
        if (given(c.getServerIds())) {
            predicates.add(inSystemOrDatabase(query, cb, app, "system.server.id", "database.server.id", c.getServerIds()));
        }
        if (given(c.getEnvironmentIds())) {
            predicates.add(inSystemOrDatabase(query, cb, app, "system.server.environment.id", "database.server.environment.id", c.getEnvironmentIds()));
        }

        // Responsables i autoritzats
        if (given(c.getResponsibleTypeIds()) || StringUtils.isNotBlank(c.getResponsibleSearch())) {
            predicates.add(exists(query, cb, app, AppResponsibleEntity.class, "appResponsibleAuthorized.application.id", (r, extra) -> {
                in(extra, r, "responsibleType.id", c.getResponsibleTypeIds());
                containsAny(cb, extra, c.getResponsibleSearch(), r.get("person").get("firstName"), r.get("person").get("lastName"), r.get("person").get("email"));
            }));
        }
        if (given(c.getAuthorizedPersonIds()) || StringUtils.isNotBlank(c.getAuthorizedSearch())) {
            predicates.add(exists(query, cb, app, AppAuthorizedEntity.class, "appResponsibleAuthorized.application.id", (r, extra) -> {
                in(extra, r, "person.id", c.getAuthorizedPersonIds());
                containsAny(cb, extra, c.getAuthorizedSearch(), r.get("person").get("firstName"), r.get("person").get("lastName"), r.get("person").get("email"));
            }));
        }

        // Sistemes i bases de dades
        if (given(c.getSystemIds()) || StringUtils.isNotBlank(c.getSystemSearch())) {
            predicates.add(exists(query, cb, app, AppSystemEntity.class, "informationSystemDb.application.id", (r, extra) -> {
                in(extra, r, "system.id", c.getSystemIds());
                containsAny(cb, extra, c.getSystemSearch(), r.get("system").get("server").get("name"), r.get("system").get("instance"), r.get("system").get("version"));
            }));
        }
        if (StringUtils.isNotBlank(c.getDatabaseSearch())) {
            predicates.add(exists(query, cb, app, AppDatabaseEntity.class, "informationSystemDb.application.id", (r, extra) ->
                    containsAny(cb, extra, c.getDatabaseSearch(), r.get("database").get("server").get("name"),
                            r.get("database").get("server").get("environment").get("name"), r.get("database").get("service"))));
        }

        // Desenvolupament
        if (Objects.nonNull(c.getHasDevelopment())) {
            Predicate ownData = exists(query, cb, app, AppDevelopmentEntity.class, "application.id", (r, extra) ->
                    extra.add(cb.or(isNotNull(cb, r, "environment", "modality", "code", "standardAdaption", "revisionDate", "observation"))));
            Predicate hasProvider = exists(query, cb, app, AppProviderEntity.class, "appDevelopment.application.id", (r, extra) -> { });
            Predicate hasTechnology = exists(query, cb, app, AppTechnologyEntity.class, "appDevelopment.application.id", (r, extra) -> { });
            predicates.add(flag(cb, c.getHasDevelopment(), cb.or(ownData, hasProvider, hasTechnology)));
        }
        if (StringUtils.isNotBlank(c.getProviderSearch())) {
            predicates.add(exists(query, cb, app, AppProviderEntity.class, "appDevelopment.application.id", (r, extra) ->
                    containsAny(cb, extra, c.getProviderSearch(), r.get("companyName"))));
        }
        if (StringUtils.isNotBlank(c.getTechnologySearch())) {
            predicates.add(exists(query, cb, app, AppTechnologyEntity.class, "appDevelopment.application.id", (r, extra) ->
                    containsAny(cb, extra, c.getTechnologySearch(), r.get("technology").get("name"))));
        }

        // Seguretat
        if (anyGiven(c.getIdentityProviderIds(), c.getEnsSubjectIds(), c.getPersonalDataProcessingIds())) {
            predicates.add(exists(query, cb, app, AppEnsClassificationEntity.class, "appSecurity.application.id", (r, extra) -> {
                in(extra, r, "identityProvider.id", c.getIdentityProviderIds());
                in(extra, r, "ensSubject.id", c.getEnsSubjectIds());
                in(extra, r, "personalDataProcessing.id", c.getPersonalDataProcessingIds());
            }));
        }
        if (anyGiven(c.getMeasureTypeIds(), c.getEnsRequirementIds()) || StringUtils.isNotBlank(c.getMeasureSearch())) {
            predicates.add(exists(query, cb, app, AppSecurityMeasureEntity.class, "appSecurity.application.id", (r, extra) -> {
                in(extra, r, "type.id", c.getMeasureTypeIds());
                in(extra, r, "ensRequirement.id", c.getEnsRequirementIds());
                containsAny(cb, extra, c.getMeasureSearch(), r.get("type").get("name"), r.get("ensRequirement").get("name"));
            }));
        }
        if (anyGiven(c.getRiskLevelIds(), c.getRiskFieldIds()) || StringUtils.isNotBlank(c.getRiskSearch())) {
            predicates.add(exists(query, cb, app, AppSecurityRiskEntity.class, "appSecurity.application.id", (r, extra) -> {
                in(extra, r, "level.id", c.getRiskLevelIds());
                in(extra, r, "field.id", c.getRiskFieldIds());
                containsAny(cb, extra, c.getRiskSearch(), r.get("field").get("name"), r.get("level").get("name"));
            }));
        }
        if (given(c.getSecurityRoleIds()) || StringUtils.isNotBlank(c.getSecurityRoleName())
                || StringUtils.isNotBlank(c.getSecurityRoleSystem()) || StringUtils.isNotBlank(c.getSecurityRoleSearch())) {
            predicates.add(exists(query, cb, app, AppRoleEntity.class, "appSecurity.application.id", (r, extra) -> {
                in(extra, r, "securityRole.id", c.getSecurityRoleIds());
                containsAny(cb, extra, c.getSecurityRoleName(), r.get("securityRole").get("name"));
                containsAny(cb, extra, c.getSecurityRoleSystem(), r.get("securityRole").get("system"));
                containsAny(cb, extra, c.getSecurityRoleSearch(), r.get("securityRole").get("name"), r.get("securityRole").get("description"));
            }));
        }
        if (anyGiven(c.getWebContextIds(), c.getWebContextFieldIds()) || StringUtils.isNotBlank(c.getWebContextUrl())
                || StringUtils.isNotBlank(c.getWebContextSearch())) {
            predicates.add(exists(query, cb, app, AppWebContextEntity.class, "appSecurity.application.id", (r, extra) -> {
                in(extra, r, "webContext.id", c.getWebContextIds());
                in(extra, r, "field.id", c.getWebContextFieldIds());
                containsAny(cb, extra, c.getWebContextUrl(), r.get("url"));
                containsAny(cb, extra, c.getWebContextSearch(), r.get("webContext").get("name"), r.get("field").get("name"), r.get("url"));
            }));
        }

        // Accessibilitat
        if (Objects.nonNull(c.getHasAccessibility())) {
            predicates.add(flag(cb, c.getHasAccessibility(), exists(query, cb, app, AppAccessibilityEntity.class, "application.id", (r, extra) ->
                    extra.add(cb.or(isNotNull(cb, r, "compliance", "classificationSegment", "publicUrl", "mobileApplication",
                            "mobileApplicationName", "nonAccessibleContent", "observations", "expireDate"))))));
        }

        // Dades: the URL the tab uses by default is derived from the code, so it does not count as data
        if (Objects.nonNull(c.getHasData())) {
            predicates.add(flag(cb, c.getHasData(), exists(query, cb, app, AppDataEntity.class, "application.id", (r, extra) ->
                    extra.add(cb.or(isNotNull(cb, r, "observation", "openDataUrl", "reuseUrl"))))));
        }

        // Integració
        if (Objects.nonNull(c.getHasIntegration())) {
            predicates.add(flag(cb, c.getHasIntegration(), exists(query, cb, app, AppIntegrationConnectionEntity.class,
                    "appIntegration.application.id", (r, extra) -> { })));
        }
        if (anyGiven(c.getIntegrationExternalSystemIds(), c.getIntegrationTechnologyIds())) {
            predicates.add(exists(query, cb, app, AppIntegrationConnectionEntity.class, "appIntegration.application.id", (r, extra) -> {
                in(extra, r, "externalSystem.id", c.getIntegrationExternalSystemIds());
                in(extra, r, "technology.id", c.getIntegrationTechnologyIds());
            }));
        }

        // Documentació
        if (anyGiven(c.getDocumentCategoryIds(), c.getDocumentSubcategoryIds(), c.getDocumentStatusIds(), c.getDocumentMimeTypeIds())
                || StringUtils.isNotBlank(c.getDocumentSearch())) {
            predicates.add(exists(query, cb, app, AppDocumentationAttachmentEntity.class, "application.id", (r, extra) -> {
                restrictToReadable(cb, extra, r, c.getReadableCategoryIds());
                in(extra, r, "category.id", c.getDocumentCategoryIds());
                in(extra, r, "subcategory.id", c.getDocumentSubcategoryIds());
                in(extra, r, "status.id", c.getDocumentStatusIds());
                containsAny(cb, extra, c.getDocumentSearch(), r.get("title"));
                if (given(c.getDocumentMimeTypeIds())) {
                    Subquery<Long> currentVersion = query.subquery(Long.class);
                    Root<AppDocumentationAttachmentVersionEntity> version = currentVersion.from(AppDocumentationAttachmentVersionEntity.class);
                    currentVersion.select(version.get("id")).where(
                            cb.equal(version.get("appDocumentationAttachment"), r),
                            cb.isTrue(version.get("current")),
                            version.get("mimeType").get("id").in(c.getDocumentMimeTypeIds()));
                    extra.add(cb.exists(currentVersion));
                }
            }));
        }
        if (anyGiven(c.getLinkCategoryIds()) || StringUtils.isNotBlank(c.getLinkTitle())
                || StringUtils.isNotBlank(c.getLinkDescription()) || StringUtils.isNotBlank(c.getLinkUrl())) {
            predicates.add(exists(query, cb, app, AppLinkEntity.class, "application.id", (r, extra) -> {
                restrictToReadable(cb, extra, r, c.getReadableCategoryIds());
                in(extra, r, "category.id", c.getLinkCategoryIds());
                containsAny(cb, extra, c.getLinkTitle(), r.get("title"));
                containsAny(cb, extra, c.getLinkDescription(), r.get("description"));
                containsAny(cb, extra, c.getLinkUrl(), r.get("url"));
            }));
        }
        return predicates;
    }

    /** Adds the filters of a record of a tab to the list of conditions of its {@code EXISTS}. */
    @FunctionalInterface
    private interface Conditions<T> {
        void addTo(Root<T> record, List<Predicate> conditions);
    }

    /**
     * Builds an {@code EXISTS} over the active records (not logically deleted) of a tab that belong
     * to the application being evaluated.
     *
     * @param type              the entity of the tab
     * @param applicationIdPath path, from the entity, to the identifier of its application
     * @param conditions        adds the filters of the record
     */
    private static <T> Predicate exists(CriteriaQuery<?> query, CriteriaBuilder cb, Root<ApplicationEntity> app, Class<T> type,
                                        String applicationIdPath, Conditions<T> conditions) {
        Subquery<Long> subquery = query.subquery(Long.class);
        Root<T> record = subquery.from(type);
        List<Predicate> where = new ArrayList<>();
        where.add(cb.equal(path(record, applicationIdPath), app.get("id")));
        where.add(cb.isNull(record.get("deletedAt")));
        conditions.addTo(record, where);
        subquery.select(record.get("id")).where(where.toArray(new Predicate[0]));
        return cb.exists(subquery);
    }

    /** Follows a dotted path of attributes, such as {@code appSecurity.application.id}. */
    private static Path<Object> path(From<?, ?> from, String dottedPath) {
        Path<Object> current = null;
        for (String attribute : dottedPath.split("\\.")) {
            current = Objects.isNull(current) ? from.get(attribute) : current.get(attribute);
        }
        return current;
    }

    /** Adds {@code path IN (values)} when some value was given. */
    private static void in(List<Predicate> conditions, From<?, ?> record, String path, List<?> values) {
        inIfGiven(conditions, path(record, path), values);
    }

    /**
     * Keeps only the records filed under a category the user can read, so that a filter cannot reveal what the user
     * cannot see. {@code null} means every category; an empty list, none.
     */
    private static void restrictToReadable(CriteriaBuilder cb, List<Predicate> conditions, From<?, ?> record, List<Long> readableCategoryIds) {
        if (Objects.nonNull(readableCategoryIds)) {
            conditions.add(readableCategoryIds.isEmpty() ? cb.disjunction() : path(record, "category.id").in(readableCategoryIds));
        }
    }

    /** Adds {@code expression IN (values)} when some value was given. */
    private static void inIfGiven(List<Predicate> conditions, Expression<?> expression, List<?> values) {
        if (given(values)) {
            conditions.add(expression.in(values));
        }
    }

    /**
     * An {@code EXISTS} over the systems or the databases of the application whose attribute is any
     * of the values, such as the server or the environment of the host.
     */
    private static Predicate inSystemOrDatabase(CriteriaQuery<?> query, CriteriaBuilder cb, Root<ApplicationEntity> app,
                                                String systemPath, String databasePath, List<Long> values) {
        Predicate system = exists(query, cb, app, AppSystemEntity.class, "informationSystemDb.application.id", (r, extra) ->
                in(extra, r, systemPath, values));
        Predicate database = exists(query, cb, app, AppDatabaseEntity.class, "informationSystemDb.application.id", (r, extra) ->
                in(extra, r, databasePath, values));
        return cb.or(system, database);
    }

    /** Adds "any of the columns contains the text" (case-insensitive) when a text was given. */
    private static void containsAny(CriteriaBuilder cb, List<Predicate> conditions, String text, Expression<?>... columns) {
        if (StringUtils.isBlank(text)) {
            return;
        }
        String pattern = "%" + text.trim().toLowerCase(Locale.ROOT) + "%";
        Predicate[] likes = new Predicate[columns.length];
        for (int i = 0; i < columns.length; i++) {
            likes[i] = cb.like(cb.lower(columns[i].as(String.class)), pattern);
        }
        conditions.add(cb.or(likes));
    }

    /** One "is not null" per attribute, to be joined with OR. */
    private static Predicate[] isNotNull(CriteriaBuilder cb, From<?, ?> record, String... attributes) {
        Predicate[] predicates = new Predicate[attributes.length];
        for (int i = 0; i < attributes.length; i++) {
            predicates[i] = cb.isNotNull(record.get(attributes[i]));
        }
        return predicates;
    }

    /** The predicate when {@code wanted} is {@code true}, its negation when it is {@code false}. */
    private static Predicate flag(CriteriaBuilder cb, boolean wanted, Predicate predicate) {
        return wanted ? predicate : cb.not(predicate);
    }

    /** Whether a filter by identifiers was given: a list with at least one value. */
    private static boolean given(List<?> values) {
        return Objects.nonNull(values) && !values.isEmpty();
    }

    private static boolean anyGiven(List<?>... lists) {
        for (List<?> list : lists) {
            if (given(list)) {
                return true;
            }
        }
        return false;
    }
}
