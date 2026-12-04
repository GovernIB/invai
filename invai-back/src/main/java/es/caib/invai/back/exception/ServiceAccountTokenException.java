package es.caib.invai.back.exception;

import java.io.Serial;

/**
 * Raised when the integration (service) account that the scheduled jobs act with can't get a token: it is
 * not configured, the identity provider rejected its login, or it could not be reached. It is a
 * {@link UserSessionTokenException} so that a job reads it like any other loss of its credentials (every
 * remaining call would fail too), but it is told apart to report that the account, and not a person's
 * session, is the problem.
 *
 * @since 1.0.8
 */
public class ServiceAccountTokenException extends UserSessionTokenException {

    @Serial
    private static final long serialVersionUID = 1L;

    /**
     * @param message description of what went wrong (never the credentials)
     */
    public ServiceAccountTokenException(String message) {
        super(message);
    }

    /**
     * @param message description of what went wrong (never the credentials)
     * @param cause   the underlying failure
     */
    public ServiceAccountTokenException(String message, Throwable cause) {
        super(message, cause);
    }
}
