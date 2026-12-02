package es.caib.invai.back.utils;

/**
 * <p>Global shared immutable constant registry catalog dictionary.</p>
 * <p>Consolidates security group security identifier strings, system operational thresholds,
 * internationalization resource bundle property keys, and structured domain error mappings
 * adhering to the corporate GOIB/CAIB regulatory architecture standards.</p>

 * @since 1.0.1
 */
public interface Constants {

    // =========================================================================
    // GLOBAL CONFIGURATIONS & AUDIT SYSTEM KEYS
    // =========================================================================

    /**
     * Mandatory physical lower size constraint threshold evaluated during dynamic text asset code parsing.
     */
    int CODE_MIN_LENGTH = 4;

    /**
     * Upper size constraint for {@code Application.code}, matching the {@code INV_APPLICATION.CODE
     * VARCHAR2(10 CHAR)} column so bean validation rejects an oversized code before it ever reaches
     * the database.
     */
    int APPLICATION_CODE_MAX_LENGTH = 10;

    // =========================================================================
    // ROLES AND METHOD SECURITY
    // =========================================================================

    /** Role of every user of the application: list and detail of applications, documentation and the DIR3 consultation. */
    String ROLE_USER = "INV_USER";

    /** Role of the systems team: systems and databases tab and its maintenances; also writes the responsibles tab. */
    String ROLE_SISTEMES = "INV_SISTEMES";

    /** Role of the development team: development tab and its maintenances. */
    String ROLE_DESENVO = "INV_DESENVO";

    /** Role of the security team: security tab and its maintenances; also writes the responsibles tab. */
    String ROLE_SEGURETAT = "INV_SEGURETAT";

    /** Role of the data team: open data and reuse tab. */
    String ROLE_DADES = "INV_DADES";

    /** Role of the integrations: the integration tab and its maintenance (plus what every role can use). */
    String ROLE_WS = "INV_WS";

    /** Role of the accessibility team: accessibility tab and its maintenances. */
    String ROLE_ACCESIBILITAT = "INV_ACCESIBILITAT";

    /** Role with access to everything. */
    String ROLE_SUPER = "INV_SUPER";

    /** Every role of the application; a user with none of them can't use it. */
    String[] ALL_ROLES = {ROLE_USER, ROLE_SISTEMES, ROLE_DESENVO, ROLE_SEGURETAT, ROLE_DADES, ROLE_WS, ROLE_ACCESIBILITAT, ROLE_SUPER};

    /**
     * Method security expressions, one per group of roles. {@code INV_SUPER} is in every group.
     * The controllers use them in {@code @PreAuthorize} and {@code AuthController} evaluates them to
     * tell the front which areas the user can use, so both always agree.
     */
    String PRE_AUTH_SUPER = "hasRole('" + ROLE_SUPER + "')";
    String PRE_AUTH_ANY_ROLE = "hasAnyRole('" + ROLE_USER + "','" + ROLE_SISTEMES + "','" + ROLE_DESENVO + "','" + ROLE_SEGURETAT
            + "','" + ROLE_DADES + "','" + ROLE_WS + "','" + ROLE_ACCESIBILITAT + "','" + ROLE_SUPER + "')";
    String PRE_AUTH_SYSTEMS = "hasAnyRole('" + ROLE_SUPER + "','" + ROLE_SISTEMES + "')";
    String PRE_AUTH_INTEGRATION = "hasAnyRole('" + ROLE_SUPER + "','" + ROLE_WS + "')";
    String PRE_AUTH_DEVELOPMENT = "hasAnyRole('" + ROLE_SUPER + "','" + ROLE_DESENVO + "')";
    String PRE_AUTH_SECURITY = "hasAnyRole('" + ROLE_SUPER + "','" + ROLE_SEGURETAT + "')";
    String PRE_AUTH_DATA = "hasAnyRole('" + ROLE_SUPER + "','" + ROLE_DADES + "')";
    String PRE_AUTH_ACCESSIBILITY = "hasAnyRole('" + ROLE_SUPER + "','" + ROLE_ACCESIBILITAT + "')";

    /** Responsibles tab (and the DIR3 manual validation): who can change it. */
    String PRE_AUTH_RESPONSIBLE_WRITE = "hasAnyRole('" + ROLE_SUPER + "','" + ROLE_SEGURETAT + "','" + ROLE_SISTEMES + "')";

    /** Responsibles tab: who can read it; neither {@code INV_USER} nor {@code INV_WS} can. */
    String PRE_AUTH_RESPONSIBLE_READ = "hasAnyRole('" + ROLE_SUPER + "','" + ROLE_SISTEMES + "','" + ROLE_DESENVO + "','" + ROLE_SEGURETAT
            + "','" + ROLE_DADES + "','" + ROLE_ACCESIBILITAT + "')";

    /**
     * Fallback literal name string assigned to system-driven historical lifecycle audit events.
     */
    String  SYSTEM_USER_FALLBACK = "SYSTEM";

    /**
     * Developer-facing message (not a message key) of the error raised when a background job of a user is created
     * without the user's login authentication, which would turn it into a job of the system.
     */
    String MSG_JOB_USER_WITHOUT_LOGIN = "A job of a user needs the user's login authentication";

    /**
     * Server type lookup discriminator code identifying servers intended to host database engines.
     */
    String SERVER_TYPE_CODE_DATABASE = "DATABASE";

    /**
     * Server type lookup discriminator code identifying servers intended to host application instances.
     */
    String SERVER_TYPE_CODE_APPLICATION = "APPLICATION";

    // =========================================================================
    // TRANSLATION BUNDLE KEYS (jakarta.validation / message.properties)
    // =========================================================================

    // --- 1. APPLICATION VALIDATIONS ---
    String VALIDATION_APPLICATION_CATEGORY_ID = "validation.application.categoryId";
    String VALIDATION_APPLICATION_CODE = "validation.application.code";
    String VALIDATION_APPLICATION_CS_COMMISSION_ID = "validation.application.csCommissionId";
    String VALIDATION_APPLICATION_DEFAULT = "validation.application.default";
    String VALIDATION_APPLICATION_FIELD_ID = "validation.application.fieldId";
    String VALIDATION_APPLICATION_NAME = "validation.application.name";
    String VALIDATION_APPLICATION_PREFIX = "validation.application.prefix";
    String VALIDATION_APPLICATION_STATUS_ID = "validation.application.statusId";
    String VALIDATION_APPLICATION_SYSTEM_TYPE_ID = "validation.application.systemTypeId";
    String VALIDATION_APPLICATION_TITLE = "validation.application.title";

    /** Generic client-facing message for an unhandled persistence-layer failure; never exposes the raw DB error. */
    String ERR_PERSISTENCE_GENERIC = "exception.persistence.generic";

    /** Generic client-facing message for any otherwise-unhandled server-side exception. */
    String ERR_UNEXPECTED_GENERIC = "exception.unexpected.generic";

    /** Client-facing message for a request the logged user has no permission to do. */
    String ERR_ACCESS_DENIED = "exception.access.denied";

    /** Client-facing message for a request whose route/path matches no controller or static resource. */
    String ERR_RESOURCE_NOT_FOUND = "exception.resource.notfound";

