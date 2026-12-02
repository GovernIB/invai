package es.caib.invai.back.persistence.repository.admUnit;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Filters of the listing of organizational (administrative) units. A filter that is {@code null}
 * or blank does not filter.
 *
 * @since 1.0.8
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AdmUnitCriteria {

    /** Free text matched, ignoring case, against the name shown for the unit (the co-official one, or the denomination if there is none) or its code. */
    private String search;

    /**
     * State code of the unit: {@code V} valid, {@code E} extinct, {@code A} annulled or {@code T}
     * transitory. Blank means every state.
     */
    private String state;

    /** DIR3CAIB code of the superior unit: only its direct children are returned. */
    private String parentCode;

    /** Lowest hierarchy level returned; the facade defaults it to the department level. */
    private Integer minLevel;
}
