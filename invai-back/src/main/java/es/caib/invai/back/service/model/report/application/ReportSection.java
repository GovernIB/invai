package es.caib.invai.back.service.model.report.application;

import es.caib.invai.back.utils.Constants;
import es.caib.invai.back.utils.SecurityUtils;
import lombok.Getter;

/**
 * Section of the applications report: the application itself or one of its tabs. Each one has the same rule
 * that protects the tab, so a user can filter by, see and export only what they can read in the tab. The
 * rules are the {@code PRE_AUTH_*} of {@link Constants}, the ones the controllers of the tabs are secured with.
 *
 * @since 1.0.8
 */
@Getter
public enum ReportSection {

    /** The application's own data, which every role can read. */
    APPLICATION(Constants.PRE_AUTH_ANY_ROLE),

    /** Responsibles and authorized tab, in read mode. */
    RESPONSIBLES(Constants.PRE_AUTH_RESPONSIBLE_READ),

    /** Systems and databases tab. */
    SYSTEMS(Constants.PRE_AUTH_SYSTEMS),

    /** Development tab. */
    DEVELOPMENT(Constants.PRE_AUTH_DEVELOPMENT),

    /** Security tab. */
    SECURITY(Constants.PRE_AUTH_SECURITY),

    /** Accessibility tab. */
    ACCESSIBILITY(Constants.PRE_AUTH_ACCESSIBILITY),

    /** Open data and reuse tab. */
    DATA(Constants.PRE_AUTH_DATA),

    /** Integration tab. */
    INTEGRATION(Constants.PRE_AUTH_INTEGRATION),

    /** Documentation tab: every role, and each one only the categories it can read. */
    DOCUMENTATION(Constants.PRE_AUTH_ANY_ROLE);

    /** Security expression of the roles that can read the section. */
    private final String permission;

    ReportSection(String permission) {
        this.permission = permission;
    }

    /**
     * Tells whether the logged-in user can read the section.
     *
     * @return {@code true} if they satisfy its rule
     */
    public boolean isAllowed() {
        return SecurityUtils.hasAccess(permission);
    }
}
