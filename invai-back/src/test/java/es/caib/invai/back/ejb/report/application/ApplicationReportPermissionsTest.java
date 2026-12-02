package es.caib.invai.back.ejb.report.application;

import es.caib.invai.back.persistence.repository.report.application.ApplicationReportCriteria;
import es.caib.invai.back.service.model.report.application.ReportFilter;
import es.caib.invai.back.service.model.report.application.ReportSection;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import java.lang.reflect.Field;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Unit tests for {@link ApplicationReportPermissions}: the sections of each role follow the rules of the tabs, a
 * filter of a section the user cannot read is refused.
 */
class ApplicationReportPermissionsTest {

    private final ApplicationReportPermissions permissions = new ApplicationReportPermissions();

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    private static void loginAs(String... roles) {
        List<SimpleGrantedAuthority> authorities = Arrays.stream(roles).map(role -> new SimpleGrantedAuthority("ROLE_" + role)).toList();
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken("someone", null, authorities));
    }

    @Test
    void allowedSections_superUserCanReadEverything() {
        loginAs("INV_SUPER");

        assertEquals(EnumSet.allOf(ReportSection.class), permissions.getAllowedSections());
    }

    @Test
    void allowedSections_aUserWithoutAnyAreaReadsTheApplicationAndTheDocumentation() {
        loginAs("INV_USER");

        assertEquals(EnumSet.of(ReportSection.APPLICATION, ReportSection.DOCUMENTATION), permissions.getAllowedSections());
    }

    @Test
    void allowedSections_eachAreaOpensItsOwnSectionAndTheResponsiblesWhereTheTabDoes() {
        loginAs("INV_DESENVO");
        assertEquals(EnumSet.of(ReportSection.APPLICATION, ReportSection.RESPONSIBLES, ReportSection.DEVELOPMENT, ReportSection.DOCUMENTATION),
                permissions.getAllowedSections());

        loginAs("INV_SISTEMES");
        assertEquals(EnumSet.of(ReportSection.APPLICATION, ReportSection.RESPONSIBLES, ReportSection.SYSTEMS, ReportSection.DOCUMENTATION),
                permissions.getAllowedSections());

        loginAs("INV_SEGURETAT");
        assertEquals(EnumSet.of(ReportSection.APPLICATION, ReportSection.RESPONSIBLES, ReportSection.SECURITY, ReportSection.DOCUMENTATION),
                permissions.getAllowedSections());

        loginAs("INV_DADES");
        assertEquals(EnumSet.of(ReportSection.APPLICATION, ReportSection.RESPONSIBLES, ReportSection.DATA, ReportSection.DOCUMENTATION),
                permissions.getAllowedSections());

        loginAs("INV_ACCESIBILITAT");
        assertEquals(EnumSet.of(ReportSection.APPLICATION, ReportSection.RESPONSIBLES, ReportSection.ACCESSIBILITY, ReportSection.DOCUMENTATION),
                permissions.getAllowedSections());
    }

    @Test
    void allowedSections_theIntegrationRoleDoesNotReadTheResponsibles() {
        loginAs("INV_WS");

        assertEquals(EnumSet.of(ReportSection.APPLICATION, ReportSection.INTEGRATION, ReportSection.DOCUMENTATION), permissions.getAllowedSections());
    }

    @Test
    void allowedSections_severalRolesAddUp() {
        loginAs("INV_DESENVO", "INV_WS");

        assertEquals(EnumSet.of(ReportSection.APPLICATION, ReportSection.RESPONSIBLES, ReportSection.DEVELOPMENT, ReportSection.INTEGRATION,
                ReportSection.DOCUMENTATION), permissions.getAllowedSections());
    }

    @Test
    void allowedSections_withoutLoginIsNothing() {
        assertTrue(permissions.getAllowedSections().isEmpty());
    }

    @Test
    void checkFilters_aFilterOfASectionTheUserCannotReadIsRefused() {
        loginAs("INV_USER");
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setResponsibleIds(List.of(1L));

        assertThrows(AccessDeniedException.class, () -> permissions.checkFilters(criteria, permissions.getAllowedSections()));
    }

    @Test
    void checkFilters_everyKindOfValueCountsAsAFilter() {
        Set<ReportSection> allowed = EnumSet.of(ReportSection.APPLICATION, ReportSection.DOCUMENTATION);
        ApplicationReportCriteria text = new ApplicationReportCriteria();
        text.setSystemSearch("oracle");
        ApplicationReportCriteria flag = new ApplicationReportCriteria();
        flag.setHasDevelopment(false); // "has no data" is a filter too
        ApplicationReportCriteria list = new ApplicationReportCriteria();
        list.setServerIds(List.of(2L));

        assertThrows(AccessDeniedException.class, () -> permissions.checkFilters(text, allowed));
        assertThrows(AccessDeniedException.class, () -> permissions.checkFilters(flag, allowed));
        assertThrows(AccessDeniedException.class, () -> permissions.checkFilters(list, allowed));
    }

    @Test
    void checkFilters_aBlankTextOrAnEmptyListFiltersNothing() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setSystemSearch("  ");
        criteria.setResponsibleIds(List.of());

        assertDoesNotThrow(() -> permissions.checkFilters(criteria, EnumSet.of(ReportSection.APPLICATION)));
    }

    @Test
    void checkFilters_theFiltersOfTheSectionsTheUserCanReadPass() {
        ApplicationReportCriteria criteria = new ApplicationReportCriteria();
        criteria.setPrefix("INV");
        criteria.setStatusIds(List.of(1L));
        criteria.setDocumentSearch("manual");
        criteria.setLinkUrl("http");

        assertDoesNotThrow(() -> permissions.checkFilters(criteria, EnumSet.of(ReportSection.APPLICATION, ReportSection.DOCUMENTATION)));
    }

    @Test
    void checkFilters_theFiltersThatCrossTabsBelongToTheTabOfTheirData() {
        Set<ReportSection> withoutSystems = EnumSet.complementOf(EnumSet.of(ReportSection.SYSTEMS));
        ApplicationReportCriteria databases = new ApplicationReportCriteria();
        databases.setDatabaseIds(List.of(1L));
        ApplicationReportCriteria environments = new ApplicationReportCriteria();
        environments.setEnvironmentIds(List.of(1L));

        assertThrows(AccessDeniedException.class, () -> permissions.checkFilters(databases, withoutSystems));
        assertThrows(AccessDeniedException.class, () -> permissions.checkFilters(environments, withoutSystems));
    }

    @Test
    void everyFilterOfTheReportDeclaresItsSection_exceptTheOnesTheFacadeFillsIn() {
        Set<String> withoutSection = Arrays.stream(ApplicationReportCriteria.class.getDeclaredFields())
                .filter(field -> !field.isAnnotationPresent(ReportFilter.class))
                .map(Field::getName)
                .collect(Collectors.toSet());

        // a new filter must say which section it belongs to, or it would be open to everyone
        assertEquals(Set.of("incompleteApplicationIds", "quickSearchAdmUnitCodes", "readableCategoryIds"), withoutSection);
    }
}
