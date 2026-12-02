package es.caib.invai.back.config;

import io.netty.channel.ChannelOption;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.reactive.ReactorClientHttpConnector;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.web.reactive.function.client.ClientRequest;
import org.springframework.web.reactive.function.client.ExchangeFilterFunction;
import org.springframework.web.reactive.function.client.ExchangeStrategies;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.netty.http.client.HttpClient;

import java.time.Duration;
import java.util.Objects;

/**
 * Configures the {@link WebClient} used by this module's {@code rest.*} clients (Soffid, DIR3CAIB,
 * Open Data) to call the {@code invai-api-interna} module, forwarding the current session's OIDC
 * ID token as a Bearer token so the callee's OAuth2 Resource Server can authorize the request.
 * <p>
 * Requests made inside an authenticated HTTP request carry the user's token. Background jobs
 * (identified by a {@link BackgroundJobAuthentication} on their thread) have no session, so they
 * carry the access token of the user who launched them, renewed as it expires (see
 * {@link UserSessionTokenProvider}). Scheduled jobs (a {@link BackgroundJobAuthentication#ofSystem
 * system} one) have no user at all, so they carry the token of the integration account (see
 * {@link ServiceAccountTokenProvider}). Anything else is sent without credentials and rejected by
 * the callee.
 * </p>
 *
 * @since 1.0.5
 */
@Configuration
public class IntegracionsClientConfig {

    /** Base URL of the {@code invai-api-interna} module. */
    @Value("${es.caib.invai.integracions.base-url}")
    private String baseUrl;

    /** Most bytes of an answer that the client buffers: 4 MB, to fit the whole tree of units. */
    static final int MAX_IN_MEMORY_SIZE_BYTES = 4 * 1024 * 1024;

    /** Maximum time, in seconds, to connect to {@code invai-api-interna}. */
    @Value("${es.caib.invai.integracions.connect-timeout-seconds}")
    private long connectTimeoutSeconds;

    /**
     * Maximum time, in seconds, to wait for {@code invai-api-interna} to answer. It must stay above
     * the longest timeout {@code invai-api-interna} applies to what it calls (see {@code
     * es.caib.invai.soffid.request-timeout-seconds}), so its answer, a 504 when that one is
     * exceeded, arrives before this one fires.
     */
    @Value("${es.caib.invai.integracions.response-timeout-seconds}")
    private long responseTimeoutSeconds;

    /** Source of the launching user's renewable token, used by background jobs. */
    @Autowired
    private UserSessionTokenProvider userSessionTokenProvider;

    /** Source of the integration account's token, used by scheduled jobs. */
    @Autowired
    private ServiceAccountTokenProvider serviceAccountTokenProvider;

    /**
     * Builds the {@link WebClient} used by {@code SoffidClient}/{@code Dir3CaibClient}/
     * {@code DataApiClient}, pre-configured with the {@code invai-api-interna} base URL, explicit
     * connect/read timeouts, and automatic Bearer token forwarding.
     *
     * @return the configured {@link WebClient}
     */
    @Bean
    public WebClient integracionsWebClient() {
        HttpClient httpClient = HttpClient.create()
                .option(ChannelOption.CONNECT_TIMEOUT_MILLIS, Math.toIntExact(connectTimeoutSeconds * 1000))
                .responseTimeout(Duration.ofSeconds(responseTimeoutSeconds));

        return WebClient.builder()
                .baseUrl(baseUrl)
                .clientConnector(new ReactorClientHttpConnector(httpClient))
                .exchangeStrategies(exchangeStrategies())
                .filter(bearerTokenFilter())
                .build();
    }

    /**
     * Raises the limit of what the client buffers from an answer, which is 256 KB by default. The tree
     * of organizational units that {@code invai-api-interna} returns for the synchronization (every unit,
     * in every state) is over 1 MB of JSON, and with the default limit the answer is cut off. It is the
     * same limit that {@code invai-api-interna} applies to what it reads from DIR3CAIB.
     *
     * @return the strategies with the raised in-memory limit
     */
    ExchangeStrategies exchangeStrategies() {
        return ExchangeStrategies.builder()
                .codecs(codecs -> codecs.defaultCodecs().maxInMemorySize(MAX_IN_MEMORY_SIZE_BYTES))
                .build();
    }

    /**
     * Adds an {@code Authorization: Bearer} header to every outbound request so
     * {@code invai-api-interna} can validate it against the same {@code jwk-set-uri}: the current
     * session's OIDC ID token for a user request, the launching user's access token (renewed
     * when about to expire) when the calling thread runs a background job, or the integration
     * account's access token when it runs a scheduled job. Leaves the request
     * untouched otherwise, letting the callee reject it as unauthenticated.
     *
     * @return the configured {@link ExchangeFilterFunction}
     */
    ExchangeFilterFunction bearerTokenFilter() {
        return (request, next) -> {
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth instanceof BackgroundJobAuthentication job) {
                String jobToken = job.isSystem()
                        ? serviceAccountTokenProvider.getAccessToken()
                        : userSessionTokenProvider.getAccessToken(job.getUserAuthentication());
                ClientRequest authorized = ClientRequest.from(request)
                        .headers(headers -> headers.setBearerAuth(jobToken))
                        .build();
                return next.exchange(authorized);
            }
            if (Objects.nonNull(auth) && auth.getPrincipal() instanceof OidcUser oidcUser) {
                ClientRequest authorized = ClientRequest.from(request)
                        .headers(headers -> headers.setBearerAuth(oidcUser.getIdToken().getTokenValue()))
                        .build();
                return next.exchange(authorized);
            }
            return next.exchange(request);
        };
    }
}
