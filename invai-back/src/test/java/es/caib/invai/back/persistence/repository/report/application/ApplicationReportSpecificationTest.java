package es.caib.invai.back.persistence.repository.report.application;

import es.caib.invai.back.persistence.model.application.accessibility.AppAccessibilityEntity;
import es.caib.invai.back.persistence.model.application.core.ApplicationEntity;
import es.caib.invai.back.persistence.model.application.data.AppDataEntity;
import es.caib.invai.back.persistence.model.application.development.core.AppDevelopmentEntity;
import es.caib.invai.back.persistence.model.application.development.provider.AppProviderEntity;
import es.caib.invai.back.persistence.model.application.development.technology.AppTechnologyEntity;
import es.caib.invai.back.persistence.model.application.documentation.attachment.AppDocumentationAttachmentEntity;
import es.caib.invai.back.persistence.model.application.documentation.attachment.AppDocumentationAttachmentVersionEntity;
import es.caib.invai.back.persistence.model.application.integration.connection.AppIntegrationConnectionEntity;
import es.caib.invai.back.persistence.model.application.responsibleAuthorized.responsible.AppResponsibleEntity;
import es.caib.invai.back.persistence.model.application.security.role.AppRoleEntity;
import es.caib.invai.back.persistence.model.application.system_database.database.AppDatabaseEntity;
import es.caib.invai.back.persistence.model.application.system_database.system.AppSystemEntity;
import es.caib.invai.back.service.model.catalog.status.StatusEnum;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.hibernate.query.criteria.HibernateCriteriaBuilder;
import org.hibernate.query.criteria.JpaFunction;
import org.hibernate.query.criteria.JpaPredicate;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

/**
 * Unit tests for {@link ApplicationReportSpecification}, against a fully mocked
 * {@link HibernateCriteriaBuilder}: each filter of a tab must build one {@code EXISTS} over the
 * entity of that tab, and nothing must be built for a filter that was not set.
 */
@ExtendWith(MockitoExtension.class)
class ApplicationReportSpecificationTest {

    @Mock
    private Root<ApplicationEntity> root;

    @Mock
    private CriteriaQuery<?> query;

    @Mock
    private HibernateCriteriaBuilder cb;

    @Mock(extraInterfaces = JpaFunction.class)
    private Path<String> path;

    @Mock
    private JpaPredicate predicate;

    @Mock
    private Subquery<Long> subquery;

    @Mock
    private Root<Object> subqueryRoot;

    @SuppressWarnings({"unchecked", "rawtypes"})
    @BeforeEach
    void setUp() {
        lenient().when(root.<String>get(anyString())).thenReturn(path);
        lenient().when(subqueryRoot.<Object>get(anyString())).thenReturn((Path) path);
        lenient().when(path.<String>get(anyString())).thenReturn(path);
        lenient().when(cb.lower(any())).thenReturn((JpaFunction<String>) path);
        lenient().when(cb.like(any(), anyString())).thenReturn(predicate);
        lenient().when(cb.equal(any(), any())).thenReturn(predicate);
        lenient().when(cb.isNull(any())).thenReturn(predicate);
        lenient().when(cb.isNotNull(any())).thenReturn(predicate);
        lenient().when(cb.isTrue(any())).thenReturn(predicate);
        lenient().when(cb.not(any())).thenReturn(predicate);
        lenient().when(cb.or(any(Predicate[].class))).thenReturn(predicate);
        lenient().when(cb.or(any(Predicate.class), any(Predicate.class))).thenReturn(predicate);
        lenient().when(cb.and(any(Predicate[].class))).thenReturn(predicate);
        lenient().when(cb.and(any(Predicate.class), any(Predicate.class))).thenReturn(predicate);
        lenient().when(cb.greaterThanOrEqualTo(any(Expression.class), any(LocalDate.class))).thenReturn(predicate);
        lenient().when(cb.lessThanOrEqualTo(any(Expression.class), any(LocalDate.class))).thenReturn(predicate);
        lenient().when(cb.disjunction()).thenReturn(predicate);
        lenient().when(cb.conjunction()).thenReturn(predicate);
        lenient().when(cb.exists(any())).thenReturn(predicate);
        lenient().when(path.in(anyCollection())).thenReturn(predicate);

        lenient().when(query.subquery(Long.class)).thenReturn(subquery);
        lenient().when(subquery.from(any(Class.class))).thenReturn((Root) subqueryRoot);
        lenient().when(subquery.select(any())).thenReturn(subquery);
        lenient().when(subquery.where(any(Predicate[].class))).thenReturn(subquery);
    }

