package es.caib.invai.back.config;

import es.caib.invai.back.utils.Constants;
import lombok.Getter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.Authentication;

import java.io.Serial;
import java.util.List;
import java.util.Objects;

/**
 * Authentication installed on the thread of a background job (see
 * {@code Dir3BackgroundAuditServiceFacadeBean}), where there is no HTTP request. Its principal is
 * the name the job acts under, so audit fields ({@code createdBy}/{@code updatedBy}) keep
 * attributing the changes to it. {@link IntegracionsClientConfig} reads it to decide the token
 * that {@code invai-api-interna} is called with, which depends on how the job was created:
 * <ul>
 *   <li>{@link #ofUser}: the job was launched by a person. It keeps their login
 *   {@link Authentication}, from which the launching user's token is obtained and renewed as it
 *   expires (see {@link UserSessionTokenProvider}).</li>
 *   <li>{@link #ofSystem}: the job was launched by a schedule, with nobody behind it. It carries
 *   no login: the token is the one of the integration account (see
 *   {@link ServiceAccountTokenProvider}).</li>
 * </ul>
 *
 * @since 1.0.6
 */
public class BackgroundJobAuthentication extends AbstractAuthenticationToken {

    @Serial
    private static final long serialVersionUID = 1L;

    /** Name the job acts under: the launching user's username, or the system's name. */
    private final String username;

    /** Login of the launching user, or {@code null} for a job of the system. */
    @Getter
    private final transient Authentication userAuthentication;

    private BackgroundJobAuthentication(String username, Authentication userAuthentication) {
        super(List.of());
        this.username = username;
        this.userAuthentication = userAuthentication;
        setAuthenticated(true);
    }

    /**
     * Authentication of a job launched by a person.
     *
     * @param username           username of the person who launched the job
     * @param userAuthentication the launching user's login authentication, never {@code null}: a job of a user
     *                           without a login would otherwise be mistaken for a job of the system
     * @return the authentication of the job
     * @since 1.0.8
     */
    public static BackgroundJobAuthentication ofUser(String username, Authentication userAuthentication) {
        return new BackgroundJobAuthentication(username,
                Objects.requireNonNull(userAuthentication, Constants.MSG_JOB_USER_WITHOUT_LOGIN));
    }

    /**
     * Authentication of a job launched by a schedule, which has neither an HTTP request nor a person behind it.
     *
     * @param systemName name the job acts under, which is what the audit fields keep
     * @return the authentication of the job
     * @since 1.0.8
     */
    public static BackgroundJobAuthentication ofSystem(String systemName) {
        return new BackgroundJobAuthentication(systemName, null);
    }

    /**
     * @return {@code true} if the job has no person behind it, so its calls are made with the integration account
     * @since 1.0.8
     */
    public boolean isSystem() {
        return Objects.isNull(userAuthentication);
    }

    @Override
    public Object getCredentials() {
        return null;
    }

    @Override
    public Object getPrincipal() {
        return username;
    }
}