    /** Client-facing message (with the parameter name as {0}) for a request parameter that couldn't be converted to the expected type. */
    String ERR_INVALID_PARAMETER_FORMAT = "exception.parameter.invalidformat";

    /** Client-facing message (with the parameter name as {0}) for a missing required request parameter. */
    String ERR_MISSING_REQUIRED_PARAMETER = "exception.parameter.missing";

    /** Client-facing message for a request body that could not be parsed (malformed JSON, wrong type, etc). */
    String ERR_MALFORMED_REQUEST_BODY = "exception.request.malformedbody";

    /** Client-facing message for a request whose Content-Type the resource does not accept (e.g. an upload that is not multipart/form-data). */
    String ERR_UNSUPPORTED_MEDIA_TYPE = "exception.request.unsupportedmediatype";

    /** Client-facing message for a request whose HTTP method the resource does not accept (e.g. a GET on an endpoint that is a POST). */
    String ERR_METHOD_NOT_ALLOWED = "exception.request.methodnotallowed";

    // --- 2. CATEGORY VALIDATIONS ---
    String VALIDATION_CATEGORY_NAME_ES_REQUIRED = "validation.category.nameEs.required";
    String VALIDATION_CATEGORY_NAME_ES_SIZE = "validation.category.nameEs.size";
    String VALIDATION_CATEGORY_NAME_REQUIRED = "validation.category.name.required";
    String VALIDATION_CATEGORY_NAME_SIZE = "validation.category.name.size";

    // --- 3. FIELD VALIDATIONS ---
    String VALIDATION_FIELD_NAME_ES_REQUIRED = "validation.field.nameEs.required";
    String VALIDATION_FIELD_NAME_ES_SIZE = "validation.field.nameEs.size";
    String VALIDATION_FIELD_NAME_REQUIRED = "validation.field.name.required";
    String VALIDATION_FIELD_NAME_SIZE = "validation.field.name.size";

    // --- 5. COMMISSION VALIDATIONS ---
    String VALIDATION_COMMISSION_APPROVAL_DATE_REQUIRED = "validation.commission.approvalDate.required";
    String VALIDATION_COMMISSION_EXPEDIENT_NUMBER_REQUIRED = "validation.commission.expedientNumber.required";
    String VALIDATION_COMMISSION_EXPEDIENT_NUMBER_SIZE = "validation.commission.expedientNumber.size";
    String VALIDATION_COMMISSION_NAME_ES_REQUIRED = "validation.commission.nameEs.required";
    String VALIDATION_COMMISSION_NAME_ES_SIZE = "validation.commission.nameEs.size";
    String VALIDATION_COMMISSION_NAME_REQUIRED = "validation.commission.name.required";
    String VALIDATION_COMMISSION_NAME_SIZE = "validation.commission.name.size";
    String VALIDATION_COMMISSION_TYPE_REQUIRED = "validation.commission.commissionType.required";

    // --- 6. SYSTEM TYPE VALIDATIONS ---
    String VALIDATION_SYSTEMTYPE_NAME_ES_REQUIRED = "validation.systemtype.nameEs.required";
    String VALIDATION_SYSTEMTYPE_NAME_ES_SIZE = "validation.systemtype.nameEs.size";
    String VALIDATION_SYSTEMTYPE_NAME_REQUIRED = "validation.systemtype.name.required";
    String VALIDATION_SYSTEMTYPE_NAME_SIZE = "validation.systemtype.name.size";

    // --- 7. DATABASE VALIDATIONS ---
    String VALIDATION_DATABASE_DATABASE_TYPE_ID = "validation.database.databaseTypeId";
    String VALIDATION_DATABASE_PORT = "validation.database.port";
    String VALIDATION_DATABASE_SERVER = "validation.database.server";
    String VALIDATION_DATABASE_SERVICE = "validation.database.service";
    String VALIDATION_DATABASE_SERVICE_OVERFLOW = "validation.database.service.overflow";

    // --- 8. SYSTEM VALIDATIONS ---
    String VALIDATION_SYSTEM_INSTANCE = "validation.system.instance";
    String VALIDATION_SYSTEM_INSTANCE_OVERFLOW = "validation.system.instance.overflow";
    String VALIDATION_SYSTEM_SERVER_ID = "validation.system.serverId";
    String VALIDATION_SYSTEM_PORT = "validation.system.port";
    String VALIDATION_SYSTEM_PORT_OUT_OF_BOUNDS = "validation.system.port.outofbounds";
    String VALIDATION_SYSTEM_VERSION = "validation.system.version";
    String VALIDATION_SYSTEM_VERSION_OVERFLOW = "validation.system.version.overflow";

    // --- 9. ENVIRONMENT VALIDATIONS ---
    String VALIDATION_ENVIRONMENT_CODE = "validation.environment.code";
    String VALIDATION_ENVIRONMENT_CODE_OVERFLOW = "validation.environment.code.overflow";
    String VALIDATION_ENVIRONMENT_NAME = "validation.environment.name";
    String VALIDATION_ENVIRONMENT_NAME_OVERFLOW = "validation.environment.name.overflow";
    String VALIDATION_ENVIRONMENT_NAME_ES = "validation.environment.name_es";
    String VALIDATION_ENVIRONMENT_NAME_ES_OVERFLOW = "validation.environment.name_es.overflow";

    // --- 10. APPLICATION-SYSTEM LINK VALIDATIONS ---
    String VALIDATION_APPLICATIONSYSTEM_INFORMATION_SYSTEM_DB = "validation.applicationsystem.informationSystemDbId";
    String VALIDATION_APPLICATIONSYSTEM_SYSTEM = "validation.applicationsystem.system";

    // --- 11. APPLICATION-DATABASE LINK VALIDATIONS ---
    String VALIDATION_APPDATABASE_INFORMATION_SYSTEM_DB_ID = "validation.appdatabase.informationSystemDbId";
    String VALIDATION_APPDATABASE_DATABASE_ID = "validation.appdatabase.databaseId";

    // --- 12. APPLICATION SECURITY / INFORMATION SYSTEM DATABASE ANCHOR VALIDATIONS ---
    String VALIDATION_APP_SECURITY_APPLICATION_ID = "validation.appsecurity.applicationId";
    String VALIDATION_APP_INFORMATION_SYSTEM_DB_APPLICATION_ID = "validation.appinformationsystemdb.applicationId";
    String VALIDATION_APPDATA_APPLICATIONID = "validation.appdata.applicationId";
    String VALIDATION_APPINTEGRATION_APPLICATIONID = "validation.appintegration.applicationId";
    String VALIDATION_APPINTEGRATIONCONNECTION_APPINTEGRATIONID = "validation.appintegrationconnection.appIntegrationId";
    String VALIDATION_APPINTEGRATIONCONNECTION_TECHNOLOGYID = "validation.appintegrationconnection.technologyId";
    String VALIDATION_APPINTEGRATIONCONNECTION_USERNAME = "validation.appintegrationconnection.username";
    String VALIDATION_APPINTEGRATIONCONNECTION_REQUIREDROLES = "validation.appintegrationconnection.requiredRoles";
    String VALIDATION_APPDATA_URL_OVERFLOW = "validation.appdata.url.overflow";
    String VALIDATION_APPDATA_URL_INVALID = "validation.appdata.url.invalid";

