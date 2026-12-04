package es.caib.invai.back.persistence.repository.report.application;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import es.caib.invai.back.service.model.report.application.ReportFilter;
import es.caib.invai.back.service.model.report.application.ReportSection;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.util.List;

/**
 * Filters of the applications report. The filters of the applications list (prefix, name,
 * description, incomplete, quick search) and the ones of the tabs are combined with AND.
 * <p>
 * Every filter by identifier takes a list: an application (or a record of a tab) matches when its
 * value is <em>any</em> of the listed ones, and a {@code null} or empty list does not filter. In a
 * request, a list is a JSON array in the body of the export, and a repeated or comma-separated
 * parameter in the page ({@code ?statusIds=1,2}).
 * </p>
 * <p>
 * The filters of a tab keep the applications that have at least one active record of the tab
 * matching all of them. Where a tab has no filter of its own, a {@code hasX} flag tells whether the
 * application has data in it right now ({@code true}) or not ({@code false}); a {@code null} flag
 * does not filter.
 * </p>
 * <p>
 * {@code statusIds} filters the applications, as in the applications list. The records of the tabs
 * are always the active ones (not logically deleted), whatever the status.
 * </p>
 *
 * @since 1.0.8
 */
@Getter
@Setter
public class ApplicationReportCriteria {

    // --- Aplicació ---

    /** Text found in the prefix of the application. */
    @ReportFilter(ReportSection.APPLICATION)
    private String prefix;
    /** Text found in the name of the application. */
    @ReportFilter(ReportSection.APPLICATION)
    private String applicationName;
    /** Text found in the description of the application. */
    @ReportFilter(ReportSection.APPLICATION)
    private String description;
    /** Whether the application is flagged as incomplete ({@code true}) or not ({@code false}). */
    @ReportFilter(ReportSection.APPLICATION)
    private Boolean incomplete;
    /** Text searched across the main fields of the application, as in the applications list. */
    @ReportFilter(ReportSection.APPLICATION)
    private String quickSearch;

    /** Categories of the application. */
    @ReportFilter(ReportSection.APPLICATION)
    private List<Long> categoryIds;
    /** System types of the application. */
    @ReportFilter(ReportSection.APPLICATION)
    private List<Long> systemTypeIds;
    /** Fields of the application. */
    @ReportFilter(ReportSection.APPLICATION)
    private List<Long> fieldIds;
    /** Commissions of the application. */
    @ReportFilter(ReportSection.APPLICATION)
    private List<Long> commissionIds;
    /** Keeps the applications whose commission was approved on this date or later (inclusive); {@code null} sets no lower limit. */
    @ReportFilter(ReportSection.APPLICATION)
    private LocalDate commissionApprovalDateFrom;
    /** Keeps the applications whose commission was approved on this date or earlier (inclusive); {@code null} sets no upper limit. */
    @ReportFilter(ReportSection.APPLICATION)
    private LocalDate commissionApprovalDateTo;
    /** DIR3CAIB codes of the administrative unit of the application. */
    @ReportFilter(ReportSection.APPLICATION)
    private List<String> admUnitCodes;
    /** Statuses of the application. */
    @ReportFilter(ReportSection.APPLICATION)
    private List<Long> statusIds;
    /** People that are an active responsible of the application. */
    @ReportFilter(ReportSection.RESPONSIBLES)
    private List<Long> responsibleIds;
    /** Databases linked to the application. */
    @ReportFilter(ReportSection.SYSTEMS)
    private List<Long> databaseIds;
    /** Servers that host the application, through a system or a database. */
    @ReportFilter(ReportSection.SYSTEMS)
    private List<Long> serverIds;
    /** Environments of the application, through the server of a system or of a database. */
    @ReportFilter(ReportSection.SYSTEMS)
    private List<Long> environmentIds;

    /**
     * Applications flagged as incomplete, resolved by the facade when {@link #incomplete} is set.
     * Internal only: any client-supplied value is overwritten before use.
     */
    private List<Long> incompleteApplicationIds;

    /**
     * DIR3CAIB codes of the administrative units whose name matches {@link #quickSearch}, resolved
     * by the facade before the query is built. Internal only: any client-supplied value is
     * overwritten before use.
     */
    private List<String> quickSearchAdmUnitCodes;

    /**
     * Categories of documents and links the user can read, resolved by the facade before the query is built; {@code null}
     * means all of them (not an empty list, which means none). Internal only: any client-supplied value is overwritten
     * before use.
     */
    private List<Long> readableCategoryIds;

    // --- Responsables i autoritzats ---

    /** Responsible types of an active responsible. */
    @ReportFilter(ReportSection.RESPONSIBLES)
    private List<Long> responsibleTypeIds;
    /** Text found in the first name, last name or e-mail of an active responsible. */
    @ReportFilter(ReportSection.RESPONSIBLES)
    private String responsibleSearch;
    /** People of an active authorized. */
    @ReportFilter(ReportSection.RESPONSIBLES)
    private List<Long> authorizedPersonIds;
    /** Text found in the first name, last name or e-mail of an active authorized. */
    @ReportFilter(ReportSection.RESPONSIBLES)
    private String authorizedSearch;

    // --- Sistemes i bases de dades ---

    /** Systems of an active system link. */
    @ReportFilter(ReportSection.SYSTEMS)
    private List<Long> systemIds;
    /** Text found in the server, instance or version of an active system link. */
    @ReportFilter(ReportSection.SYSTEMS)
    private String systemSearch;
    /** Text found in the server, environment or service of an active database link. */
    @ReportFilter(ReportSection.SYSTEMS)
    private String databaseSearch;

