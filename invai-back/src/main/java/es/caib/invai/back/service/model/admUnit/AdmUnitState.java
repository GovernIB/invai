package es.caib.invai.back.service.model.admUnit;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

import java.util.Arrays;
import java.util.Optional;

/**
 * State of an organizational (administrative) unit, as DIR3CAIB codes it in {@code codigoEstadoEntidad}.
 * <p>
 * The database keeps only the code. The text that goes with it, in each language, lives in the
 * {@code messages_*.properties} bundles under {@link #getMessageKey()}.
 * </p>
 *
 * @since 1.0.8
 */
@Getter
@RequiredArgsConstructor
public enum AdmUnitState {

    /** Valid (vigente). */
    VALID("V"),

    /** Extinct (extinguida). */
    EXTINCT("E"),

    /** Annulled (anulada). */
    ANNULLED("A"),

    /** Transitory (transitoria). */
    TRANSITORY("T");

    /** Prefix of the keys, in the {@code messages_*.properties} bundles, of the text of each state. */
    private static final String MESSAGE_KEY_PREFIX = "adm.unit.state.";

    /** The code DIR3CAIB gives the state. */
    private final String code;

    /**
     * Finds the state that has the given DIR3CAIB code.
     *
     * @param code the code, as stored
     * @return the state, or empty if the code is {@code null} or DIR3CAIB has added a state this version does not know
     */
    public static Optional<AdmUnitState> fromCode(String code) {
        return Arrays.stream(values()).filter(state -> state.code.equals(code)).findFirst();
    }

    /**
     * Key of the text of this state in the {@code messages_*.properties} bundles.
     *
     * @return the message key
     */
    public String getMessageKey() {
        return MESSAGE_KEY_PREFIX + code;
    }
}
