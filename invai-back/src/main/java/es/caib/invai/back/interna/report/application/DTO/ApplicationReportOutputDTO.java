package es.caib.invai.back.interna.report.application.DTO;

import es.caib.invai.back.interna.application.accessibility.DTO.AppAccessibilityOutputDTO;
import es.caib.invai.back.interna.application.data.DTO.AppDataOutputDTO;
import es.caib.invai.back.interna.application.development.core.DTO.DevelopmentOutputDTO;
import es.caib.invai.back.interna.application.development.provider.DTO.AppProviderOutputDTO;
import es.caib.invai.back.interna.application.development.technology.DTO.AppTechnologyOutputDTO;
import es.caib.invai.back.interna.application.development.webContext.DTO.AppWebContextOutputDTO;
import es.caib.invai.back.interna.application.documentation.attachment.DTO.AppDocumentationAttachmentSimpleOutputDTO;
import es.caib.invai.back.interna.application.documentation.link.DTO.AppDocumentationLinkOutputDTO;
import es.caib.invai.back.interna.application.integration.connection.DTO.AppIntegrationConnectionOutputDTO;
import es.caib.invai.back.interna.application.integration.core.DTO.AppIntegrationOutputDTO;
import es.caib.invai.back.interna.application.responsibleAuthorized.authorized.DTO.AppAuthorizedOutputDTO;
import es.caib.invai.back.interna.application.responsibleAuthorized.responsible.DTO.AppResponsibleOutputDTO;
import es.caib.invai.back.interna.application.security.core.DTO.AppSecurityOutputDTO;
import es.caib.invai.back.interna.application.security.ensClassification.DTO.AppEnsClassificationOutputDTO;
import es.caib.invai.back.interna.application.security.measure.DTO.AppSecurityMeasureOutputDTO;
import es.caib.invai.back.interna.application.security.risk.DTO.AppSecurityRiskOutputDTO;
import es.caib.invai.back.interna.application.security.role.DTO.AppRoleOutputDTO;
import es.caib.invai.back.interna.application.system_database.core.DTO.AppInformationSystemDbOutputDTO;
import es.caib.invai.back.interna.application.system_database.database.DTO.AppDatabaseOutputDTO;
import es.caib.invai.back.interna.application.system_database.system.DTO.AppSystemOutputDTO;
import es.caib.invai.back.interna.admUnit.DTO.AdmUnitOutputDTO;
import es.caib.invai.back.interna.maintenance.general.category.DTO.CategoryOutputDTO;
import es.caib.invai.back.interna.maintenance.general.commission.DTO.CommissionOutputDTO;
import es.caib.invai.back.interna.maintenance.general.field.DTO.FieldOutputDTO;
import es.caib.invai.back.interna.maintenance.general.systemType.DTO.SystemTypeOutputDTO;
import es.caib.invai.back.service.model.catalog.status.StatusEnum;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.List;

/**
 * One row of the applications report: the application and, tab by tab, its active records. A tab
 * with no record yet comes back {@code null} (a single record) or empty (a list). Each tab reuses
 * the output DTO the tab itself returns, but a page of the report fills only the fields that the export
 * writes as columns (and only the ones the user can read): the others are {@code null}, or an empty list.
 * The documents and the links are the exception: they come with all the fields of the tab.
 *
 * @since 1.0.8
 */
@Getter
@Setter
@NoArgsConstructor
public class ApplicationReportOutputDTO {

    // --- Aplicació ---

    /** Primary key of the application. */
    private Long id;
    /** Unique code of the application. */
    private String code;
    /** Prefix of the application. */
    private String prefix;
    /** Name of the application. */
    private String name;
    /** Description of the application. */
    private String description;
    /** Lifecycle status of the application. */
    private StatusEnum status;
    /** Date the application expires, if any. */
    private LocalDate expirationDate;
    /** Whether the administrative unit of the application disagrees with the one of its responsibles. */
    private boolean dir3Mismatch;
    /** Category of the application. */
    private CategoryOutputDTO category;
    /** System type of the application. */
    private SystemTypeOutputDTO systemType;
    /** Field of the application. */
    private FieldOutputDTO field;
    /** Commission of the application. */
    private CommissionOutputDTO commission;
    /** Administrative unit, resolved live from DIR3CAIB; {@code null} if it has none or it is not found. */
    private AdmUnitOutputDTO admUnit;

    // --- Responsables i autoritzats ---

    /** Active responsibles. */
    private List<AppResponsibleOutputDTO> responsibles;
    /** Active authorized, each with its authorization types. */
    private List<AppAuthorizedOutputDTO> authorizeds;

    // --- Sistemes i bases de dades ---

    /** Anchor of the tab, with its observation. */
    private AppInformationSystemDbOutputDTO systemDatabase;
    /** Active systems. */
    private List<AppSystemOutputDTO> systems;
    /** Active databases. */
    private List<AppDatabaseOutputDTO> databases;

    // --- Desenvolupament ---

    /** Development record. */
    private DevelopmentOutputDTO development;
    /** Active providers. */
    private List<AppProviderOutputDTO> providers;
    /** Active technologies. */
    private List<AppTechnologyOutputDTO> technologies;

    // --- Seguretat ---

    /** Anchor of the tab, with its observation. */
    private AppSecurityOutputDTO security;
    /** Active ENS classifications. */
    private List<AppEnsClassificationOutputDTO> ensClassifications;
    /** Active security measures. */
    private List<AppSecurityMeasureOutputDTO> measures;
    /** Active security risks. */
    private List<AppSecurityRiskOutputDTO> risks;
    /** Active role assignments. */
    private List<AppRoleOutputDTO> roles;
    /** Active web contexts. */
    private List<AppWebContextOutputDTO> webContexts;

    // --- Accessibilitat ---

    /** Accessibility record. */
    private AppAccessibilityOutputDTO accessibility;

    // --- Dades ---

    /** Data record: the URLs are the ones typed in by hand, {@code null} where a tab uses the default one. */
    private AppDataOutputDTO data;

    // --- Integració ---

    /** Anchor of the tab, with its observation. */
    private AppIntegrationOutputDTO integration;
    /** Active connections. */
    private List<AppIntegrationConnectionOutputDTO> connections;

    // --- Documentació ---

    /** Active documents. */
    private List<AppDocumentationAttachmentSimpleOutputDTO> documents;
    /** Active links. */
    private List<AppDocumentationLinkOutputDTO> links;
}