    // --- 13. APPLICATION DEVELOPMENT VALIDATIONS ---
    String VALIDATION_DEVELOPMENT_APPLICATION_ID = "validation.development.applicationId";
    String VALIDATION_DEVELOPMENT_ENVIRONMENT_ID = "validation.development.environmentId";
    String VALIDATION_DEVELOPMENT_MODALITY_ID = "validation.development.modalityId";
    String VALIDATION_DEVELOPMENT_CODE_REQUIRED = "validation.development.code.required";
    String VALIDATION_DEVELOPMENT_CODE_OVERFLOW = "validation.development.code.overflow";
    String VALIDATION_DEVELOPMENT_STANDARD_ADAPTION_ID = "validation.development.standardAdaptionId";
    String VALIDATION_DEVELOPMENT_REVISION_DATE = "validation.development.revisionDate";

    // --- 14. APPLICATION DEVELOPMENT PROVIDER VALIDATIONS ---
    String VALIDATION_PROVIDER_APP_DEVELOPMENT_ID = "validation.provider.appDevelopmentId";
    String VALIDATION_PROVIDER_COMPANY_NAME_REQUIRED = "validation.provider.companyName.required";
    String VALIDATION_PROVIDER_COMPANY_NAME_OVERFLOW = "validation.provider.companyName.overflow";

    // --- 15. APPLICATION DEVELOPMENT TECHNOLOGY VALIDATIONS ---
    String VALIDATION_TECHNOLOGY_APP_DEVELOPMENT_ID = "validation.technology.appDevelopmentId";
    String VALIDATION_TECHNOLOGY_VERSION_REQUIRED = "validation.technology.version.required";
    String VALIDATION_TECHNOLOGY_VERSION_OVERFLOW = "validation.technology.version.overflow";
    String VALIDATION_TECHNOLOGY_ARCHITECTURE_REQUIRED = "validation.technology.architecture.required";
    String VALIDATION_TECHNOLOGY_ARCHITECTURE_OVERFLOW = "validation.technology.architecture.overflow";

    // --- 16. SERVER VALIDATIONS ---
    String VALIDATION_SERVER_NAME = "validation.server.name";
    String VALIDATION_SERVER_NAME_OVERFLOW = "validation.server.name.overflow";
    String VALIDATION_SERVER_ENVIRONMENT_ID = "validation.server.environmentId";
    String VALIDATION_SERVER_SERVER_TYPE_ID = "validation.server.serverTypeId";

    // --- 17. DATABASE VENDOR VALIDATIONS ---
    String VALIDATION_DATABASEVENDOR_NAME = "validation.databasevendor.name";
    String VALIDATION_DATABASEVENDOR_NAME_OVERFLOW = "validation.databasevendor.name.overflow";
    String VALIDATION_DATABASEVENDOR_DEFAULT_PORT = "validation.databasevendor.defaultPort";

    // --- 18. ROLE VALIDATIONS ---
    String VALIDATION_ROLE_NAME_REQUIRED = "validation.role.name.required";
    String VALIDATION_ROLE_NAME_SIZE = "validation.role.name.size";
    String VALIDATION_ROLE_NAME_ES_SIZE = "validation.role.nameEs.size";

    // --- 19. LAYER VALIDATIONS ---
    String VALIDATION_LAYER_NAME_REQUIRED = "validation.layer.name.required";
    String VALIDATION_LAYER_NAME_SIZE = "validation.layer.name.size";

    // --- 20. TECHNOLOGY CATALOG VALIDATIONS ---
    String VALIDATION_TECHNOLOGYCATALOG_NAME_REQUIRED = "validation.technologycatalog.name.required";
    String VALIDATION_TECHNOLOGYCATALOG_NAME_SIZE = "validation.technologycatalog.name.size";
    String VALIDATION_TECHNOLOGYCATALOG_LAYER_ID = "validation.technologycatalog.layerId";

    // --- 21. APPLICATION DEVELOPMENT PROVIDER / TECHNOLOGY FK VALIDATIONS ---
    String VALIDATION_TECHNOLOGY_LAYER_ID = "validation.technology.layerId";
    String VALIDATION_TECHNOLOGY_TECHNOLOGY_ID = "validation.technology.technologyId";

    // --- 22. COMPANY VALIDATIONS ---
    String VALIDATION_COMPANY_NAME_REQUIRED = "validation.company.name.required";
    String VALIDATION_COMPANY_NAME_SIZE = "validation.company.name.size";
    String VALIDATION_COMPANY_NIF_SIZE = "validation.company.nif.size";

    // --- 23. PERSON VALIDATIONS ---
    String VALIDATION_PERSON_FIRSTNAME_REQUIRED = "validation.person.firstname.required";
    String VALIDATION_PERSON_FIRSTNAME_SIZE = "validation.person.firstname.size";
    String VALIDATION_PERSON_LASTNAME_REQUIRED = "validation.person.lastname.required";
    String VALIDATION_PERSON_LASTNAME_SIZE = "validation.person.lastname.size";
    String VALIDATION_PERSON_EMAIL_REQUIRED = "validation.person.email.required";
    String VALIDATION_PERSON_EMAIL_SIZE = "validation.person.email.size";

    // --- 24. AUTHORIZATION TYPE VALIDATIONS ---
    String VALIDATION_AUTHORIZATIONTYPE_NAME_REQUIRED = "validation.authorizationtype.name.required";
    String VALIDATION_AUTHORIZATIONTYPE_NAME_SIZE = "validation.authorizationtype.name.size";
    String VALIDATION_AUTHORIZATIONTYPE_NAME_ES_REQUIRED = "validation.authorizationtype.nameEs.required";
    String VALIDATION_AUTHORIZATIONTYPE_NAME_ES_SIZE = "validation.authorizationtype.nameEs.size";

    // --- 26. APPLICATION RESPONSIBLE VALIDATIONS ---
    String VALIDATION_APPRESPONSIBLE_APP_RESPONSIBLE_AUTHORIZED_ID = "validation.appresponsible.appResponsibleAuthorizedId";
    String VALIDATION_APPRESPONSIBLE_RESPONSIBLE_TYPE_ID = "validation.appresponsible.responsibleTypeId";

    // --- 27. APPLICATION AUTHORIZED VALIDATIONS ---
    String VALIDATION_APPAUTHORIZED_APP_RESPONSIBLE_AUTHORIZED_ID = "validation.appauthorized.appResponsibleAuthorizedId";
    String VALIDATION_APPAUTHORIZED_AUTHORIZATION_TYPE_IDS = "validation.appauthorized.authorizationTypeIds";

    // --- 28. ROLE TRANSFER VALIDATIONS ---
    String VALIDATION_ROLETRANSFER_ITEMS = "validation.roletransfer.items";
    String VALIDATION_ROLETRANSFER_ITEM_ID = "validation.roletransfer.item.id";
    String VALIDATION_ROLETRANSFER_ITEM_TYPE = "validation.roletransfer.item.type";

    // --- 29. IDENTITY PROVIDER VALIDATIONS ---
    String VALIDATION_IDENTITYPROVIDER_NAME_REQUIRED = "validation.identityprovider.name.required";
    String VALIDATION_IDENTITYPROVIDER_NAME_SIZE = "validation.identityprovider.name.size";

