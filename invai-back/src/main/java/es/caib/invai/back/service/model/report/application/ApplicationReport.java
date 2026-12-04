package es.caib.invai.back.service.model.report.application;

import es.caib.invai.back.service.model.application.accessibility.AppAccessibility;
import es.caib.invai.back.service.model.application.core.Application;
import es.caib.invai.back.service.model.application.data.AppData;
import es.caib.invai.back.service.model.application.development.core.AppDevelopment;
import es.caib.invai.back.service.model.application.development.provider.AppProvider;
import es.caib.invai.back.service.model.application.development.technology.AppTechnology;
import es.caib.invai.back.service.model.application.documentation.attachment.AppDocumentationAttachment;
import es.caib.invai.back.service.model.application.documentation.link.AppLink;
import es.caib.invai.back.service.model.application.integration.connection.AppIntegrationConnection;
import es.caib.invai.back.service.model.application.integration.core.AppIntegration;
import es.caib.invai.back.service.model.application.responsibleAuthorized.authorized.AppAuthorized;
import es.caib.invai.back.service.model.application.responsibleAuthorized.responsible.AppResponsible;
import es.caib.invai.back.service.model.application.security.core.AppSecurity;
import es.caib.invai.back.service.model.application.security.ensClassification.AppEnsClassification;
import es.caib.invai.back.service.model.application.security.measure.AppSecurityMeasure;
import es.caib.invai.back.service.model.application.security.risk.AppSecurityRisk;
import es.caib.invai.back.service.model.application.security.role.AppRole;
import es.caib.invai.back.service.model.application.security.webContext.AppWebContext;
import es.caib.invai.back.service.model.application.system_database.core.AppInformationSystemDb;
import es.caib.invai.back.service.model.application.system_database.database.AppDatabase;
import es.caib.invai.back.service.model.application.system_database.system.AppSystem;
import es.caib.invai.back.service.model.maintenance.responsible.authorizationType.AuthorizationType;
import lombok.Getter;
import lombok.Setter;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Everything the applications report knows about one application: the application itself and, tab
 * by tab, its active records. A tab that has no record yet is {@code null} (or an empty list).
 *
 * @since 1.0.8
 */
@Getter
@Setter
public class ApplicationReport {

    /** The application. */
    private Application application;

    /** Responsables tab: the active responsibles. */
    private List<AppResponsible> responsibles = new ArrayList<>();
    /** Responsables tab: the active authorized. */
    private List<AppAuthorized> authorizeds = new ArrayList<>();
    /** Responsables tab: the authorization types of each active authorized, by the identifier of the authorized. */
    private Map<Long, List<AuthorizationType>> authorizationTypesByAuthorizedId = new HashMap<>();

    /** Sistemes i bases de dades tab: the anchor, with its observation. */
    private AppInformationSystemDb systemDatabase;
    /** Sistemes i bases de dades tab: the active systems. */
    private List<AppSystem> systems = new ArrayList<>();
    /** Sistemes i bases de dades tab: the active databases. */
    private List<AppDatabase> databases = new ArrayList<>();

    /** Desenvolupament tab: the development record. */
    private AppDevelopment development;
    /** Desenvolupament tab: the active providers. */
    private List<AppProvider> providers = new ArrayList<>();
    /** Desenvolupament tab: the active technologies. */
    private List<AppTechnology> technologies = new ArrayList<>();

    /** Seguretat tab: the anchor, with its observation. */
    private AppSecurity security;
    /** Seguretat tab: the active ENS classifications. */
    private List<AppEnsClassification> ensClassifications = new ArrayList<>();
    /** Seguretat tab: the active security measures. */
    private List<AppSecurityMeasure> measures = new ArrayList<>();
    /** Seguretat tab: the active security risks. */
    private List<AppSecurityRisk> risks = new ArrayList<>();
    /** Seguretat tab: the active role assignments. */
    private List<AppRole> roles = new ArrayList<>();
    /** Seguretat tab: the active web contexts. */
    private List<AppWebContext> webContexts = new ArrayList<>();

    /** Accessibilitat tab. */
    private AppAccessibility accessibility;

    /** Dades tab: the anchor, with the URLs typed in by hand. */
    private AppData data;

    /** Integració tab: the anchor, with its observation. */
    private AppIntegration integration;
    /** Integració tab: the active connections. */
    private List<AppIntegrationConnection> connections = new ArrayList<>();

    /** Documentació tab: the active documents, each with its current file (without the content). */
    private List<AppDocumentationAttachment> documents = new ArrayList<>();
    /** Documentació tab: the active links. */
    private List<AppLink> links = new ArrayList<>();
}