    private void build(ApplicationReportCriteria criteria) {
        Specification<ApplicationEntity> specification = ApplicationReportSpecification.filterByCriteria(criteria);
        assertNotNull(specification.toPredicate(root, query, cb));
    }

    @Test
    void noFilters_buildNoSubquery() {
        build(new ApplicationReportCriteria());

        verify(query, never()).subquery(any());
    }

    @Test
    void nullCriteria_buildsOnlyTheApplicationsFilter() {
        build(null);

        verify(query, never()).subquery(any());
    }

    @Test
    void responsibleType_buildsAnExistsOverTheActiveResponsibles() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setResponsibleTypeIds(List.of(3L));

        build(criteria);

        verify(subquery).from(AppResponsibleEntity.class);
        verify(query, times(1)).subquery(Long.class);
        verify(cb).exists(subquery);
        verify(cb).isNull(path); // deletedAt: only the active records count
    }

    @Test
    void theStatusOfTheApplication_doesNotChangeWhichRecordsCount() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setResponsibleTypeIds(List.of(3L));
        criteria.setStatusIds(List.of(StatusEnum.INACTIVE.getId()));

        build(criteria);

        verify(cb).isNull(path); // still only the active records of the tab
        verify(cb, never()).isNotNull(any());
    }

    @Test
    void securityRoleFilters_buildOneExistsOverTheRoleAssignments() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setSecurityRoleIds(List.of(9L));
        criteria.setSecurityRoleName("admin");
        criteria.setSecurityRoleSystem("ldap");

        build(criteria);

        verify(subquery, times(1)).from(AppRoleEntity.class);
        verify(query, times(1)).subquery(Long.class);
    }

    @Test
    void textFilterOfATab_isCaseInsensitiveContains() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setProviderSearch("Acme");

        build(criteria);

        verify(subquery).from(AppProviderEntity.class);
        verify(cb).like(any(), eq("%acme%"));
    }

    @Test
    void blankText_filtersNothing() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setProviderSearch("   ");
        criteria.setTechnologySearch("");

        build(criteria);

        verify(query, never()).subquery(any());
    }

    @Test
    void hasDevelopmentTrue_looksAtItsOwnFieldsTheProvidersAndTheTechnologies() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setHasDevelopment(true);

        build(criteria);

        verify(subquery).from(AppDevelopmentEntity.class);
        verify(subquery).from(AppProviderEntity.class);
        verify(subquery).from(AppTechnologyEntity.class);
        verify(cb, never()).not(any());
    }

    @Test
    void hasDevelopmentFalse_negatesIt() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setHasDevelopment(false);

        build(criteria);

        verify(cb).not(any());
    }

    @Test
    void hasAccessibility_looksAtTheFieldsOfTheAccessibilityRecord() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setHasAccessibility(true);

        build(criteria);

        verify(subquery).from(AppAccessibilityEntity.class);
        verify(cb, times(8)).isNotNull(any()); // compliance, segment, url, mobile, mobile name, non accessible, observations, expiry
    }

    @Test
    void hasData_doesNotCountTheDefaultUrls() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setHasData(true);

        build(criteria);

        verify(subquery).from(AppDataEntity.class);
        verify(cb, times(3)).isNotNull(any()); // observation, openDataUrl, reuseUrl: typed in by hand
    }

    @Test
    void hasIntegrationFalse_isNoActiveConnection() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setHasIntegration(false);

        build(criteria);

        verify(subquery).from(AppIntegrationConnectionEntity.class);
        verify(cb).not(any());
    }

    @Test
    void documentMimeType_looksAtTheCurrentFileOfTheDocument() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setDocumentMimeTypeIds(List.of(4L));

        build(criteria);

        verify(subquery).from(AppDocumentationAttachmentEntity.class);
        verify(subquery).from(AppDocumentationAttachmentVersionEntity.class);
        verify(cb).isTrue(any()); // current
    }

    @Test
    void documentFilter_staysWithinTheCategoriesTheUserCanRead() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setDocumentSearch("manual");
        criteria.setReadableCategoryIds(List.of(3L, 4L));

        build(criteria);

        verify(path).in(List.of(3L, 4L));
    }

    @Test
    void linkFilter_withNoReadableCategoryMatchesNothing() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setLinkTitle("portal");
        criteria.setReadableCategoryIds(List.of());

        build(criteria);

        verify(cb).disjunction();
    }

    @Test
    void documentFilter_withNoRestrictionOnTheCategoriesAddsNone() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setDocumentSearch("manual");

        build(criteria);

        verify(path, never()).in(anyCollection());
        verify(cb, never()).disjunction();
    }

    @Test
    void commissionApprovalDateFrom_keepsTheApplicationsWhoseCommissionWasApprovedThenOrLater() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        LocalDate from = LocalDate.of(2026, 1, 15);
        criteria.setCommissionApprovalDateFrom(from);

        build(criteria);

        verify(cb).greaterThanOrEqualTo(any(Expression.class), eq(from));
        verify(cb, never()).lessThanOrEqualTo(any(Expression.class), any(LocalDate.class));
    }

    @Test
    void commissionApprovalDateTo_keepsTheApplicationsWhoseCommissionWasApprovedThenOrEarlier() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        LocalDate to = LocalDate.of(2026, 6, 30);
        criteria.setCommissionApprovalDateTo(to);

        build(criteria);

        verify(cb).lessThanOrEqualTo(any(Expression.class), eq(to));
        verify(cb, never()).greaterThanOrEqualTo(any(Expression.class), any(LocalDate.class));
    }

    @Test
    void commissionApprovalDates_bothGiven_keepTheOnesBetweenThemInclusive() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        LocalDate from = LocalDate.of(2026, 1, 15);
        LocalDate to = LocalDate.of(2026, 6, 30);
        criteria.setCommissionApprovalDateFrom(from);
        criteria.setCommissionApprovalDateTo(to);

        build(criteria);

        verify(cb).greaterThanOrEqualTo(any(Expression.class), eq(from));
        verify(cb).lessThanOrEqualTo(any(Expression.class), eq(to));
    }

    @Test
    void commissionApprovalDates_noneGiven_addNoRange() {
        build(new ApplicationReportCriteria());

        verify(cb, never()).greaterThanOrEqualTo(any(Expression.class), any(LocalDate.class));
        verify(cb, never()).lessThanOrEqualTo(any(Expression.class), any(LocalDate.class));
    }

    @Test
    void identifiersOfTheApplication_matchAnyOfTheListedValues() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setCategoryIds(List.of(1L, 2L));
        criteria.setStatusIds(List.of(3L, 4L));
        criteria.setAdmUnitCodes(List.of("A0001", "A0002"));

        build(criteria);

        verify(path).in(List.of(1L, 2L));
        verify(path).in(List.of(3L, 4L));
        verify(path).in(List.of("A0001", "A0002"));
        verify(query, never()).subquery(any());
    }

    @Test
    void emptyOrMissingLists_doNotFilter() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setCategoryIds(List.of());
        criteria.setResponsibleTypeIds(List.of());
        criteria.setServerIds(null);

        build(criteria);

        verify(path, never()).in(anyCollection());
        verify(query, never()).subquery(any());
    }

    @Test
    void severalValuesOfATab_areOneExistsThatAcceptsAnyOfThem() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setResponsibleTypeIds(List.of(1L, 2L));

        build(criteria);

        verify(path).in(List.of(1L, 2L));
        verify(query, times(1)).subquery(Long.class);
    }

    @Test
    void serverAndEnvironment_lookAtTheSystemsAndAtTheDatabases() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setServerIds(List.of(1L, 2L));
        criteria.setEnvironmentIds(List.of(3L));

        build(criteria);

        verify(subquery, times(2)).from(AppSystemEntity.class);
        verify(subquery, times(2)).from(AppDatabaseEntity.class);
        verify(cb, times(4)).exists(subquery);
    }

    @Test
    void severalTabs_areCombinedWithOneExistsEach() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setSystemIds(List.of(1L));
        criteria.setRiskLevelIds(List.of(2L));
        criteria.setIntegrationExternalSystemIds(List.of(3L));

        build(criteria);

        verify(query, times(3)).subquery(Long.class);
        verify(cb, times(3)).exists(subquery);
    }
}