    // --- 30. PERSONAL DATA PROCESSING VALIDATIONS ---
    String VALIDATION_PERSONALDATAPROCESSING_NAME_REQUIRED = "validation.personaldataprocessing.name.required";
    String VALIDATION_PERSONALDATAPROCESSING_NAME_SIZE = "validation.personaldataprocessing.name.size";
    String VALIDATION_PERSONALDATAPROCESSING_NAME_ES_REQUIRED = "validation.personaldataprocessing.nameEs.required";
    String VALIDATION_PERSONALDATAPROCESSING_NAME_ES_SIZE = "validation.personaldataprocessing.nameEs.size";

    // --- 31. WEB CONTEXT VALIDATIONS ---
    String VALIDATION_WEBCONTEXT_NAME_REQUIRED = "validation.webcontext.name.required";
    String VALIDATION_WEBCONTEXT_NAME_SIZE = "validation.webcontext.name.size";
    String VALIDATION_WEBCONTEXT_NAME_ES_REQUIRED = "validation.webcontext.nameEs.required";
    String VALIDATION_WEBCONTEXT_NAME_ES_SIZE = "validation.webcontext.nameEs.size";

    // --- 32. DIR3 MANUAL VALIDATION VALIDATIONS ---
    String VALIDATION_DIR3VALIDATION_REASON_REQUIRED = "validation.dir3validation.reason.required";

    // --- 33. APPLICATION WEB CONTEXT VALIDATION VALIDATIONS ---
    String VALIDATION_APPWEBCONTEXT_VALIDATE_REASON_REQUIRED = "validation.appwebcontext.validate.reason.required";

    // --- 34. EXTERNAL SYSTEM VALIDATIONS ---
    String VALIDATION_EXTERNALSYSTEM_NAME_REQUIRED = "validation.externalsystem.name.required";
    String VALIDATION_EXTERNALSYSTEM_NAME_SIZE = "validation.externalsystem.name.size";
    String VALIDATION_EXTERNALSYSTEM_COMPANY_ID_REQUIRED = "validation.externalsystem.companyId.required";

    // --- 35. DOCUMENT CATEGORY VALIDATIONS ---
    String VALIDATION_DOCUMENTCATEGORY_NAME_REQUIRED = "validation.documentcategory.name.required";
    String VALIDATION_DOCUMENTCATEGORY_NAME_SIZE = "validation.documentcategory.name.size";
    String VALIDATION_DOCUMENTCATEGORY_NAME_ES_REQUIRED = "validation.documentcategory.nameEs.required";
    String VALIDATION_DOCUMENTCATEGORY_NAME_ES_SIZE = "validation.documentcategory.nameEs.size";
    String VALIDATION_DOCROLEPERM_ITEMS = "validation.documentrolepermission.items";
    String VALIDATION_DOCROLEPERM_ROLE_ID_REQUIRED = "validation.documentrolepermission.roleId.required";
    String VALIDATION_DOCROLEPERM_PERMISSION_REQUIRED = "validation.documentrolepermission.permission.required";
    String VALIDATION_DOCUMENTATION_APPLICATION_REQUIRED = "validation.documentation.application.required";
    String VALIDATION_DOCUMENTATION_TITLE_REQUIRED = "validation.documentation.title.required";
    String VALIDATION_DOCUMENTATION_TITLE_SIZE = "validation.documentation.title.size";
    String VALIDATION_DOCUMENTATION_CATEGORY_REQUIRED = "validation.documentation.category.required";
    String VALIDATION_DOCUMENTATION_STATUS_REQUIRED = "validation.documentation.status.required";
    String VALIDATION_DOCUMENTATION_ATTACHMENT_VERSION_LABEL_REQUIRED = "validation.documentation.attachment.versionLabel.required";
    String VALIDATION_DOCUMENTATION_ATTACHMENT_VERSION_LABEL_SIZE = "validation.documentation.attachment.versionLabel.size";
    String VALIDATION_DOCUMENTATION_ATTACHMENT_CHANGE_NOTE_SIZE = "validation.documentation.attachment.changeNote.size";
    String VALIDATION_DOCUMENTATION_METADATA_KEY_REQUIRED = "validation.documentation.metadata.key.required";
    String VALIDATION_DOCUMENTATION_METADATA_KEY_SIZE = "validation.documentation.metadata.key.size";
    String VALIDATION_DOCUMENTATION_METADATA_VALUE_REQUIRED = "validation.documentation.metadata.value.required";
    String VALIDATION_DOCUMENTATION_METADATA_VALUE_SIZE = "validation.documentation.metadata.value.size";
    String VALIDATION_LINK_APPLICATION_REQUIRED = "validation.link.application.required";
    String VALIDATION_LINK_TITLE_REQUIRED = "validation.link.title.required";
    String VALIDATION_LINK_TITLE_SIZE = "validation.link.title.size";
    String VALIDATION_LINK_DESCRIPTION_SIZE = "validation.link.description.size";
    String VALIDATION_LINK_CATEGORY_REQUIRED = "validation.link.category.required";
    String VALIDATION_LINK_URL_REQUIRED = "validation.link.url.required";
    String VALIDATION_LINK_URL_SIZE = "validation.link.url.size";
    String VALIDATION_LINK_URL_INVALID = "validation.link.url.invalid";
    String VALIDATION_EMAIL_APPLICATION_REQUIRED = "validation.email.application.required";
    String VALIDATION_EMAIL_RECIPIENTS_REQUIRED = "validation.email.recipients.required";
    String VALIDATION_EMAIL_RECIPIENTS_SIZE = "validation.email.recipients.size";
    String VALIDATION_EMAIL_RECIPIENT_INVALID = "validation.email.recipient.invalid";
    String VALIDATION_EMAIL_RECIPIENT_SIZE = "validation.email.recipient.size";
    String VALIDATION_EMAIL_SUBJECT_REQUIRED = "validation.email.subject.required";
    String VALIDATION_EMAIL_SUBJECT_SIZE = "validation.email.subject.size";
    String VALIDATION_EMAIL_SUBJECT_INVALID = "validation.email.subject.invalid";
    String VALIDATION_EMAIL_MESSAGE_SIZE = "validation.email.message.size";
    String VALIDATION_EMAIL_DOCUMENT_REQUIRED = "validation.email.document.required";
    String VALIDATION_EMAIL_VERSION_REQUIRED = "validation.email.version.required";

    // =========================================================================
    // EXCEPTION TRANSLATION BUNDLE KEYS (Business Rules Exceptions)
    // =========================================================================

    // --- APPLICATION ERRORS ---
    String ERR_APP_ACTIVE = "exception.application.active";
    String ERR_APP_NOT_ACTIVE = "exception.application.notactive";
    String ERR_APP_NOT_FOUND = "exception.application.notfound";
    String ERR_APP_SOFFID_ROLES_UNAVAILABLE = "exception.application.soffidrolesunavailable";
    String ERR_DIR3AUDIT_SESSION = "exception.dir3audit.session";
    String ERR_DIR3AUDIT_SOFFID = "exception.dir3audit.soffid";
    String ERR_DIR3AUDIT_SERVICE_ACCOUNT = "exception.dir3audit.serviceaccount";
    String ERR_APPLICATION_CODE_SIZE = "exception.application.codesize";
    String ERR_APPLICATION_NAME_OVERFLOW = "exception.application.name.overflow";
    String ERR_APPLICATION_PREFIX_OVERFLOW = "exception.application.prefix.overflow";
    String ERR_CODE_DUPLICATED = "exception.application.codeduplicated";
    String ERR_CODE_OWNED_BY_OTHER = "exception.application.codeowned";
    String ERR_PREFIX_DUPLICATED = "exception.application.prefixduplicated";
    String ERR_PREFIX_OWNED_BY_OTHER = "exception.application.prefixowned";

