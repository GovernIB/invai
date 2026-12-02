package es.caib.invai.api.interna.rest.dir3;

import es.caib.invai.api.interna.config.Dir3CaibConfig;
import es.caib.invai.api.interna.controller.dir3.Dir3CaibController;
import es.caib.invai.api.interna.exception.IntegrationUnavailableException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientException;

import java.util.List;
import java.util.Objects;

/**
 * Calls DIR3CAIB's real {@code obtenerArbolUnidades} REST operation on behalf of
 * {@link Dir3CaibController}.
 * <p>
 * Built on {@code WebClient}, but blocks for a synchronous result: this module's controller layer
 * is standard blocking Spring MVC, so this client stays synchronous rather than exposing a
 * reactive {@code Mono}/{@code Flux} type it has no other machinery to consume yet.
 * </p>
 *
 * @since 1.0.5
 */
@Component
@Slf4j
public class Dir3CaibClient {

    /** Pre-configured DIR3CAIB {@link WebClient}, see {@link Dir3CaibConfig}. */
    @Autowired
    @Qualifier("dir3CaibWebClient")
    private WebClient dir3CaibWebClient;

    /** Holds the configured endpoint path, retrieved via {@link Dir3CaibConfig#getTreePath()}. */
    @Autowired
    private Dir3CaibConfig dir3CaibConfig;

    /**
     * A date older than any unit. DIR3CAIB only returns the valid units (state {@code V}) when it is not
     * given a date of update, and it does not filter by state when it is given one: it selects the units
     * imported after the date of update, and drops those whose date of extinction or annulment is before
     * the date of synchronization. With both dates this old nothing is left out.
     */
    private static final String ALL_STATES_SINCE = "1900-01-01";

    /**
     * Fetches the full, flattened tree of organizational units under the given root code, in every
     * state: valid ({@code V}), extinct ({@code E}), annulled ({@code A}) and transitory ({@code T}).
     * Each unit carries its own state in {@code codigoEstadoEntidad}. The root unit can come back more
     * than once, identical, so callers must take a unit once per code.
     *
     * @param rootCode   the root unit's code
     * @param coOfficial whether to prefer the co-official denomination when one exists
     * @return every descendant unit (root included), or an empty list if the root itself is not found
     */
    public List<UnidadRest> getTree(String rootCode, boolean coOfficial) {
        log.debug("Fetching DIR3CAIB organizational unit tree rooted at: {}", rootCode);
        try {
            ResponseEntity<List<UnidadRest>> response = dir3CaibWebClient.get()
                    .uri(uriBuilder -> uriBuilder.path(dir3CaibConfig.getTreePath())
                            .queryParam("codigo", rootCode)
                            .queryParam("denominacionCooficial", coOfficial)
                            .queryParam("fechaActualizacion", ALL_STATES_SINCE)
                            .queryParam("fechaSincronizacion", ALL_STATES_SINCE)
                            .build())
                    .retrieve()
                    .toEntity(new ParameterizedTypeReference<List<UnidadRest>>() {
                    })
                    .block();

            if (Objects.isNull(response) || response.getStatusCode() == HttpStatus.NO_CONTENT || Objects.isNull(response.getBody())) {
                return List.of();
            }
            return response.getBody();
        } catch (WebClientException e) {
            log.error("DIR3CAIB tree fetch failed for root code: {}", rootCode, e);
            throw new IntegrationUnavailableException("DIR3CAIB unavailable", e);
        }
    }
}
