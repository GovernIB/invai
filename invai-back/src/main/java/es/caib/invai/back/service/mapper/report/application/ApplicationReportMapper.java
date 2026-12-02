package es.caib.invai.back.service.mapper.report.application;

import es.caib.invai.back.interna.report.application.DTO.ApplicationReportOutputDTO;
import es.caib.invai.back.service.mapper.application.accessibility.AppAccessibilityMapper;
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
import es.caib.invai.back.service.mapper.maintenance.general.category.CategoryMapper;
import es.caib.invai.back.service.mapper.maintenance.general.commission.CommissionMapper;
import es.caib.invai.back.service.mapper.maintenance.general.field.FieldMapper;
import es.caib.invai.back.service.mapper.maintenance.general.systemType.SystemTypeMapper;
import es.caib.invai.back.service.model.report.application.ApplicationReport;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

/**
 * MapStruct mapper converting an {@link ApplicationReport} into its outbound row. Every tab is
 * converted by the mapper the tab itself uses, so a record looks the same here as in its tab.
 * The administrative unit and the authorization types of each authorized are not mapped here: the
 * facade fills them.
 *
 * @since 1.0.8
 */
@Mapper(componentModel = "spring", uses = {
        CategoryMapper.class, SystemTypeMapper.class, FieldMapper.class, CommissionMapper.class,
        AppResponsibleMapper.class, AppAuthorizedMapper.class,
        AppInformationSystemDbMapper.class, AppSystemMapper.class, AppDatabaseMapper.class,
        AppDevelopmentMapper.class, AppProviderMapper.class, AppTechnologyMapper.class,
        AppSecurityMapper.class, AppEnsClassificationMapper.class, AppSecurityMeasureMapper.class,
        AppSecurityRiskMapper.class, AppRoleMapper.class, AppWebContextMapper.class,
        AppAccessibilityMapper.class, AppDataMapper.class,
        AppIntegrationMapper.class, AppIntegrationConnectionMapper.class,
        AppDocumentationAttachmentMapper.class, AppLinkMapper.class
})
public interface ApplicationReportMapper {

    /**
     * Converts a report of an application into its outbound row.
     *
     * @param report the report to convert
     * @return the row
     */
    @Mapping(target = "id", source = "application.id")
    @Mapping(target = "code", source = "application.code")
    @Mapping(target = "prefix", source = "application.prefix")
    @Mapping(target = "name", source = "application.name")
    @Mapping(target = "description", source = "application.description")
    @Mapping(target = "status", source = "application.status")
    @Mapping(target = "expirationDate", source = "application.expirationDate")
    @Mapping(target = "dir3Mismatch", source = "application.dir3Mismatch")
    @Mapping(target = "category", source = "application.category")
    @Mapping(target = "systemType", source = "application.systemType")
    @Mapping(target = "field", source = "application.field")
    @Mapping(target = "commission", source = "application.csCommission")
    @Mapping(target = "admUnit", ignore = true)
    @Mapping(target = "systemDatabase", source = "systemDatabase")
    ApplicationReportOutputDTO toResponse(ApplicationReport report);
}