    // --- CATEGORY ERRORS ---
    String ERR_CATEGORY_ACTIVE = "exception.category.active";
    String ERR_CATEGORY_DELETE_HAS_DEPENDENCIES = "exception.category.delete.hasdependencies";
    String ERR_CATEGORY_DUPLICATED = "exception.category.duplicated";
    String ERR_CATEGORY_DUPLICATED_ES = "exception.category.duplicatedEs";
    String ERR_CATEGORY_NOT_ACTIVE = "exception.category.notactive";
    String ERR_CATEGORY_NOT_FOUND = "exception.category.notfound";

    // --- FIELD ERRORS ---
    String ERR_FIELD_ACTIVE = "exception.field.active";
    String ERR_FIELD_DELETE_HAS_DEPENDENCIES = "exception.field.delete.hasdependencies";
    String ERR_FIELD_DUPLICATED = "exception.field.duplicated";
    String ERR_FIELD_DUPLICATED_ES = "exception.field.duplicatedEs";
    String ERR_FIELD_NOT_ACTIVE = "exception.field.notactive";
    String ERR_FIELD_NOT_FOUND = "exception.field.notfound";

    // --- ADMINISTRATIVE UNIT (ADMUNIT) ERRORS ---
    String ERR_ADMUNIT_DIR3_UNAVAILABLE = "exception.admunit.dir3.unavailable";
    String ERR_ADMUNIT_NOT_FOUND = "exception.admunit.notfound";
    String ERR_ADMUNIT_ABOVE_DEPARTMENT_LEVEL = "exception.admunit.abovedepartmentlevel";
    String ERR_ADMUNIT_SYNC_IN_PROGRESS = "exception.admunit.sync.inprogress";
    String ERR_ADMUNIT_SYNC_FAILED = "exception.admunit.sync.failed";
    String ERR_ADMUNIT_SYNC_NOT_FOUND = "exception.admunit.sync.notfound";

    // --- COMMISSION ERRORS ---
    String ERR_COMMISSION_ACTIVE = "exception.commission.active";
    String ERR_COMMISSION_DELETE_HAS_DEPENDENCIES = "exception.commission.delete.hasdependencies";
    String ERR_COMMISSION_DUPLICATED = "exception.commission.duplicated";
    String ERR_COMMISSION_DUPLICATED_ES = "exception.commission.duplicatedEs";
    String ERR_COMMISSION_NOT_FOUND = "exception.commission.notfound";
    String ERR_COMMISSION_NOT_ACTIVE = "exception.commission.notactive";

    // --- SYSTEM TYPE ERRORS ---
    String ERR_SYSTEM_TYPE_ACTIVE = "exception.systemtype.active";
    String ERR_SYSTEM_TYPE_DELETE_HAS_DEPENDENCIES = "exception.systemtype.delete.hasdependencies";
    String ERR_SYSTEM_TYPE_DUPLICATED = "exception.systemtype.duplicated";
    String ERR_SYSTEM_TYPE_DUPLICATED_ES = "exception.systemtype.duplicatedEs";
    String ERR_SYSTEM_TYPE_NOT_ACTIVE = "exception.systemtype.notactive";
    String ERR_SYSTEM_TYPE_NOT_FOUND = "exception.systemtype.notfound";

    // --- DATABASE ERRORS ---
    String ERR_DATABASE_ACTIVE = "exception.database.active";
    String ERR_DATABASE_DUPLICATED = "exception.database.duplicated";
    String ERR_DATABASE_NOT_ACTIVE = "exception.database.notactive";
    String ERR_DATABASE_NOT_FOUND = "exception.database.notfound";
    String ERR_DATABASE_SERVER_AND_SERVICE_OWNED_BY_OTHER = "exception.database.serverandservice.owned";
    String ERR_DATABASE_SERVER_TYPE_INVALID = "exception.database.servertype.invalid";

    // --- SYSTEM CORE ERRORS ---
    String ERR_SYSTEM_ACTIVE = "exception.system.active";
    String ERR_SYSTEM_NAME_AND_INSTANCE_DUPLICATED = "exception.system.nameandinstance.duplicated";
    String ERR_SYSTEM_NAME_AND_INSTANCE_OWNED_BY_OTHER = "exception.system.nameandinstance.owned";
    String ERR_SYSTEM_NOT_ACTIVE = "exception.system.notactive";
    String ERR_SYSTEM_NOT_FOUND = "exception.system.notfound";
    String ERR_SYSTEM_SERVER_TYPE_INVALID = "exception.system.servertype.invalid";

    // --- ENVIRONMENT CORE ERRORS ---
    String ERR_ENVIRONMENT_ACTIVE = "exception.environment.active";
    String ERR_ENVIRONMENT_DUPLICATED = "exception.environment.duplicated";
    String ERR_ENVIRONMENT_NOT_FOUND = "exception.environment.notfound";

    // --- APPLICATION SYSTEM LINK ERRORS ---
    String ERR_APPLICATIONSYSTEM_LINK_DUPLICATED = "exception.applicationsystem.duplicated";
    String ERR_APPLICATIONSYSTEM_NOT_ACTIVE = "exception.applicationsystem.notactive";
    String ERR_APPLICATIONSYSTEM_NOT_FOUND = "exception.applicationsystem.notfound";

    // --- APPLICATION DATABASE LINK ERRORS ---
    String ERR_APP_DATABASE_DUPLICATED = "exception.appdatabase.duplicated";
    String ERR_APP_DATABASE_NOT_ACTIVE = "exception.appdatabase.notactive";
    String ERR_APP_DATABASE_NOT_FOUND = "exception.database.notfound";

    // --- APPLICATION INFORMATION SYSTEM DATABASE ERRORS ---
    String ERR_APP_INFORMATION_SYSTEM_DB_NOT_ACTIVE = "exception.appinformationsystemdb.notactive";
    String ERR_APP_INFORMATION_SYSTEM_DB_NOT_FOUND = "exception.appinformationsystemdb.notfound";
    String ERR_APP_INFORMATION_SYSTEM_DB_ALREADY_EXISTS = "exception.appinformationsystemdb.alreadyexists";

    // --- APPLICATION SECURITY ERRORS ---
    String ERR_APP_SECURITY_NOT_ACTIVE = "exception.appsecurity.notactive";
    String ERR_APP_SECURITY_NOT_FOUND = "exception.appsecurity.notfound";
    String ERR_APP_SECURITY_ALREADY_EXISTS = "exception.appsecurity.alreadyexists";

    // --- REPORT ERRORS ---
    String ERR_REPORT_UNKNOWN_COLUMN = "exception.report.unknowncolumn";

