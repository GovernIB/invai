package es.caib.invai.back.config;

import es.caib.invai.back.exception.ServiceAccountTokenException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.codec.HttpMessageWriter;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.mock.http.client.reactive.MockClientHttpRequest;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.reactive.function.BodyInserter;
import org.springframework.web.reactive.function.client.ClientRequest;
import org.springframework.web.reactive.function.client.ClientResponse;
import org.springframework.web.reactive.function.client.ExchangeFunction;
import org.springframework.web.reactive.function.client.ExchangeStrategies;
import org.springframework.web.reactive.function.client.WebClient;
import reactor.core.publisher.Mono;

import java.net.ConnectException;
import java.net.URI;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.CopyOnWriteArrayList;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Unit tests for {@link ServiceAccountTokenProvider}, with the identity provider's token endpoint replaced by a
 * stub exchange (no network): they check what is sent, that the token is kept while it is valid and renewed
 * when it is about to expire, and every way in which the account can fail to get one.
 */
class ServiceAccountTokenProviderTest {

    private static final String TOKEN_URI = "http://idp.local/token";

    /** The requests the token endpoint has received, with the form body they carried. */
    private final List<ClientRequest> requests = new CopyOnWriteArrayList<>();
    private final List<String> bodies = new CopyOnWriteArrayList<>();

    /** A token endpoint that answers every request with the given status and JSON body. */
    private ExchangeFunction answering(HttpStatus status, String json) {
        return request -> {
            record(request);
            return Mono.just(ClientResponse.create(status)
                    .header("Content-Type", MediaType.APPLICATION_JSON_VALUE)
                    .body(json)
                    .build());
        };
    }

    private void record(ClientRequest request) {
        requests.add(request);
        MockClientHttpRequest mock = new MockClientHttpRequest(HttpMethod.POST, URI.create(TOKEN_URI));
        BodyInserter.Context context = new BodyInserter.Context() {
            @Override
            public List<HttpMessageWriter<?>> messageWriters() {
                return ExchangeStrategies.withDefaults().messageWriters();
            }

            @Override
            public Optional<ServerHttpRequest> serverRequest() {
                return Optional.empty();
            }

            @Override
            public Map<String, Object> hints() {
                return Map.of();
            }
        };
        request.body().insert(mock, context).block();
        bodies.add(mock.getBodyAsString().block());
    }

    private static ServiceAccountTokenProvider provider(ExchangeFunction idp, String username, String password) {
        ServiceAccountTokenProvider provider = new ServiceAccountTokenProvider();
        ReflectionTestUtils.setField(provider, "webClient", WebClient.builder().exchangeFunction(idp).build());
        ReflectionTestUtils.setField(provider, "tokenUri", TOKEN_URI);
        ReflectionTestUtils.setField(provider, "clientId", "invai-client");
        ReflectionTestUtils.setField(provider, "username", username);
        ReflectionTestUtils.setField(provider, "password", password);
        return provider;
    }

    @Test
    void getAccessToken_asksForTheTokenWithThePasswordGrantOfTheAccount() {
        ServiceAccountTokenProvider provider = provider(
                answering(HttpStatus.OK, "{\"access_token\":\"service-token\",\"expires_in\":300}"), "svc-user", "svc-secret");

        String token = provider.getAccessToken();

        assertEquals("service-token", token);
        assertEquals(1, requests.size());
        assertEquals(HttpMethod.POST, requests.get(0).method());
        assertEquals(URI.create(TOKEN_URI), requests.get(0).url());
        assertEquals(MediaType.APPLICATION_FORM_URLENCODED, requests.get(0).headers().getContentType());
        String body = bodies.get(0);
        assertTrue(body.contains("grant_type=password"), body);
        assertTrue(body.contains("client_id=invai-client"), body);
        assertTrue(body.contains("username=svc-user"), body);
        assertTrue(body.contains("password=svc-secret"), body);
        assertTrue(body.contains("scope=openid"), body);
    }

    @Test
    void getAccessToken_keepsTheTokenWhileItIsValid() {
        ServiceAccountTokenProvider provider = provider(
                answering(HttpStatus.OK, "{\"access_token\":\"service-token\",\"expires_in\":300}"), "svc-user", "svc-secret");

        provider.getAccessToken();
        provider.getAccessToken();
        provider.getAccessToken();

        assertEquals(1, requests.size());
    }

    @Test
    void getAccessToken_asksForANewTokenWhenTheOneItHasIsAboutToExpire() {
        // 10 s of life is below the margin in which a token is renewed before it expires
        ServiceAccountTokenProvider provider = provider(
                answering(HttpStatus.OK, "{\"access_token\":\"service-token\",\"expires_in\":10}"), "svc-user", "svc-secret");

        provider.getAccessToken();
        provider.getAccessToken();

        assertEquals(2, requests.size());
    }

    @Test
    void getAccessToken_answerWithoutLifetime_isKeptForTheDefaultLifetime() {
        ServiceAccountTokenProvider provider = provider(
                answering(HttpStatus.OK, "{\"access_token\":\"service-token\"}"), "svc-user", "svc-secret");

        provider.getAccessToken();
        provider.getAccessToken();

        // the default lifetime (60 s) is above the renewal margin (30 s), so the second call reuses the token
        assertEquals(1, requests.size());
    }

    @Test
    void getAccessToken_accountNotConfigured_failsWithoutCallingTheIdentityProvider() {
        ExchangeFunction idp = answering(HttpStatus.OK, "{\"access_token\":\"service-token\",\"expires_in\":300}");

        assertThrows(ServiceAccountTokenException.class, () -> provider(idp, "", "svc-secret").getAccessToken());
        assertThrows(ServiceAccountTokenException.class, () -> provider(idp, "svc-user", " ").getAccessToken());
        assertThrows(ServiceAccountTokenException.class, () -> provider(idp, null, null).getAccessToken());
        assertTrue(requests.isEmpty());
    }

    @Test
    void getAccessToken_loginRejected_failsWithoutRevealingTheCredentials() {
        ServiceAccountTokenProvider provider = provider(
                answering(HttpStatus.UNAUTHORIZED, "{\"error\":\"invalid_grant\"}"), "svc-user", "svc-secret");

        ServiceAccountTokenException ex = assertThrows(ServiceAccountTokenException.class, provider::getAccessToken);

        assertFalse(ex.getMessage().contains("svc-secret"));
        assertFalse(ex.getMessage().contains("svc-user"));
    }

    @Test
    void getAccessToken_answerWithoutToken_fails() {
        ServiceAccountTokenProvider provider = provider(
                answering(HttpStatus.OK, "{\"expires_in\":300}"), "svc-user", "svc-secret");

        assertThrows(ServiceAccountTokenException.class, provider::getAccessToken);
    }

    @Test
    void getAccessToken_identityProviderUnreachable_fails() {
        ServiceAccountTokenProvider provider = provider(
                request -> Mono.error(new ConnectException("connection refused")), "svc-user", "svc-secret");

        assertThrows(ServiceAccountTokenException.class, provider::getAccessToken);
    }

    @Test
    void getAccessToken_afterAFailure_triesAgainOnTheNextCall() {
        ServiceAccountTokenProvider provider = provider(
                answering(HttpStatus.UNAUTHORIZED, "{}"), "svc-user", "svc-secret");

        assertThrows(ServiceAccountTokenException.class, provider::getAccessToken);
        assertThrows(ServiceAccountTokenException.class, provider::getAccessToken);

        assertEquals(2, requests.size());
    }
}