    // --- Desenvolupament ---

    /** Whether the application has data in the Development tab: its own fields, a provider or a technology. */
    @ReportFilter(ReportSection.DEVELOPMENT)
    private Boolean hasDevelopment;
    /** Text found in the company name of an active provider. */
    @ReportFilter(ReportSection.DEVELOPMENT)
    private String providerSearch;
    /** Text found in the name of the technology of an active technology record. */
    @ReportFilter(ReportSection.DEVELOPMENT)
    private String technologySearch;

    // --- Seguretat ---

    /** Identity providers of an active ENS classification. */
    @ReportFilter(ReportSection.SECURITY)
    private List<Long> identityProviderIds;
    /** ENS subjects of an active ENS classification. */
    @ReportFilter(ReportSection.SECURITY)
    private List<Long> ensSubjectIds;
    /** Personal data processings of an active ENS classification. */
    @ReportFilter(ReportSection.SECURITY)
    private List<Long> personalDataProcessingIds;
    /** Types of an active security measure. */
    @ReportFilter(ReportSection.SECURITY)
    private List<Long> measureTypeIds;
    /** ENS requirements of an active security measure. */
    @ReportFilter(ReportSection.SECURITY)
    private List<Long> ensRequirementIds;
    /** Text found in the type or the ENS requirement of an active security measure. */
    @ReportFilter(ReportSection.SECURITY)
    private String measureSearch;
    /** Levels of an active security risk. */
    @ReportFilter(ReportSection.SECURITY)
    private List<Long> riskLevelIds;
    /** Fields of an active security risk. */
    @ReportFilter(ReportSection.SECURITY)
    private List<Long> riskFieldIds;
    /** Text found in the field or the level of an active security risk. */
    @ReportFilter(ReportSection.SECURITY)
    private String riskSearch;
    /** Security roles of an active role assignment. */
    @ReportFilter(ReportSection.SECURITY)
    private List<Long> securityRoleIds;
    /** Text found in the name of the security role of an active role assignment. */
    @ReportFilter(ReportSection.SECURITY)
    private String securityRoleName;
    /** Text found in the system of the security role of an active role assignment. */
    @ReportFilter(ReportSection.SECURITY)
    private String securityRoleSystem;
    /** Text found in the name or the description of the security role of an active role assignment. */
    @ReportFilter(ReportSection.SECURITY)
    private String securityRoleSearch;
    /** Web contexts of an active web context record. */
    @ReportFilter(ReportSection.SECURITY)
    private List<Long> webContextIds;
    /** Fields of an active web context record. */
    @ReportFilter(ReportSection.SECURITY)
    private List<Long> webContextFieldIds;
    /** Text found in the URL of an active web context record. */
    @ReportFilter(ReportSection.SECURITY)
    private String webContextUrl;
    /** Text found in the web context, field or URL of an active web context record. */
    @ReportFilter(ReportSection.SECURITY)
    private String webContextSearch;

    // --- Accessibilitat ---

    /** Whether the application has data in the Accessibility tab. */
    @ReportFilter(ReportSection.ACCESSIBILITY)
    private Boolean hasAccessibility;

    // --- Dades ---

    /** Whether the application has data in the Data tab: an observation, or a URL typed in by hand. */
    @ReportFilter(ReportSection.DATA)
    private Boolean hasData;

    // --- Integració ---

    /** Whether the application has data in the Integration tab: at least one active connection. */
    @ReportFilter(ReportSection.INTEGRATION)
    private Boolean hasIntegration;
    /** External systems of an active connection. */
    @ReportFilter(ReportSection.INTEGRATION)
    private List<Long> integrationExternalSystemIds;
    /** Technologies of an active connection. */
    @ReportFilter(ReportSection.INTEGRATION)
    private List<Long> integrationTechnologyIds;

    // --- Documentació ---

    /** Text found in the title of an active document. */
    @ReportFilter(ReportSection.DOCUMENTATION)
    private String documentSearch;
    /** Categories of an active document. */
    @ReportFilter(ReportSection.DOCUMENTATION)
    private List<Long> documentCategoryIds;
    /** Subcategories of an active document. */
    @ReportFilter(ReportSection.DOCUMENTATION)
    private List<Long> documentSubcategoryIds;
    /** Statuses of an active document. */
    @ReportFilter(ReportSection.DOCUMENTATION)
    private List<Long> documentStatusIds;
    /** Mime types of the current file of an active document. */
    @ReportFilter(ReportSection.DOCUMENTATION)
    private List<Long> documentMimeTypeIds;
    /** Text found in the title of an active link. */
    @ReportFilter(ReportSection.DOCUMENTATION)
    private String linkTitle;
    /** Text found in the description of an active link. */
    @ReportFilter(ReportSection.DOCUMENTATION)
    private String linkDescription;
    /** Categories of an active link. */
    @ReportFilter(ReportSection.DOCUMENTATION)
    private List<Long> linkCategoryIds;
    /** Text found in the URL of an active link. */
    @ReportFilter(ReportSection.DOCUMENTATION)
    private String linkUrl;

    /**
     * Refuses any property that is not a filter: the application ignores unknown properties, and a
     * misspelled filter would export everything unfiltered.
     */
    @JsonAnySetter
    void rejectUnknownProperty(String name, Object value) {
        throw new IllegalArgumentException("Unknown property: " + name);
    }
}