    // --- APPLICATION ACCESSIBILITY ERRORS ---
    String ERR_APP_ACCESSIBILITY_NOT_ACTIVE = "exception.appaccessibility.notactive";
    String ERR_APP_ACCESSIBILITY_NOT_FOUND = "exception.appaccessibility.notfound";
    String ERR_APP_ACCESSIBILITY_ALREADY_EXISTS = "exception.appaccessibility.alreadyexists";

    // --- APPLICATION DATA (OPEN DATA / REUSE) ERRORS ---
    String ERR_APP_DATA_NOT_ACTIVE = "exception.appdata.notactive";
    String ERR_APP_DATA_NOT_FOUND = "exception.appdata.notfound";
    String ERR_APP_DATA_ALREADY_EXISTS = "exception.appdata.alreadyexists";
    String ERR_DATA_URL_UNAVAILABLE = "exception.data.url.unavailable";
    String ERR_DATA_TIMEOUT = "exception.data.timeout";

    // --- APPLICATION INTEGRATION ERRORS ---
    String ERR_APP_INTEGRATION_NOT_FOUND = "exception.appintegration.notfound";
    String ERR_APP_INTEGRATION_ALREADY_EXISTS = "exception.appintegration.alreadyexists";
    String ERR_APP_INTEGRATION_CONNECTION_NOT_FOUND = "exception.appintegrationconnection.notfound";
    String ERR_APP_INTEGRATION_CONNECTION_SYSTEM_REQUIRED = "exception.appintegrationconnection.systemrequired";
    String ERR_APP_INTEGRATION_CONNECTION_SYSTEM_AMBIGUOUS = "exception.appintegrationconnection.systemambiguous";
    String ERR_SOFFID_ROLE_NOT_FOUND = "exception.soffidrole.notfound";

    // --- APPLICATION SECURITY ROLE ERRORS ---
    String ERR_APP_ROLE_NOT_ACTIVE = "exception.approle.notactive";
    String ERR_APP_ROLE_NOT_FOUND = "exception.approle.notfound";
    String ERR_APP_ROLE_DUPLICATED = "exception.approle.duplicated";
    String ERR_APP_ROLE_MANUAL_VALIDATION_NOT_ALLOWED = "exception.approle.manualvalidationnotallowed";

    // --- APPLICATION SECURITY WEB CONTEXT ERRORS ---
    String ERR_APP_WEB_CONTEXT_NOT_ACTIVE = "exception.appwebcontext.notactive";
    String ERR_APP_WEB_CONTEXT_NOT_FOUND = "exception.appwebcontext.notfound";
    String ERR_APP_WEB_CONTEXT_ALREADY_VALIDATED = "exception.appwebcontext.alreadyvalidated";
    String ERR_APP_WEB_CONTEXT_NO_SECURITY_ANCHOR = "exception.appwebcontext.nosecurityanchor";

    // --- APPLICATION SECURITY ENS CLASSIFICATION ERRORS ---
    String ERR_APP_ENS_CLASSIFICATION_NOT_ACTIVE = "exception.appensclassification.notactive";
    String ERR_APP_ENS_CLASSIFICATION_NOT_FOUND = "exception.appensclassification.notfound";

    // --- APPLICATION SECURITY RISK ERRORS ---
    String ERR_APP_SECURITY_RISK_NOT_ACTIVE = "exception.appsecurityrisk.notactive";
    String ERR_APP_SECURITY_RISK_NOT_FOUND = "exception.appsecurityrisk.notfound";

    // --- APPLICATION SECURITY MEASURE ERRORS ---
    String ERR_APP_SECURITY_MEASURE_NOT_ACTIVE = "exception.appsecuritymeasure.notactive";
    String ERR_APP_SECURITY_MEASURE_NOT_FOUND = "exception.appsecuritymeasure.notfound";

    // --- APPLICATION DEVELOPMENT ERRORS ---
    String ERR_DEVELOPMENT_NOT_ACTIVE = "exception.development.notactive";
    String ERR_DEVELOPMENT_NOT_FOUND = "exception.development.notfound";
    String ERR_DEVELOPMENT_ALREADY_EXISTS = "exception.development.alreadyexists";

    // --- APPLICATION DEVELOPMENT PROVIDER ERRORS ---
    String ERR_PROVIDER_NOT_ACTIVE = "exception.provider.notactive";
    String ERR_PROVIDER_NOT_FOUND = "exception.provider.notfound";

    // --- APPLICATION DEVELOPMENT TECHNOLOGY ERRORS ---
    String ERR_TECHNOLOGY_NOT_ACTIVE = "exception.technology.notactive";
    String ERR_TECHNOLOGY_NOT_FOUND = "exception.technology.notfound";

    // --- SERVER CORE ERRORS ---
    String ERR_SERVER_ACTIVE = "exception.server.active";
    String ERR_SERVER_DUPLICATED = "exception.server.duplicated";
    String ERR_SERVER_OWNED_BY_OTHER = "exception.server.owned";
    String ERR_SERVER_NOT_ACTIVE = "exception.server.notactive";
    String ERR_SERVER_NOT_FOUND = "exception.server.notfound";

    // --- DATABASE VENDOR CORE ERRORS ---
    String ERR_DATABASEVENDOR_ACTIVE = "exception.databasevendor.active";
    String ERR_DATABASEVENDOR_DUPLICATED = "exception.databasevendor.duplicated";
    String ERR_DATABASEVENDOR_OWNED_BY_OTHER = "exception.databasevendor.owned";
    String ERR_DATABASEVENDOR_NOT_ACTIVE = "exception.databasevendor.notactive";
    String ERR_DATABASEVENDOR_NOT_FOUND = "exception.databasevendor.notfound";

    // --- ROLE CORE ERRORS ---
    String ERR_ROLE_ACTIVE = "exception.role.active";
    String ERR_ROLE_DELETE_HAS_DEPENDENCIES = "exception.role.delete.hasdependencies";
    String ERR_ROLE_DUPLICATED = "exception.role.duplicated";
    String ERR_ROLE_NOT_ACTIVE = "exception.role.notactive";
    String ERR_ROLE_NOT_FOUND = "exception.role.notfound";

    // --- LAYER CORE ERRORS ---
    String ERR_LAYER_ACTIVE = "exception.layer.active";
    String ERR_LAYER_DELETE_HAS_DEPENDENCIES = "exception.layer.delete.hasdependencies";
    String ERR_LAYER_DUPLICATED = "exception.layer.duplicated";
    String ERR_LAYER_NOT_ACTIVE = "exception.layer.notactive";
    String ERR_LAYER_NOT_FOUND = "exception.layer.notfound";

    // --- TECHNOLOGY CATALOG CORE ERRORS ---
    String ERR_TECHNOLOGYCATALOG_ACTIVE = "exception.technologycatalog.active";
    String ERR_TECHNOLOGYCATALOG_DELETE_HAS_DEPENDENCIES = "exception.technologycatalog.delete.hasdependencies";
    String ERR_TECHNOLOGYCATALOG_DUPLICATED = "exception.technologycatalog.duplicated";
    String ERR_TECHNOLOGYCATALOG_NOT_ACTIVE = "exception.technologycatalog.notactive";
    String ERR_TECHNOLOGYCATALOG_NOT_FOUND = "exception.technologycatalog.notfound";

