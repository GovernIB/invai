package es.caib.invai.back.config;

import es.caib.invai.back.exception.ServiceAccountTokenException;
import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.BodyInserters;
import org.springframework.web.reactive.function.client.WebClient;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.Objects;

/**
 * Source of the access token of the integration account, the one that scheduled jobs (which have no user) call
 * {@code invai-api-interna} with. The account is a user created at the identity provider for this purpose,
 * with the lowest role that {@code invai-api-interna} accepts; its name and password are in the system
 * properties. The token is requested with the password grant, kept while it is valid and requested again when it
 * is about to expire, so a long job never goes out with an expired one.
 * <p>
 * Nothing here is read from a person's session: see {@link UserSessionTokenProvider} for the token of a person.
 * </p>
 *
 * @since 1.0.8
 */
@Component
public class ServiceAccountTokenProvider {

    /** How early, in seconds, a token is renewed before it expires. */
    static final long EXPIRY_MARGIN_SECONDS = 30;

    /** Lifetime, in seconds, assumed for a token whose answer does not say it. */
    static final long DEFAULT_LIFETIME_SECONDS = 60;

    /** Most the identity provider is waited for. */
    private static final Duration TIMEOUT = Duration.ofSeconds(10);

    /** Name of the integration account; the key must be in the system properties, and blank means not configured. */
    @Value("${es.caib.invai.service-account.username}")
    private String username;

    /** Password of the integration account; the key must be in the system properties, and blank means not configured. */
    @Value("${es.caib.invai.service-account.password}")
    private String password;

    /** Token endpoint of the identity provider, the same one the users' login goes through. */
    @Value("${spring.security.oauth2.client.provider.soffid.token-uri}")
    private String tokenUri;

    /** Client the token is requested for, so the roles claim of the token is the one the callee reads. */
    @Value("${spring.security.oauth2.client.registration.soffid.client-id}")
    private String clientId;

    private final WebClient webClient = WebClient.create();

    private String accessToken;

    private Instant expiresAt = Instant.EPOCH;

    /**
     * Gives the access token of the integration account, logging it in first when there is none or the one it
     * had is about to expire.
     *
     * @return a valid access token
     * @throws ServiceAccountTokenException if the account is not configured, or the identity provider does not
     *                                      give a token for it
     */
    public synchronized String getAccessToken() {
        if (StringUtils.isBlank(username) || StringUtils.isBlank(password)) {
            throw new ServiceAccountTokenException("The integration account is not configured");
        }
        if (Objects.isNull(accessToken) || Instant.now().isAfter(expiresAt.minusSeconds(EXPIRY_MARGIN_SECONDS))) {
            login();
        }
        return accessToken;
    }

    /** Requests a new token with the password grant and keeps it with its expiry. */
    private void login() {
        Map<String, Object> answer;
        try {
            answer = webClient.post()
                    .uri(tokenUri)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(BodyInserters.fromFormData("grant_type", "password")
                            .with("client_id", clientId)
                            .with("username", username)
                            .with("password", password)
                            .with("scope", "openid"))
                    .retrieve()
                    .bodyToMono(new ParameterizedTypeReference<Map<String, Object>>() {
                    })
                    .block(TIMEOUT);
        } catch (RuntimeException ex) {
            accessToken = null;
            throw new ServiceAccountTokenException("The integration account could not log in", ex);
        }
        Object token = Objects.isNull(answer) ? null : answer.get("access_token");
        if (!(token instanceof String tokenValue) || StringUtils.isBlank(tokenValue)) {
            accessToken = null;
            throw new ServiceAccountTokenException("The identity provider gave no token for the integration account");
        }
        long lifetime = answer.get("expires_in") instanceof Number seconds ? seconds.longValue() : DEFAULT_LIFETIME_SECONDS;
        accessToken = tokenValue;
        expiresAt = Instant.now().plusSeconds(lifetime);
    }
}
