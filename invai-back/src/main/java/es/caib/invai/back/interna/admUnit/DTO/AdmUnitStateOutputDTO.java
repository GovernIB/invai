package es.caib.invai.back.interna.admUnit.DTO;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * State of an organizational (administrative) unit: the code DIR3CAIB gives it and its text.
 *
 * @since 1.0.8
 */
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class AdmUnitStateOutputDTO {

    /** The code DIR3CAIB gives the state: {@code V} valid, {@code E} extinct, {@code A} annulled, {@code T} transitory. */
    private String code;

    /**
     * Text of the state (valid, extinct, annulled or transitory), in the language of the request
     * ({@code Accept-Language}, Catalan by default). It is the code itself if DIR3CAIB gives a state
     * this version does not know.
     */
    private String name;
}