    // --- COMPANY CORE ERRORS ---
    String ERR_COMPANY_ACTIVE = "exception.company.active";
    String ERR_COMPANY_DUPLICATED = "exception.company.duplicated";
    String ERR_COMPANY_NOT_ACTIVE = "exception.company.notactive";
    String ERR_COMPANY_NOT_FOUND = "exception.company.notfound";
    String ERR_COMPANY_HAS_RESPONSIBLE = "exception.company.hasresponsible";
    String ERR_COMPANY_HAS_AUTHORIZED = "exception.company.hasauthorized";

    // --- DOCUMENT CATEGORY CORE ERRORS ---
    String ERR_DOCUMENTCATEGORY_ACTIVE = "exception.documentcategory.active";
    String ERR_DOCUMENTCATEGORY_DUPLICATED = "exception.documentcategory.duplicated";
    String ERR_DOCUMENTCATEGORY_HAS_ACTIVE_SUBCATEGORIES = "exception.documentcategory.hasactivesubcategories";
    String ERR_DOCUMENTCATEGORY_NAME_ES_DUPLICATED = "exception.documentcategory.nameesduplicated";
    String ERR_DOCUMENTCATEGORY_NOT_ACTIVE = "exception.documentcategory.notactive";
    String ERR_DOCUMENTCATEGORY_NOT_CATEGORY = "exception.documentcategory.notcategory";
    String ERR_DOCUMENTCATEGORY_NOT_FOUND = "exception.documentcategory.notfound";
    String ERR_DOCUMENTCATEGORY_PARENT_NOT_ACTIVE = "exception.documentcategory.parentnotactive";
    String ERR_DOCUMENTCATEGORY_PARENT_NOT_CATEGORY = "exception.documentcategory.parentnotcategory";
    String ERR_DOCUMENTCATEGORY_PARENT_NOT_FOUND = "exception.documentcategory.parentnotfound";
    String ERR_DOCUMENTCATEGORY_TYPE_CHANGE_NOT_ALLOWED = "exception.documentcategory.typechangenotallowed";

    // --- DOCUMENT ROLE PERMISSION ERRORS ---
    String ERR_DOCROLEPERM_ROLE_NOT_FOUND = "exception.documentrolepermission.rolenotfound";
    String ERR_DOCROLEPERM_DUPLICATED_ROLE = "exception.documentrolepermission.duplicatedrole";
    String ERR_DOCROLEPERM_UNKNOWN_ROLE = "exception.documentrolepermission.unknownrole";

    // --- INVAI ROLES ---
    /** Prefix of the names of the roles that belong to the INVAI application. */
    String INVAI_ROLE_PREFIX = "INV_";

    /** Prefix that Spring Security adds to the name of a role to build its authority. */
    String ROLE_PREFIX = "ROLE_";

    /** Authority of the role that can do everything with the documents, whatever the permissions table says. */
    String SUPER_AUTHORITY = ROLE_PREFIX + ROLE_SUPER;

    String ERR_DOCUMENTATION_NOT_FOUND = "exception.documentation.notfound";
    String ERR_DOCUMENTATION_NOT_ACTIVE = "exception.documentation.notactive";
    String ERR_DOCUMENTATION_ATTACHMENT_NOT_FOUND = "exception.documentation.attachment.notfound";
    String ERR_DOCUMENTATION_ATTACHMENT_VERSION_DUPLICATED = "exception.documentation.attachment.versionduplicated";
    String ERR_DOCUMENTATION_STATUS_NOT_FOUND = "exception.documentation.statusnotfound";
    String ERR_DOCUMENTATION_CATEGORY_NOT_FOUND = "exception.documentation.categorynotfound";
    String ERR_DOCUMENTATION_CATEGORY_NOT_ACTIVE = "exception.documentation.categorynotactive";
    String ERR_DOCUMENTATION_SUBCATEGORY_NOT_FOUND = "exception.documentation.subcategorynotfound";
    String ERR_DOCUMENTATION_SUBCATEGORY_NOT_ACTIVE = "exception.documentation.subcategorynotactive";
    String ERR_DOCUMENTATION_SUBCATEGORY_NOT_IN_CATEGORY = "exception.documentation.subcategorynotincategory";
    String ERR_DOCUMENTATION_ATTACHMENT_FILE_EMPTY = "exception.documentation.attachment.fileempty";
    String ERR_DOCUMENTATION_ATTACHMENT_FILE_TOO_LARGE = "exception.documentation.attachment.filetoolarge";
    String ERR_DOCUMENTATION_ATTACHMENT_FILE_TYPE_NOT_ALLOWED = "exception.documentation.attachment.filetypenotallowed";
    String ERR_DOCUMENTATION_ATTACHMENT_FILE_UNREADABLE = "exception.documentation.attachment.fileunreadable";
    String ERR_DOCUMENTATION_METADATA_DUPLICATED = "exception.documentation.metadata.duplicated";
    String ERR_LINK_NOT_FOUND = "exception.link.notfound";
    String ERR_LINK_NOT_ACTIVE = "exception.link.notactive";
    String ERR_LINK_CATEGORY_NOT_FOUND = "exception.link.categorynotfound";
    String ERR_LINK_CATEGORY_NOT_ACTIVE = "exception.link.categorynotactive";
    String ERR_LINK_DUPLICATED = "exception.link.duplicated";

    // --- DOCUMENTATION E-MAIL ERRORS ---
    String ERR_EMAIL_NO_ITEMS = "exception.email.noitems";
    String ERR_EMAIL_SENDER_NOT_FOUND = "exception.email.sendernotfound";
    String ERR_EMAIL_ATTACHMENTS_TOO_LARGE = "exception.email.attachmentstoolarge";
    String ERR_EMAIL_SEND_FAILED = "exception.email.sendfailed";

    // --- DOCUMENTATION E-MAIL LIMITS ---
    /** Largest total size, in bytes, of the files attached to one e-mail; mail servers usually refuse larger ones. */
    long EMAIL_MAX_ATTACHMENTS_SIZE_BYTES = 15L * 1024 * 1024;

    // --- EXTERNAL SYSTEM CORE ERRORS ---
    String ERR_EXTERNALSYSTEM_ACTIVE = "exception.externalsystem.active";
    String ERR_EXTERNALSYSTEM_DUPLICATED = "exception.externalsystem.duplicated";
    String ERR_EXTERNALSYSTEM_NOT_ACTIVE = "exception.externalsystem.notactive";
    String ERR_EXTERNALSYSTEM_NOT_FOUND = "exception.externalsystem.notfound";

    // --- PERSON CORE ERRORS ---
    String ERR_PERSON_ACTIVE = "exception.person.active";
    String ERR_PERSON_DUPLICATED = "exception.person.duplicated";
    String ERR_PERSON_OWNED_BY_OTHER = "exception.person.owned";
    String ERR_PERSON_NOT_ACTIVE = "exception.person.notactive";
    String ERR_PERSON_NOT_FOUND = "exception.person.notfound";
    String ERR_PERSON_COMPANY_REQUIRED_WHEN_NOT_CAIB = "exception.person.companyrequired";

    // --- AUTHORIZATION TYPE CORE ERRORS ---
    String ERR_AUTHORIZATIONTYPE_ACTIVE = "exception.authorizationtype.active";
    String ERR_AUTHORIZATIONTYPE_DUPLICATED = "exception.authorizationtype.duplicated";
    String ERR_AUTHORIZATIONTYPE_NOT_ACTIVE = "exception.authorizationtype.notactive";
    String ERR_AUTHORIZATIONTYPE_NOT_FOUND = "exception.authorizationtype.notfound";

    // --- APPLICATION RESPONSIBLE CORE ERRORS ---
    String ERR_APPRESPONSIBLE_ACTIVE = "exception.appresponsible.active";
    String ERR_APPRESPONSIBLE_DUPLICATED = "exception.appresponsible.duplicated";
    String ERR_APPRESPONSIBLE_NOT_ACTIVE = "exception.appresponsible.notactive";
    String ERR_APPRESPONSIBLE_NOT_FOUND = "exception.appresponsible.notfound";
    String ERR_APPRESPONSIBLE_PERSON_DATA_REQUIRED = "exception.appresponsible.persondatarequired";
    String ERR_APPRESPONSIBLE_REQUIRES_PERSONAL_CAIB = "exception.appresponsible.requirespersonalcaib";
    String ERR_APPRESPONSIBLE_PERSON_IMMUTABLE = "exception.appresponsible.personimmutable";

    // --- APPLICATION AUTHORIZED CORE ERRORS ---
    String ERR_APPAUTHORIZED_ACTIVE = "exception.appauthorized.active";
    String ERR_APPAUTHORIZED_DUPLICATED = "exception.appauthorized.duplicated";
    String ERR_APPAUTHORIZED_NOT_ACTIVE = "exception.appauthorized.notactive";
    String ERR_APPAUTHORIZED_NOT_FOUND = "exception.appauthorized.notfound";
    String ERR_APPAUTHORIZED_PERSON_DATA_REQUIRED = "exception.appauthorized.persondatarequired";
    String ERR_APPAUTHORIZED_PERSON_IMMUTABLE = "exception.appauthorized.personimmutable";

    // --- DIR3 VALIDATION CORE ERRORS ---
    String ERR_DIR3VALIDATION_NOT_FOUND = "exception.dir3validation.notfound";
    String ERR_DIR3VALIDATION_MANUAL_VALIDATION_NOT_ALLOWED = "exception.dir3validation.manualvalidationnotallowed";

    // --- ROLE TRANSFER ERRORS ---
    String ERR_ROLETRANSFER_TARGET_REQUIRED = "exception.roletransfer.targetrequired";
    String ERR_ROLETRANSFER_TARGET_NOT_FOUND = "exception.roletransfer.targetnotfound";

    // --- IDENTITY PROVIDER CORE ERRORS ---
    String ERR_IDENTITYPROVIDER_ACTIVE = "exception.identityprovider.active";
    String ERR_IDENTITYPROVIDER_DUPLICATED = "exception.identityprovider.duplicated";
    String ERR_IDENTITYPROVIDER_NOT_ACTIVE = "exception.identityprovider.notactive";
    String ERR_IDENTITYPROVIDER_NOT_FOUND = "exception.identityprovider.notfound";

    // --- PERSONAL DATA PROCESSING CORE ERRORS ---
    String ERR_PERSONALDATAPROCESSING_ACTIVE = "exception.personaldataprocessing.active";
    String ERR_PERSONALDATAPROCESSING_DUPLICATED = "exception.personaldataprocessing.duplicated";
    String ERR_PERSONALDATAPROCESSING_NOT_ACTIVE = "exception.personaldataprocessing.notactive";
    String ERR_PERSONALDATAPROCESSING_NOT_FOUND = "exception.personaldataprocessing.notfound";

    // --- WEB CONTEXT CORE ERRORS ---
    String ERR_WEBCONTEXT_ACTIVE = "exception.webcontext.active";
    String ERR_WEBCONTEXT_DUPLICATED = "exception.webcontext.duplicated";
    String ERR_WEBCONTEXT_NOT_ACTIVE = "exception.webcontext.notactive";
    String ERR_WEBCONTEXT_NOT_FOUND = "exception.webcontext.notfound";

    // --- SECURITY MEASURE TYPE CORE ERRORS ---
    String ERR_SECURITYMEASURETYPE_ACTIVE = "exception.securitymeasuretype.active";
    String ERR_SECURITYMEASURETYPE_DUPLICATED = "exception.securitymeasuretype.duplicated";
    String ERR_SECURITYMEASURETYPE_NOT_ACTIVE = "exception.securitymeasuretype.notactive";
    String ERR_SECURITYMEASURETYPE_NOT_FOUND = "exception.securitymeasuretype.notfound";

    // --- COMPLIANCE SITUATION CORE ERRORS ---
    String ERR_COMPLIANCESITUATION_ACTIVE = "exception.compliancesituation.active";
    String ERR_COMPLIANCESITUATION_DUPLICATED = "exception.compliancesituation.duplicated";
    String ERR_COMPLIANCESITUATION_NOT_ACTIVE = "exception.compliancesituation.notactive";
    String ERR_COMPLIANCESITUATION_NOT_FOUND = "exception.compliancesituation.notfound";

    // --- CLASSIFICATION SEGMENT CORE ERRORS ---
    String ERR_CLASSIFICATIONSEGMENT_ACTIVE = "exception.classificationsegment.active";
    String ERR_CLASSIFICATIONSEGMENT_DUPLICATED = "exception.classificationsegment.duplicated";
    String ERR_CLASSIFICATIONSEGMENT_NOT_ACTIVE = "exception.classificationsegment.notactive";
    String ERR_CLASSIFICATIONSEGMENT_NOT_FOUND = "exception.classificationsegment.notfound";

    // --- ENS REQUIREMENT CORE ERRORS ---
    String ERR_ENSREQUIREMENT_ACTIVE = "exception.ensrequirement.active";
    String ERR_ENSREQUIREMENT_DUPLICATED = "exception.ensrequirement.duplicated";
    String ERR_ENSREQUIREMENT_NOT_ACTIVE = "exception.ensrequirement.notactive";
    String ERR_ENSREQUIREMENT_NOT_FOUND = "exception.ensrequirement.notfound";

    // --- SOFFID INTEGRATION ERRORS ---
    String ERR_SOFFID_UNAVAILABLE = "exception.soffid.unavailable";

    /** Client-facing message for a Soffid call that exceeded its configured timeout. */
    String ERR_SOFFID_TIMEOUT = "exception.soffid.timeout";

    // =========================================================================
    // TRACE DIAGNOSTIC LOG STRINGS & PATTERNS
    // =========================================================================

    /**
     * Structured trace diagnostic log layout capturing baseline instantiation and validation.
     */
    String LOG_FACADE_CREATE = "Facade: Initiating creation for application code: {}";

    /**
     * Structured trace diagnostic log layout capturing logical lifecycle soft-deletion.
     */
    String LOG_FACADE_DEACTIVATE = "Facade: Executing logical deactivation for ID: {}";

    /**
     * Structured trace diagnostic log layout capturing direct entity lookups by identifier.
     */
    String LOG_FACADE_FETCH_BY_ID = "Facade: Requesting application retrieval for ID: {}";

    /**
     * Structured trace diagnostic log layout capturing transactional merge operational modifications.
     */
    String LOG_FACADE_UPDATE = "Facade: Initiating update for application ID: {}";
}